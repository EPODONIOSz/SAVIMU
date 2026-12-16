/**
 * SAVIMU — Telegram bot worker (P6.0)
 * Telegram bot + inline search + votes + saved proxies + channel card
 * + Mini App (/app) + admin panel (/panel) + daily digest on Cloudflare Workers.
 *
 * Architecture ported from the proven ARISTON bot (D8–D12), adapted to the
 * SAVIMU proxy domain: i18n fa/en, per-user records, fb:<hash> voting,
 * favorites with death scan, quiet hours, audit log, channel integration.
 *
 * Contract: additive & fail-safe — every external call is wrapped, webhook never throws,
 * data endpoints fall back to a stale KV copy when the pipeline data branch is unreachable.
 * (No raw "\n" escapes inside the embedded HTML template literals — see Ariston D8.0.1 lesson.)
 */

const BUILD = "P6.1";
const WORKER_BASE = "https://savimu-bot.ariston-vbot.workers.dev";
const APP_URL = WORKER_BASE + "/app";
const PANEL_URL = WORKER_BASE + "/panel";
const REPO_URL = "https://github.com/EPODONIOSz/SAVIMU";
const PAGES_URL = "https://epodoniosz.github.io/SAVIMU/";
const RAW_DATA = "https://raw.githubusercontent.com/EPODONIOSz/SAVIMU/data/";

const CACHE_KEY = "cache:data";
const STALE_KEY = "cache:data:stale";
const SUBS_KEY = "subs";
const DIGEST_KEY = "digest:last_sent";
const ADMIN_KEY = "cfg:admin";
const OWNER_KEY = "meta:owner";
const BOTCFG_KEY = "cfg:bot";
const AUDIT_KEY = "audit:log";
const CARD_KEY = "ch:card:lastday";
const FS_KEY = "fs:lastday";
const LR_KEY = "lr:lastalert";
const CACHE_TTL = 600;
const BROADCAST_CHUNK = 25;
const BROADCAST_CAP = 300;
const FAVS_CAP = 50;
const AUDIT_CAP = 60;
const USERS_TTL = 365 * 86400;
const INLINE_MAX = 20;
const PAGE_SIZE = 3;

// ---------------------------------------------------------------- tiny utils

const enc = new TextEncoder();

function jresp(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "no-store"
    }
  });
}

function htmlResp(str, maxAge) {
  return new Response(str, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": maxAge ? "max-age=" + maxAge : "no-store"
    }
  });
}

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function kvGet(env, key) {
  try { return await env.KV.get(key); } catch (e) { return null; }
}

async function kvPut(env, key, val, ttl) {
  try {
    if (ttl) await env.KV.put(key, val, { expirationTtl: ttl });
    else await env.KV.put(key, val);
  } catch (e) { /* fail-safe */ }
}

async function kvDel(env, key) {
  try { await env.KV.delete(key); } catch (e) { /* fail-safe */ }
}

async function tg(env, method, body) {
  try {
    const res = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body || {})
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = { ok: false, description: "bad_json", error_code: 0 }; }
    return data;
  } catch (e) {
    return { ok: false, description: "fetch_failed", error_code: 0 };
  }
}

// ---------------------------------------------------------------- initData verify

function bufHex(buf) {
  const v = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < v.length; i++) s += ("0" + v[i].toString(16)).slice(-2);
  return s;
}

function extractUser(params) {
  try {
    const u = JSON.parse(params.get("user") || "null");
    if (u && u.id) return u;
    return null;
  } catch (e) { return null; }
}

/**
 * Telegram WebApp initData verification.
 * Dual check (Ariston D6.0.1 lesson): first the official algorithm (all fields except hash,
 * including the newer "signature" field), then the legacy one (signature removed too).
 */
async function verifyInitData(env, raw) {
  if (!raw || typeof raw !== "string") return null;
  const params = new URLSearchParams(raw);
  const hash = params.get("hash");
  if (!hash) return null;
  const token = env && env.BOT_TOKEN;
  if (!token) return null;
  try {
    // Telegram spec: secret_key = HMAC_SHA256(key="WebAppData", message=bot_token)
    const keySecret = await crypto.subtle.importKey("raw", enc.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const dataKey = await crypto.subtle.sign("HMAC", keySecret, enc.encode(token));
    const hmacKey = await crypto.subtle.importKey("raw", dataKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);

    // pass 1: official — everything except hash
    const p1 = new URLSearchParams(raw);
    p1.delete("hash");
    const check1 = [...p1.entries()].sort().map(function (kv) { return kv[0] + "=" + kv[1]; }).join("\n");
    const sig1 = bufHex(await crypto.subtle.sign("HMAC", hmacKey, enc.encode(check1)));
    if (sig1 === hash) return extractUser(p1);

    // pass 2: legacy — signature removed too
    const p2 = new URLSearchParams(raw);
    p2.delete("hash");
    p2.delete("signature");
    const check2 = [...p2.entries()].sort().map(function (kv) { return kv[0] + "=" + kv[1]; }).join("\n");
    const sig2 = bufHex(await crypto.subtle.sign("HMAC", hmacKey, enc.encode(check2)));
    if (sig2 === hash) return extractUser(p2);

    return null;
  } catch (e) { return null; }
}

// ---------------------------------------------------------------- admins

async function getAdmins(env) {
  const ids = [];
  const raw = await kvGet(env, ADMIN_KEY);
  if (raw) {
    try {
      const cfg = JSON.parse(raw);
      if (cfg && Array.isArray(cfg.admin_ids)) {
        for (const x of cfg.admin_ids) { const n = Number(x); if (n && ids.indexOf(n) === -1) ids.push(n); }
      }
    } catch (e) { /* ignore */ }
  }
  const ownerRaw = await kvGet(env, OWNER_KEY);
  if (ownerRaw) {
    const n = Number(String(ownerRaw).trim());
    if (n && ids.indexOf(n) === -1) ids.push(n);
  }
  return ids;
}

async function isUserAdmin(env, uid) {
  const ids = await getAdmins(env);
  return ids.indexOf(Number(uid)) !== -1;
}

async function adminAuth(env, request) {
  const user = await verifyInitData(env, request.headers.get("x-init-data") || "");
  if (!user) return null;
  const ok = await isUserAdmin(env, user.id);
  return ok ? user : null;
}

// ---------------------------------------------------------------- i18n (Ariston pattern)

const FA = {
  start: "👋 به SAVIMU خوش اومدی!\n\nجمع‌آورندهٔ پروکسی زندهٔ MTProto تلگرام — اسکن واقعی با هندشیک MTProto، انتشار هر ۳۰ دقیقه.\n\nاز منو انتخاب کن یا سرچ کن: <code>@SAVIMU_vbot gold</code>",
  help: "کتابچهٔ SAVIMU 📖\n\n⚡ /best — برترین‌های زنده (طلا/نقره/برنز)\n📊 /status — وضعیت پایپ‌لاین\n⭐ /my — پروکسی‌های ذخیره‌شدهٔ تو\n🔍 سرچ اینلاین: @SAVIMU_vbot <gold|silver|faketls|…>\n🔔 /subscribe — گزارش روزانهٔ خودکار (۲۴:۰۰ تهران)\n🔕 /unsubscribe — لغو گزارش\n🌐 /lang — تغییر زبان (fa/en)\n🚀 /app — مینی‌اپ زنده\n🛠 /panel — پنل مدیریت (ادمین)",
  menu_best: "🥇 برترین‌ها", menu_status: "📊 وضعیت", menu_my: "⭐ مال من", menu_sub: "🔔 گزارش روزانه",
  menu_unsub: "🔕 لغو گزارش", menu_app: "🚀 مینی‌اپ", menu_help: "ℹ️ راهنما",
  best_head: "⚡ برترین‌های زنده", best_page: "صفحهٔ {a} از {b} — از {n} پروکسی زنده",
  best_empty: "⏳ الان داده‌ای در دسترس نیست — چند دقیقه بعد دوباره /best رو بزن.",
  best_tier_all: "همهٔ رده‌ها", best_tier_gold: "🥇 طلا", best_tier_silver: "🥈 نقره", best_tier_bronze: "🥉 برنز",
  status_head: "📊 وضعیت پایپ‌لاین SAVIMU",
  status_none: "⏳ داده‌ای در دسترس نیست — چند دقیقه بعد دوباره امتحان کن.",
  sub_ok: "🔔 فعال شد! هر شب ۲۴:۰۰ به وقت تهران گزارش روزانهٔ SAVIMU برات میاد.\nلغو: /unsubscribe",
  sub_dup: "🔔 قبلاً فعال شده — هر شب ۲۴:۰۰ تهران گزارش می‌گیری.\nلغو: /unsubscribe",
  unsub_ok: "🔕 لغو شد. هر وقت خواستی دوباره /subscribe بزن.",
  my_head: "⭐ پروکسی‌های ذخیره‌شدهٔ تو",
  my_empty: "هنوز چیزی ذخیره نکردی — از /best یا مینی‌اپ با دکمهٔ ⭐ ذخیره کن.",
  my_dead: "⚰️ چندتا از ذخیره‌شده‌هایت دیگر در فهرست زنده نیستند و حذف شدند:",
  deny: "🚫 این بخش فقط برای مدیرهای ربات باز می‌شه.\n🪪 ID شما: {id}",
  vote_done: "رأی ثبت شد {v}",
  saved: "ذخیره شد ⭐", unsaved: "از ذخیره‌ها حذف شد",
  saved_full: "لیستت پره (سقف {n}) — اول یکی رو حذف کن.",
  lang_ok: "زبان تغییر کرد: فارسی ✓", lang_bad: "زبان‌های موجود: fa / en",
  chan_ok: "📺 کانال ثبت شد: {ch}\nبا /post کارت روزانه را تست کن.",
  chan_bad: "❗ فرمت: /channel @username یا /channel -100…",
  chan_none: "هنوز کانالی ثبت نشده — با /channel @name تنظیم کن.",
  post_ok: "📣 کارت برای کانال ارسال شد.", post_fail: "❗ ارسال به کانال ناموفق بود — بات را ادمین کانال کن.",
  post_day: "کارت امروز قبلاً ارسال شده — با /post force نگیری ارسال دوباره انجام نمی‌شود.",
  bcast_ok: "📣 ارسال همگانی انجام شد — {ok} موفق · {bad} ناموفق",
  digest_none: "هنوز مشترکی نیست.", digest_ok: "📣 دایجست روزانه اجرا شد — ارسال‌شده: {s} · ناموفق: {f}",
  audit_none: "لاگ خالی است.", audit_head: "🧾 آخرین رویدادهای ادمین:",
  inline_foot: "\n\n⚡ SAVIMU — پروکسی زندهٔ MTProto · @{bot}", inline_none: "چیزی مطابق سرچت نبود — بجای آن /best را بزن.",
  card_head: "📡 کارت روزانهٔ SAVIMU", card_top: "🥇 سه پروکسی برتر امروز:", card_nochan: "کانالی برای ارسال ثبت نشده است.",
  dead_note: "⚠️ سلام! بعضی از پروکسی‌های ذخیره‌شدهٔ تو منقضی شدند و از لیستت حذف کردم ({n} مورد). برای جایگزین تازه: /best",
  late_note: "🚨 هشدار: اسنپ‌شات data بیش از {m} دقیقه کهنه است — پایپ‌لاین یا سکدولر گیر دارد.",
  unknown: "دستور نشناختم — /help رو بزن 😊",
  panel_head: "🛠 پنل مدیریت SAVIMU",
  panel_denied: "🚫 این بخش فقط برای مدیرهای ربات باز می‌شه.\n🪪 ID شما: {id}",
  p_stats: "📊 آمار زنده", p_sources: "🩺 منابع", p_subs: "👥 مشترکین", p_audit: "🧾 Audit",
  p_digest: "🌙 دایجست روزانه", p_card: "📺 کارت کانال", p_notify: "🔔 تست اعلان", p_cache: "🧹 پاک‌سازی کش",
  p_bc: "📢 برودکست", p_set: "⚙️ تنظیمات", p_back: "◀️ بازگشت به منو", p_cancel: "❌ لغو",
  p_bc_ask: "📢 متن برودکست را بفرست (HTML یا ساده). لغو با دکمهٔ زیر:",
  p_bc_prev: "پیش‌نمایش برودکست — ارسال به {n} مشترکین؟",
  p_bc_done: "📣 برودکست انجام شد — موفق {ok} · ناموفق {bad}",
  p_bc_none: "پیش‌نویس برودکست پیدا نشد — از منو دوباره شروع کن.",
  p_cache_ok: "🧹 کش پاک شد — بار بعدی مستقیم از شاخهٔ data می‌خواند",
  p_notify_ok: "🔔 پیام تستی برایت فرستادم — چک کن",
  p_subs_head: "👥 مشترکین دایجست ({n}) · کاربران شناخته‌شده: {u}",
  p_sources_head: "🩺 سلامت منابع:",
  p_digest_ask: "🌙 دایجست روزانه به همهٔ مشترکین اجرا شود؟",
  p_digest_done: "📣 دایجست اجرا شد — ارسال‌شده: {s} · ناموفق: {f}{sk}",
  p_set_head: "⚙️ تنظیمات فعلی:\n\n• کانال: {ch}\n• ساعات سکوت: {q}\n• آستانهٔ ران عقب: {lm} دقیقه\n\nتغییر: از وب‌پنل یا دستور /channel",
  p_set_qoff: "خاموش", p_set_qon: "فعال {a}:00 تا {b}:00"
};
const EN = {
  start: "👋 Welcome to SAVIMU!\n\nLive MTProto proxy collector for Telegram — real MTProto handshake validation, republished every 30 minutes.\n\nPick from the menu or search: <code>@SAVIMU_vbot gold</code>",
  help: "SAVIMU handbook 📖\n\n⚡ /best — top live proxies (gold/silver/bronze)\n📊 /status — pipeline status\n⭐ /my — your saved proxies\n🔍 inline search: @SAVIMU_vbot <gold|silver|faketls|…>\n🔔 /subscribe — daily digest (24:00 Tehran)\n🔕 /unsubscribe — stop digest\n🌐 /lang — switch language (fa/en)\n🚀 /app — live mini app\n🛠 /panel — admin panel (admin)",
  menu_best: "🥇 Top", menu_status: "📊 Status", menu_my: "⭐ Saved", menu_sub: "🔔 Daily digest",
  menu_unsub: "🔕 Unsubscribe", menu_app: "🚀 Mini app", menu_help: "ℹ️ Help",
  best_head: "⚡ Top live proxies", best_page: "Page {a} of {b} — out of {n} live proxies",
  best_empty: "⏳ No data right now — try /best again in a few minutes.",
  best_tier_all: "All tiers", best_tier_gold: "🥇 Gold", best_tier_silver: "🥈 Silver", best_tier_bronze: "🥉 Bronze",
  status_head: "📊 SAVIMU pipeline status",
  status_none: "⏳ No data available — try again in a few minutes.",
  sub_ok: "🔔 Done! You get the daily digest every night at 24:00 Tehran.\nStop: /unsubscribe",
  sub_dup: "🔔 Already active — daily digest at 24:00 Tehran.\nStop: /unsubscribe",
  unsub_ok: "🔕 Stopped. /subscribe anytime.",
  my_head: "⭐ Your saved proxies",
  my_empty: "Nothing saved yet — use ⭐ from /best or the mini app.",
  my_dead: "⚰️ Some of your saved proxies are no longer alive and were removed:",
  deny: "🚫 Admins only.\n🪪 Your ID: {id}",
  vote_done: "Vote saved {v}",
  saved: "Saved ⭐", unsaved: "Removed from saved",
  saved_full: "Saved list is full ({n}) — remove one first.",
  lang_ok: "Language switched: English ✓", lang_bad: "Available languages: fa / en",
  chan_ok: "📺 Channel set: {ch}\nTest with /post.",
  chan_bad: "❗ Format: /channel @username or /channel -100…",
  chan_none: "No channel configured — set one with /channel @name.",
  post_ok: "📣 Card sent to the channel.", post_fail: "❗ Post failed — make the bot an admin of the channel.",
  post_day: "Today's card was already sent — use /post with force.",
  bcast_ok: "📣 Broadcast done — {ok} ok · {bad} failed",
  digest_none: "No subscribers yet.", digest_ok: "📣 Daily digest run — sent: {s} · failed: {f}",
  audit_none: "Audit log is empty.", audit_head: "🧾 Latest admin events:",
  inline_foot: "\n\n⚡ SAVIMU — live MTProto proxies · @{bot}", inline_none: "Nothing matched — try /best instead.",
  card_head: "📡 SAVIMU daily card", card_top: "🥇 Today's top three:", card_nochan: "No channel configured.",
  dead_note: "⚠️ Heads up: some of your saved proxies expired and were removed ({n}). Fresh ones: /best",
  late_note: "🚨 Alert: the data snapshot is {m}+ minutes stale — the pipeline or its scheduler is stuck.",
  unknown: "Didn't get that — try /help 😊",
  panel_head: "🛠 SAVIMU admin panel",
  panel_denied: "🚫 Admins only.\n🪪 Your ID: {id}",
  p_stats: "📊 Live stats", p_sources: "🩺 Sources", p_subs: "👥 Subscribers", p_audit: "🧾 Audit",
  p_digest: "🌙 Daily digest", p_card: "📺 Channel card", p_notify: "🔔 Test notify", p_cache: "🧹 Clear cache",
  p_bc: "📢 Broadcast", p_set: "⚙️ Settings", p_back: "◀️ Back", p_cancel: "❌ Cancel",
  p_bc_ask: "📢 Send the broadcast text (HTML or plain). Cancel with the button below:",
  p_bc_prev: "Broadcast preview — send to {n} subscribers?",
  p_bc_done: "📣 Broadcast done — {ok} ok · {bad} failed",
  p_bc_none: "Broadcast draft not found — start again from the menu.",
  p_cache_ok: "🧹 Cache cleared — next read goes straight to the data branch",
  p_notify_ok: "🔔 Sent you a test message — check it",
  p_subs_head: "👥 Digest subscribers ({n}) · known users: {u}",
  p_sources_head: "🩺 Source health:",
  p_digest_ask: "🌙 Run the daily digest for all subscribers now?",
  p_digest_done: "📣 Digest run — sent: {s} · failed: {f}{sk}",
  p_set_head: "⚙️ Current settings:\n\n• Channel: {ch}\n• Quiet hours: {q}\n• Stale-run threshold: {lm} min\n\nChange via the web panel or /channel",
  p_set_qoff: "off", p_set_qon: "on {a}:00–{b}:00"
};
function t(lang, key, vars) {
  const dict = lang === "en" ? EN : FA;
  let s = dict[key] != null ? dict[key] : (FA[key] != null ? FA[key] : key);
  if (vars) for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}
function guessLang(code) { return code && String(code).toLowerCase().indexOf("fa") === 0 ? "fa" : "fa"; }

function hesc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function sha16(s) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(String(s)));
  return bufHex(d).slice(0, 16);
}

// ---------------------------------------------------------------- users, audit, votes, cfg

async function getUser(env, uid) {
  const raw = await kvGet(env, "user:" + uid);
  let u = null;
  try { u = raw ? JSON.parse(raw) : null; } catch (e) { u = null; }
  if (!u || typeof u !== "object") u = { id: uid, lang: "fa", subs: false, saved: [], votes: {}, joined: Date.now() };
  return u;
}

async function saveUser(env, u) {
  if (!u || !u.id) return;
  u.last = Date.now();
  if (Array.isArray(u.saved)) u.saved = u.saved.slice(0, FAVS_CAP);
  await kvPut(env, "user:" + u.id, JSON.stringify(u), USERS_TTL);
}

async function audit(env, tgUser, act, detail) {
  try {
    const raw = await kvGet(env, AUDIT_KEY);
    let log = [];
    try { log = raw ? JSON.parse(raw) : []; } catch (e) { log = []; }
    if (!Array.isArray(log)) log = [];
    log.unshift({ ts: new Date().toISOString(), uid: tgUser && tgUser.id, name: String((tgUser && (tgUser.first_name || tgUser.username)) || "").slice(0, 40), act: String(act).slice(0, 40), d: String(detail || "").slice(0, 120) });
    await kvPut(env, AUDIT_KEY, JSON.stringify(log.slice(0, AUDIT_CAP)), 90 * 86400);
  } catch (e) { /* fail-safe */ }
}

async function fbGet(env, hash) {
  const raw = await kvGet(env, "fb:" + hash);
  let f = null;
  try { f = raw ? JSON.parse(raw) : null; } catch (e) { f = null; }
  if (!f || typeof f !== "object") f = { up: 0, down: 0, users: {} };
  if (!f.users || typeof f.users !== "object") f.users = {};
  return f;
}

async function fbSet(env, hash, uid, vote) {
  const f = await fbGet(env, hash);
  f.users[String(uid)] = vote;
  const vals = Object.keys(f.users).map(function (k) { return f.users[k]; });
  f.up = vals.filter(function (v) { return v === 1; }).length;
  f.down = vals.filter(function (v) { return v === 2; }).length;
  await kvPut(env, "fb:" + hash, JSON.stringify(f), 180 * 86400);
  return { up: f.up, down: f.down };
}

const CFG_DEFAULT = { channel: null, quiet_enabled: false, quiet_start: 2, quiet_end: 8, late_min: 120 };
async function getBotCfg(env) {
  const raw = await kvGet(env, BOTCFG_KEY);
  let c = null;
  try { c = raw ? JSON.parse(raw) : null; } catch (e) { c = null; }
  return Object.assign({}, CFG_DEFAULT, c && typeof c === "object" ? c : {});
}

function tehranNow() {
  const td = new Date();
  const tt = new Date(td.getTime() + (3 * 60 + 30) * 6e4);
  return { h: tt.getUTCHours(), m: tt.getUTCMinutes(), day: tt.toISOString().slice(0, 10) };
}
function inQuietHours(cfg) {
  if (!cfg || cfg.quiet_enabled !== true) return false;
  const h = tehranNow().h, a = ((cfg.quiet_start == null ? 2 : cfg.quiet_start) % 24 + 24) % 24, b = ((cfg.quiet_end == null ? 8 : cfg.quiet_end) % 24 + 24) % 24;
  return a === b ? true : (a < b ? h >= a && h < b : h >= a || h < b);
}

// ---------------------------------------------------------------- data layer

async function jget(url) {
  try {
    const r = await fetch(url, { cf: { cacheTtl: 300 } });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}

function buildRow(r, tier) {
  if (!r) return null;
  let server = r.server;
  let port = Number(r.port) || 0;
  let secret = r.secret;
  // best.json entries carry the full tg://proxy link; secret lives inside it
  if ((!server || !port || !secret) && typeof r.link === "string" && r.link.indexOf("?") !== -1) {
    try {
      const q = new URLSearchParams(r.link.slice(r.link.indexOf("?") + 1));
      server = server || q.get("server");
      port = port || (Number(q.get("port")) || 0);
      secret = secret || q.get("secret");
    } catch (e) { /* fallthrough to validation */ }
  }
  if (!server || !port || !secret) return null;
  return {
    server: String(server),
    port: port,
    secret: String(secret),
    rtt: Math.round(Number(r.rtt_ms) || 0),
    streak: Number(r.streak) || 0,
    tier: tier,
    type: String(r.secret_type || "plain"),
    url: "https://t.me/proxy?server=" + encodeURIComponent(String(server)) + "&port=" + port + "&secret=" + String(secret)
  };
}

async function buildPayload(env) {
  const raw = RAW_DATA;
  const results = await Promise.all([
    jget(raw + "best.json"),
    jget(raw + "stats.json"),
    jget(raw + "heartbeat.json"),
    jget(raw + "sources-health.json")
  ]);
  const best = results[0];
  const stats = results[1];
  const beat = results[2];
  const health = results[3];
  if (!best) throw new Error("best_unavailable");

  const tiers = best.tiers || {};
  const rows = [];
  const pushTier = function (arr, tier) {
    if (!Array.isArray(arr)) return;
    for (const r of arr) { const row = buildRow(r, tier); if (row) rows.push(row); }
  };
  pushTier(tiers.gold, "gold");
  pushTier(tiers.silver, "silver");
  pushTier(tiers.bronze, "bronze");
  rows.sort(function (a, b) {
    const w = function (t) { return t === "gold" ? 0 : t === "silver" ? 1 : 2; };
    if (w(a.tier) !== w(b.tier)) return w(a.tier) - w(b.tier);
    return a.rtt - b.rtt;
  });

  const sources = Array.isArray(health && health.sources) ? health.sources : [];
  const sliced = rows.slice(0, 200);
  // per-row stable hash (server:port) — shared by votes, favorites and the mini app
  await Promise.all(sliced.map(async function (r) { r.hash = await sha16(r.server + ":" + r.port); }));
  return {
    ok: true,
    stale: false,
    generated_at: best.generated_at || (stats && stats.generated_at) || null,
    stats: stats ? {
      alive: stats.alive,
      checked: stats.checked,
      unique_candidates: stats.unique_candidates,
      alive_rate: stats.alive_rate,
      gold: (stats.tier_counts && stats.tier_counts.gold) || 0,
      silver: (stats.tier_counts && stats.tier_counts.silver) || 0,
      bronze: (stats.tier_counts && stats.tier_counts.bronze) || 0,
      quarantined_total: stats.quarantined_total != null ? stats.quarantined_total : null,
      rescued_this_run: stats.rescued_this_run != null ? stats.rescued_this_run : null,
      median_rtt_ms: Math.round(Number(stats.median_rtt_ms) || 0),
      sources_ok: stats.sources_ok,
      sources_total: stats.sources_total
    } : null,
    last_run_utc: (beat && beat.last_run_utc) || null,
    sources: sources.map(function (s) {
      return { name: s.name, type: s.type, ok: !!s.ok, links: s.links || 0, error: s.error || null };
    }),
    proxies: sliced
  };
}

async function loadData(env) {
  const cached = await kvGet(env, CACHE_KEY);
  if (cached) {
    try { return { payload: JSON.parse(cached), fromCache: true }; } catch (e) { /* fallthrough */ }
  }
  try {
    const payload = await buildPayload(env);
    await kvPut(env, CACHE_KEY, JSON.stringify(payload), CACHE_TTL);
    await kvPut(env, STALE_KEY, JSON.stringify(payload));
    return { payload: payload, fromCache: false };
  } catch (e) {
    const stale = await kvGet(env, STALE_KEY);
    if (stale) {
      try {
        const p = JSON.parse(stale);
        p.stale = true;
        return { payload: p, fromCache: true };
      } catch (e2) { /* fallthrough */ }
    }
    throw e;
  }
}

// ---------------------------------------------------------------- bot commands

function appKeyboard(extraRows) {
  const rows = [[{ text: "🚀 مینی‌اپ SAVIMU", web_app: { url: APP_URL } }]];
  if (extraRows) for (const r of extraRows) rows.push(r);
  return { inline_keyboard: rows };
}

function menuMain(user, lang) {
  const kb = [
    [{ text: t(lang, "menu_best"), callback_data: "best:gold:0" }, { text: t(lang, "menu_status"), callback_data: "status" }],
    [{ text: t(lang, "menu_my"), callback_data: "my" }, { text: user && user.subs ? t(lang, "menu_unsub") : t(lang, "menu_sub"), callback_data: "sub" }],
    [{ text: t(lang, "menu_app"), web_app: { url: APP_URL } }],
    [{ text: t(lang, "menu_help"), callback_data: "help" }, { text: (user && user.lang === "en") ? "🌐 en" : "🌐 fa", callback_data: "lang:" + (user && user.lang === "en" ? "en" : "fa") }]
  ];
  return { inline_keyboard: kb };
}

async function sendMenu(env, chatId, lang, text, user) {
  return tg(env, "sendMessage", {
    chat_id: chatId, text: text, parse_mode: "HTML",
    reply_markup: menuMain(user || await getUser(env, chatId), lang),
    disable_web_page_preview: true
  });
}

// ---- best list: shared builder for /best + pagination + vote/save callbacks

const TIER_FA_KEY = { all: "best_tier_all", gold: "best_tier_gold", silver: "best_tier_silver", bronze: "best_tier_bronze" };

function tierWord(lang, tier) { return t(lang, TIER_FA_KEY[tier] || "best_tier_all"); }

function filterRows(all, tier) {
  if (tier === "all" || !tier) return all;
  return all.filter(function (r) { return r.tier === tier; });
}

async function bestBody(env, lang, tier, off, uid) {
  let rows = [];
  let alive = null;
  let generated = null;
  let stale = false;
  try {
    const loaded = await loadData(env);
    const all = (loaded.payload && loaded.payload.proxies) || [];
    rows = filterRows(all, tier);
    alive = loaded.payload && loaded.payload.stats ? loaded.payload.stats.alive : null;
    generated = loaded.payload ? loaded.payload.generated_at : null;
    stale = !!(loaded.payload && loaded.payload.stale);
  } catch (e) { /* fail-safe */ }
  if (!rows.length) return { text: t(lang, "best_empty"), kb: appKeyboard() };
  const total = rows.length;
  const lastPage = Math.max(0, (Math.ceil(total / PAGE_SIZE) - 1) * PAGE_SIZE);
  const o = Math.max(0, Math.min(off || 0, lastPage));
  const page = rows.slice(o, o + PAGE_SIZE);
  const pages = Math.ceil(total / PAGE_SIZE);
  let text = t(lang, "best_head") + " — " + tierWord(lang, tier) + "\n"
    + t(lang, "best_page", { a: (o / PAGE_SIZE) + 1, b: pages, n: total }) + "\n"
    + (generated ? "🕒 " + String(generated).replace("T", " ").slice(0, 16) + " UTC" + (stale ? " ⚠️ stale" : "") + "\n" : "")
    + "➖➖➖➖➖➖";
  const kb = [];
  for (const r of page) {
    const h = await sha16(r.server + ":" + r.port);
    const idx = o + page.indexOf(r) + 1;
    text += "\n\n#" + idx + " " + (r.tier === "gold" ? "🥇" : r.tier === "bronze" ? "🥉" : "🥈") + " <b>" + hesc(r.server) + ":" + r.port + "</b>"
      + "\n⏱ " + r.rtt + "ms · ×" + r.streak + " · " + hesc(r.type);
    const f = await fbGet(env, h);
    const saved = uid ? await isSaved(env, uid, h) : false;
    kb.push([{ text: "⚡ اتصال · " + r.rtt + "ms", url: r.url }]);
    kb.push([
      { text: "👍 " + f.up, callback_data: "vote:" + h + ":1:" + tier + ":" + o },
      { text: "👎 " + f.down, callback_data: "vote:" + h + ":2:" + tier + ":" + o },
      { text: (saved ? "✅ ذخیره" : "⭐ ذخیره"), callback_data: "save:" + h + ":" + tier + ":" + o }
    ]);
  }
  const nav = [];
  if (o > 0) nav.push({ text: "◀️", callback_data: "best:" + tier + ":" + (o - PAGE_SIZE) });
  nav.push({ text: pages + "/" + ((o / PAGE_SIZE) + 1), callback_data: "noop" });
  if (o + PAGE_SIZE < total) nav.push({ text: "▶️", callback_data: "best:" + tier + ":" + (o + PAGE_SIZE) });
  kb.push(nav);
  kb.push([{ text: "🚀 مینی‌اپ SAVIMU", web_app: { url: APP_URL } }]);
  return { text: text, kb: { inline_keyboard: kb } };
}

async function isSaved(env, uid, hash) {
  if (!uid) return false;
  const u = await getUser(env, uid);
  return Array.isArray(u.saved) && u.saved.indexOf(hash) !== -1;
}

// saved-aware best page (per-user save state)
async function bestBodyFor(env, uid, lang, tier, off) {
  return bestBody(env, lang, tier, off, uid);
}

// ---- command bodies shared by messages and callback edits

async function statusBody(env, lang) {
  let lines = null;
  try {
    const loaded = await loadData(env);
    const p = loaded.payload || {};
    const s = p.stats || {};
    const beatAge = p.last_run_utc ? Math.round((Date.now() - new Date(p.last_run_utc).getTime()) / 6e4) : null;
    lines = "<b>" + t(lang, "status_head") + "</b>\n\n"
      + "• زنده: " + (s.alive != null ? s.alive : "؟") + (s.checked != null ? " از " + s.checked + " کاندید" : "") + (s.alive_rate != null ? " (" + s.alive_rate + "%)" : "") + "\n"
      + "• رده‌ها: 🥇 " + (s.gold != null ? s.gold : "؟") + " · 🥈 " + (s.silver != null ? s.silver : "؟") + (s.bronze != null ? " · 🥉 " + s.bronze : "") + "\n"
      + "• میانهٔ RTT: " + (s.median_rtt_ms || "؟") + "ms\n"
      + "• منابع سالم: " + (s.sources_ok != null ? s.sources_ok + "/" + s.sources_total : "؟") + "\n"
      + "• قرنطینه: " + (s.quarantined_total != null ? s.quarantined_total : "؟") + " · نجات این ران: " + (s.rescued_this_run != null ? s.rescued_this_run : "؟") + "\n"
      + "• آخرین ران: " + (p.last_run_utc ? String(p.last_run_utc).replace("T", " ").slice(0, 16) + " UTC" + (beatAge != null ? " (" + beatAge + " دقیقه پیش)" : "") : "؟") + "\n"
      + "• منابع: " + (p.sources || []).slice(0, 4).map(function (x) { return (x.ok ? "✅ " : "❌ ") + hesc(x.name); }).join(" · ");
    if (p.stale) lines += "\n\n⚠️ این داده کش قدیمی است — پایپ‌لاین موقتاً در دسترس نیست.";
  } catch (e) { /* fail-safe */ }
  if (!lines) lines = "<b>" + t(lang, "status_head") + "</b>\n\n" + t(lang, "status_none");
  return { text: lines, kb: appKeyboard() };
}

function helpBody(lang) {
  return { text: t(lang, "help"), kb: appKeyboard() };
}

async function myBody(env, uid, lang) {
  const u = await getUser(env, uid);
  const saved = Array.isArray(u.saved) ? u.saved : [];
  if (!saved.length) return { text: t(lang, "my_head") + "\n\n" + t(lang, "my_empty"), kb: appKeyboard() };
  let rows = [];
  let deadNote = "";
  try {
    const loaded = await loadData(env);
    const all = (loaded.payload && loaded.payload.proxies) || [];
    const byHash = {};
    for (const r of all) byHash[await sha16(r.server + ":" + r.port)] = r;
    const aliveSet = new Set(Object.keys(byHash));
    const dead = saved.filter(function (h) { return !aliveSet.has(h); });
    rows = saved.filter(function (h) { return aliveSet.has(h); }).map(function (h) { return byHash[h]; });
    if (dead.length) {
      u.saved = saved.filter(function (h) { return aliveSet.has(h); });
      await saveUser(env, u);
      deadNote = "\n\n⚰️ " + dead.length + " مورد دیگر در فهرست زنده نیست و حذف شد.";
    }
    let text = "<b>" + t(lang, "my_head") + "</b> (" + rows.length + ")" + deadNote;
    const kb = [];
    for (const r of rows.slice(0, 12)) {
      const h = await sha16(r.server + ":" + r.port);
      text += "\n\n" + (r.tier === "gold" ? "🥇" : r.tier === "bronze" ? "🥉" : "🥈") + " <b>" + hesc(r.server) + ":" + r.port + "</b> · " + r.rtt + "ms · " + hesc(r.type);
      kb.push([{ text: "⚡ اتصال · " + r.rtt + "ms", url: r.url }, { text: "🗑 حذف", callback_data: "unsave:" + h }]);
    }
    kb.push(appKeyboard().inline_keyboard[0]);
    return { text: text, kb: { inline_keyboard: kb } };
  } catch (e) {
    return { text: t(lang, "best_empty"), kb: appKeyboard() };
  }
}

// ---- commands

async function cmdStart(env, chatId, lang, from) {
  const user = await getUser(env, chatId);
  user.lang = user.lang || lang;
  await saveUser(env, user);
  await audit(env, from, "start", String(chatId));
  return sendMenu(env, chatId, user.lang, t(user.lang, "start"), user);
}

async function cmdBest(env, chatId, lang, uid, argText) {
  const arg = String(argText || "").trim().toLowerCase();
  const tier = arg === "gold" || arg === "طلا" ? "gold" : arg === "silver" || arg === "نقره" ? "silver" : arg === "bronze" || arg === "برنز" ? "bronze" : "gold";
  const body = await bestBodyFor(env, uid, lang, tier, 0);
  return tg(env, "sendMessage", { chat_id: chatId, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
}

async function cmdStatus(env, chatId, lang) {
  const body = await statusBody(env, lang);
  return tg(env, "sendMessage", { chat_id: chatId, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
}

async function cmdMy(env, chatId, lang, uid) {
  const body = await myBody(env, uid, lang);
  return tg(env, "sendMessage", { chat_id: chatId, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
}

async function cmdHelp(env, chatId, lang) {
  const body = helpBody(lang);
  return tg(env, "sendMessage", { chat_id: chatId, text: body.text, reply_markup: body.kb });
}

async function cmdApp(env, chatId) {
  return tg(env, "sendMessage", {
    chat_id: chatId,
    text: "🚀 مینی‌اپ SAVIMU — فهرست زندهٔ پروکسی‌ها با فیلتر رده/نوع، رأی، ذخیره و اتصال یک‌کلیکی:",
    reply_markup: appKeyboard()
  });
}

async function cmdSubscribe(env, chatId, lang, from) {
  const raw = (await kvGet(env, SUBS_KEY)) || "[]";
  let subs = [];
  try { subs = JSON.parse(raw); } catch (e) { /* keep empty */ }
  if (!Array.isArray(subs)) subs = [];
  const user = await getUser(env, chatId);
  if (subs.indexOf(chatId) === -1) {
    subs.push(chatId);
    await kvPut(env, SUBS_KEY, JSON.stringify(subs));
    user.subs = true;
    await saveUser(env, user);
    await audit(env, from, "subscribe", String(chatId));
    return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "sub_ok"), reply_markup: appKeyboard() });
  }
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "sub_dup") });
}

async function cmdUnsubscribe(env, chatId, lang, from) {
  const raw = (await kvGet(env, SUBS_KEY)) || "[]";
  let subs = [];
  try { subs = JSON.parse(raw); } catch (e) { /* keep empty */ }
  if (!Array.isArray(subs)) subs = [];
  await kvPut(env, SUBS_KEY, JSON.stringify(subs.filter(function (x) { return x !== chatId; })));
  const user = await getUser(env, chatId);
  user.subs = false;
  await saveUser(env, user);
  await audit(env, from, "unsubscribe", String(chatId));
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "unsub_ok") });
}

async function cmdLang(env, chatId, lang, uid, argText, from) {
  const arg = String(argText || "").trim().toLowerCase();
  const user = await getUser(env, uid);
  if (arg === "fa" || arg === "en") {
    user.lang = arg;
    await saveUser(env, user);
    await audit(env, from, "lang", arg);
    return tg(env, "sendMessage", { chat_id: chatId, text: t(arg, "lang_ok") });
  }
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "lang_bad") + "\n/lang fa · /lang en" });
}

async function cmdChannel(env, chatId, lang, uid, argText, from) {
  if (!(await isUserAdmin(env, uid))) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "deny", { id: uid }) });
  const arg = String(argText || "").trim();
  if (!/^(@[A-Za-z0-9_]{3,}|-100\d{8,})$/.test(arg)) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "chan_bad") });
  const cfg = await getBotCfg(env);
  cfg.channel = { id: arg, title: arg };
  const g = await tg(env, "getChat", { chat_id: arg });
  if (g && g.ok && g.result && g.result.title) cfg.channel.title = g.result.title;
  await kvPut(env, BOTCFG_KEY, JSON.stringify(cfg));
  await audit(env, from, "channel", arg);
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "chan_ok", { ch: cfg.channel.title }) });
}

async function cmdPost(env, chatId, lang, uid, from) {
  if (!(await isUserAdmin(env, uid))) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "deny", { id: uid }) });
  const res = await dailyChannelCard(env, true);
  if (res.skipped === "no_channel") return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "chan_none") });
  if (res.sent) { await audit(env, from, "post", "channel"); return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "post_ok") }); }
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "post_fail") + (res.error ? "\n" + res.error : "") });
}

async function cmdBroadcast(env, chatId, lang, uid, argText, from) {
  if (!(await isUserAdmin(env, uid))) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "deny", { id: uid }) });
  const text = String(argText || "").trim();
  if (!text) return tg(env, "sendMessage", { chat_id: chatId, text: "❗ /broadcast <متن>" });
  const res = await broadcastText(env, text);
  await audit(env, from, "broadcast", res.sent + "/" + res.total);
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "bcast_ok", { ok: res.sent, bad: res.failed }) });
}

async function cmdAudit(env, chatId, lang, uid) {
  if (!(await isUserAdmin(env, uid))) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "deny", { id: uid }) });
  const raw = await kvGet(env, AUDIT_KEY);
  let log = [];
  try { log = raw ? JSON.parse(raw) : []; } catch (e) { log = []; }
  if (!Array.isArray(log) || !log.length) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "audit_none") });
  let text = t(lang, "audit_head") + "\n\n";
  for (const e of log.slice(0, 15)) text += "• " + e.ts.slice(5, 16) + " · " + hesc(e.name || e.uid) + " · " + hesc(e.act) + " " + hesc(e.d || "") + "\n";
  return tg(env, "sendMessage", { chat_id: chatId, text: text });
}

// ---- in-bot admin panel (callback-driven, Ariston panel pattern)

function panelMenu(lang) {
  return { inline_keyboard: [
    [{ text: t(lang, "p_stats"), callback_data: "p:stats" }, { text: t(lang, "p_sources"), callback_data: "p:sources" }],
    [{ text: t(lang, "p_subs"), callback_data: "p:subs" }, { text: t(lang, "p_audit"), callback_data: "p:audit" }],
    [{ text: t(lang, "p_digest"), callback_data: "p:digest" }, { text: t(lang, "p_card"), callback_data: "p:card" }],
    [{ text: t(lang, "p_notify"), callback_data: "p:notify" }, { text: t(lang, "p_cache"), callback_data: "p:cache" }],
    [{ text: t(lang, "p_bc"), callback_data: "p:bc" }, { text: t(lang, "p_set"), callback_data: "p:set" }],
    [{ text: "🛠 وب‌پنل", web_app: { url: PANEL_URL } }]
  ] };
}

async function cmdPanel(env, chatId, uid, lang) {
  if (!(await isUserAdmin(env, uid))) {
    return tg(env, "sendMessage", { chat_id: chatId, text: t(lang || "fa", "panel_denied", { id: uid }) });
  }
  return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "panel_head"), reply_markup: panelMenu(lang) });
}

// ---- message router

async function handleUpdate(env, update) {
  try {
    const msg = update && update.message;
    if (!msg || !msg.chat || typeof msg.text !== "string") return;
    const chatId = msg.chat.id;
    const uid = (msg.from && msg.from.id) || chatId;
    const lang = guessLang(msg.from && msg.from.language_code);
    const text = msg.text.trim();
    const parts = text.split(/\s+/);
    const cmd = text.indexOf("/") === 0 ? parts[0].split("@")[0].slice(1).toLowerCase() : "";
    const argText = text.indexOf("/") === 0 ? parts.slice(1).join(" ") : "";
    const from = msg.from || {};
    // in-bot broadcast flow: an admin is composing the broadcast text (set from p:bc)
    if (text.indexOf("/") !== 0) {
      const pRaw = await kvGet(env, "pbc:" + uid);
      let st = null;
      try { st = pRaw ? JSON.parse(pRaw) : null; } catch (e) { st = null; }
      if (st && st.stage === "text") {
        st.stage = "confirm";
        st.text = text.slice(0, 3500);
        await kvPut(env, "pbc:" + uid, JSON.stringify(st), 600);
        const subsRaw2 = (await kvGet(env, SUBS_KEY)) || "[]";
        let subs2 = [];
        try { subs2 = JSON.parse(subsRaw2); } catch (e) { subs2 = []; }
        if (!Array.isArray(subs2)) subs2 = [];
        const n = subs2.length;
        return tg(env, "sendMessage", {
          chat_id: chatId,
          text: t(lang, "p_bc_prev", { n: n }) + "\n\n➖➖➖\n" + text.slice(0, 3000),
          reply_markup: { inline_keyboard: [[{ text: "✅ ارسال (" + n + ")", callback_data: "p:bcgo" }, { text: t(lang, "p_cancel"), callback_data: "p:bcno" }]] }
        });
      }
    }
    switch (cmd) {
      case "start": return cmdStart(env, chatId, lang, from);
      case "best": return cmdBest(env, chatId, lang, uid, argText);
      case "status": return cmdStatus(env, chatId, lang);
      case "my": return cmdMy(env, chatId, lang, uid);
      case "subscribe": return cmdSubscribe(env, chatId, lang, from);
      case "unsubscribe": return cmdUnsubscribe(env, chatId, lang, from);
      case "help": return cmdHelp(env, chatId, lang);
      case "app": return cmdApp(env, chatId);
      case "lang": return cmdLang(env, chatId, lang, uid, argText, from);
      case "channel": return cmdChannel(env, chatId, lang, uid, argText, from);
      case "post": return cmdPost(env, chatId, lang, uid, from);
      case "broadcast": return cmdBroadcast(env, chatId, lang, uid, argText, from);
      case "audit": return cmdAudit(env, chatId, lang, uid);
      case "panel": return cmdPanel(env, chatId, uid, lang);
      case "digest": return cmdDigest(env, chatId, uid, lang);
      default: return tg(env, "sendMessage", { chat_id: chatId, text: t(lang, "unknown"), reply_markup: menuMain(await getUser(env, chatId), lang) });
    }
  } catch (e) { /* webhook must never throw */ }
}

// ---- callbacks (Ariston pattern: edit in place, answer with toast)

async function handleCallback(env, cb) {
  try {
    if (!cb || !cb.data) return;
    const uid = cb.from && cb.from.id;
    const lang = guessLang(cb.from && cb.from.language_code);
    const data = String(cb.data);
    const msg = cb.message || {};
    const chatId = msg.chat && msg.chat.id;
    const mid = msg.message_id;
    const answer = function (text, showAlert) {
      return tg(env, "answerCallbackQuery", { callback_query_id: cb.id, text: text || "", show_alert: !!showAlert });
    };
    if (data === "noop") return answer("");

    // ---- in-bot admin panel (p:*)
    if (data.indexOf("p:") === 0) {
      const sub = data.slice(2);
      const admin = await isUserAdmin(env, uid);
      if (!admin) return answer(t(lang, "deny", { id: uid }), true);
      const editKb = async function (text2, kb) {
        await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: text2, parse_mode: "HTML", reply_markup: kb, disable_web_page_preview: true });
        return answer("");
      };
      const backRow = [{ text: t(lang, "p_back"), callback_data: "p:menu" }];
      if (sub === "menu") return editKb(t(lang, "panel_head"), panelMenu(lang));
      if (sub === "stats") {
        const body = await statusBody(env, lang);
        body.kb.inline_keyboard.push(backRow);
        return editKb(body.text, body.kb);
      }
      if (sub === "sources") {
        let text2 = "<b>" + t(lang, "p_sources_head") + "</b>\n\n";
        try {
          const loaded = await loadData(env);
          const srcs = (loaded.payload && loaded.payload.sources) || [];
          for (const s of srcs) text2 += (s.ok ? "✅ " : "❌ ") + hesc(s.name) + " — " + hesc(s.type) + " · " + s.links + "\n";
          if (!srcs.length) text2 += "—";
        } catch (e) { text2 += t(lang, "status_none"); }
        return editKb(text2, { inline_keyboard: [backRow] });
      }
      if (sub === "subs") {
        const subsRaw = (await kvGet(env, SUBS_KEY)) || "[]";
        let subs = [];
        try { subs = JSON.parse(subsRaw); } catch (e) { subs = []; }
        if (!Array.isArray(subs)) subs = [];
        const idxRaw = await kvGet(env, "idx:users");
        let idx = [];
        try { idx = idxRaw ? JSON.parse(idxRaw) : []; } catch (e) { idx = []; }
        if (!Array.isArray(idx)) idx = [];
        let text2 = "<b>" + t(lang, "p_subs_head", { n: subs.length, u: idx.length }) + "</b>\n\n";
        for (const s of subs.slice(0, 20)) text2 += "• " + s + "\n";
        if (!subs.length) text2 += "—";
        return editKb(text2, { inline_keyboard: [backRow] });
      }
      if (sub === "audit") {
        const raw = await kvGet(env, AUDIT_KEY);
        let log = [];
        try { log = raw ? JSON.parse(raw) : []; } catch (e) { log = []; }
        let text2 = "<b>" + t(lang, "audit_head") + "</b>\n\n";
        if (Array.isArray(log) && log.length) {
          for (const e of log.slice(0, 12)) text2 += "• " + e.ts.slice(5, 16) + " · " + hesc(e.name || e.uid) + " · " + hesc(e.act) + " " + hesc(e.d || "") + "\n";
        } else text2 += t(lang, "audit_none");
        return editKb(text2, { inline_keyboard: [backRow] });
      }
      if (sub === "digest") {
        return editKb(t(lang, "p_digest_ask"), { inline_keyboard: [[{ text: "✅ " + (lang === "en" ? "Run now" : "اجرا"), callback_data: "p:digestgo" }], backRow] });
      }
      if (sub === "digestgo") {
        const res = await dailyDigest(env, true);
        await audit(env, cb.from, "panel-digest", (res.sent || 0) + "/" + (res.total || res.sent || 0));
        return editKb(t(lang, "p_digest_done", { s: res.sent || 0, f: res.failed || 0, sk: res.skipped ? "\nℹ️ " + res.skipped : "" }), { inline_keyboard: [backRow] });
      }
      if (sub === "card") {
        const res = await dailyChannelCard(env, true);
        let text2;
        if (res.skipped === "no_channel") text2 = t(lang, "chan_none");
        else if (res.sent) { await audit(env, cb.from, "panel-card", "channel"); text2 = t(lang, "post_ok"); }
        else text2 = t(lang, "post_fail") + (res.error ? "\n" + hesc(res.error) : "");
        return editKb(text2, { inline_keyboard: [backRow] });
      }
      if (sub === "notify") {
        await tg(env, "sendMessage", { chat_id: uid, text: "🧪 ارسال تستی SAVIMU — کانال اعلان‌ها سالم است. (" + BUILD + ")" });
        return editKb(t(lang, "p_notify_ok"), { inline_keyboard: [backRow] });
      }
      if (sub === "cache") {
        await kvDel(env, CACHE_KEY);
        await audit(env, cb.from, "panel-cache", "clear");
        return editKb(t(lang, "p_cache_ok"), { inline_keyboard: [backRow] });
      }
      if (sub === "bc") {
        await kvPut(env, "pbc:" + uid, JSON.stringify({ stage: "text", ts: Date.now() }), 600);
        return editKb(t(lang, "p_bc_ask"), { inline_keyboard: [[{ text: t(lang, "p_cancel"), callback_data: "p:bcno" }]] });
      }
      if (sub === "bcno") {
        await kvDel(env, "pbc:" + uid);
        return editKb(t(lang, "panel_head"), panelMenu(lang));
      }
      if (sub === "bcgo") {
        const pRaw = await kvGet(env, "pbc:" + uid);
        let st = null;
        try { st = pRaw ? JSON.parse(pRaw) : null; } catch (e) { st = null; }
        if (!st || st.stage !== "confirm" || !st.text) return answer(t(lang, "p_bc_none"), true);
        const res = await broadcastText(env, st.text);
        await kvDel(env, "pbc:" + uid);
        await audit(env, cb.from, "panel-broadcast", res.sent + "/" + res.total);
        return editKb(t(lang, "p_bc_done", { ok: res.sent, bad: res.failed }), { inline_keyboard: [backRow] });
      }
      if (sub === "set") {
        const cfg = await getBotCfg(env);
        const qTxt = cfg.quiet_enabled ? t(lang, "p_set_qon", { a: cfg.quiet_start, b: cfg.quiet_end }) : t(lang, "p_set_qoff");
        return editKb(t(lang, "p_set_head", { ch: cfg.channel ? cfg.channel.title : "—", q: qTxt, lm: cfg.late_min != null ? cfg.late_min : 120 }), { inline_keyboard: [backRow] });
      }
      return answer("");
    }

    if (data === "status" || data === "help" || data === "my") {
      let body = null;
      if (data === "status") body = await statusBody(env, lang);
      if (data === "help") body = helpBody(lang);
      if (data === "my") body = await myBody(env, uid, lang);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
      return answer("");
    }

    if (data === "menu") {
      const user = await getUser(env, uid);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: t(user.lang || lang, "start"), parse_mode: "HTML", reply_markup: menuMain(user, user.lang || lang), disable_web_page_preview: true });
      return answer("");
    }

    if (data === "sub") {
      const user = await getUser(env, uid);
      const raw = (await kvGet(env, SUBS_KEY)) || "[]";
      let subs = [];
      try { subs = JSON.parse(raw); } catch (e) { subs = []; }
      if (!Array.isArray(subs)) subs = [];
      if (user.subs || subs.indexOf(uid) !== -1) {
        await kvPut(env, SUBS_KEY, JSON.stringify(subs.filter(function (x) { return x !== uid; })));
        user.subs = false;
        await saveUser(env, user);
        await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: t(lang, "unsub_ok"), reply_markup: menuMain(user, lang) });
        return answer(t(lang, "unsub_ok"));
      }
      subs.push(uid);
      await kvPut(env, SUBS_KEY, JSON.stringify(subs));
      user.subs = true;
      await saveUser(env, user);
      await audit(env, cb.from, "subscribe", String(uid));
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: t(lang, "sub_ok"), reply_markup: menuMain(user, lang) });
      return answer(t(lang, "sub_ok"));
    }

    if (data.indexOf("lang:") === 0) {
      const l = data.slice(5) === "en" ? "en" : "fa";
      const user = await getUser(env, uid);
      user.lang = l;
      await saveUser(env, user);
      await audit(env, cb.from, "lang", l);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: t(l, "start"), parse_mode: "HTML", reply_markup: menuMain(user, l), disable_web_page_preview: true });
      return answer(t(l, "lang_ok"));
    }

    if (data.indexOf("best:") === 0) {
      const seg = data.split(":");
      const tier = seg[1] || "gold";
      const off = Math.max(0, Number(seg[2]) || 0);
      const body = await bestBodyFor(env, uid, lang, tier, off);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
      return answer("");
    }

    if (data.indexOf("vote:") === 0) {
      const seg = data.split(":");
      const h = seg[1], v = seg[2] === "2" ? 2 : 1, tier = seg[3] || "gold", off = Math.max(0, Number(seg[4]) || 0);
      const counts = await fbSet(env, h, uid, v);
      const u = await getUser(env, uid);
      u.votes = u.votes || {};
      u.votes[h] = v;
      await saveUser(env, u);
      await audit(env, cb.from, "vote", h + ":" + v);
      const body = await bestBodyFor(env, uid, lang, tier, off);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
      return answer(t(lang, "vote_done", { v: v === 1 ? "👍" : "👎" }) + " · 👍 " + counts.up + " 👎 " + counts.down);
    }

    if (data.indexOf("unsave:") === 0) {
      const h = data.split(":")[1];
      const user = await getUser(env, uid);
      if (!Array.isArray(user.saved)) user.saved = [];
      const i = user.saved.indexOf(h);
      if (i !== -1) user.saved.splice(i, 1);
      await saveUser(env, user);
      await audit(env, cb.from, "unsave", h);
      const body = await myBody(env, uid, lang);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
      return answer(t(lang, "unsaved"));
    }

    if (data.indexOf("save:") === 0) {
      const seg = data.split(":");
      const tier = seg[2] || "gold";
      const off = Math.max(0, Number(seg[3]) || 0);
      const h = seg[1];
      const user = await getUser(env, uid);
      if (!Array.isArray(user.saved)) user.saved = [];
      const i = user.saved.indexOf(h);
      if (i !== -1) {
        user.saved.splice(i, 1);
        await saveUser(env, user);
        await audit(env, cb.from, "unsave", h);
        const body = await bestBodyFor(env, uid, lang, tier, off);
        await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
        return answer(t(lang, "unsaved"));
      }
      if (user.saved.length >= FAVS_CAP) return answer(t(lang, "saved_full", { n: FAVS_CAP }), true);
      user.saved.push(h);
      await saveUser(env, user);
      await audit(env, cb.from, "save", h);
      const body = await bestBodyFor(env, uid, lang, tier, off);
      await tg(env, "editMessageText", { chat_id: chatId, message_id: mid, text: body.text, parse_mode: "HTML", reply_markup: body.kb, disable_web_page_preview: true });
      return answer(t(lang, "saved"));
    }

    return answer("");
  } catch (e) { /* webhook must never throw */ }
}

// ---- inline search (Ariston handleInline pattern, proxy domain)

async function handleInline(env, iq) {
  try {
    const q = String(iq.query || "").trim().toLowerCase();
    const lang = guessLang(iq.from && iq.from.language_code);
    let tier = null;
    if (/(gold|طلا|🥇)/.test(q)) tier = "gold";
    else if (/(silver|نقره|🥈)/.test(q)) tier = "silver";
    else if (/(bronze|برنز|🥉)/.test(q)) tier = "bronze";
    let type = null;
    if (/(faketls|tls|فیک)/.test(q)) type = "faketls";
    else if (/(padded|پد)/.test(q)) type = "padded";
    else if (/(plain|ساده)/.test(q)) type = "plain";
    const free = q.replace(/(gold|silver|bronze|طلا|نقره|برنز|faketls|tls|فیک|padded|پد|plain|ساده|🥇|🥈|🥉)/g, " ").replace(/\s+/g, " ").trim();
    let rows = [];
    try {
      const loaded = await loadData(env);
      rows = (loaded.payload && loaded.payload.proxies) || [];
    } catch (e) { rows = []; }
    if (tier) rows = rows.filter(function (r) { return r.tier === tier; });
    if (type) rows = rows.filter(function (r) { return r.type === type; });
    if (free) rows = rows.filter(function (r) { return (r.server + ":" + r.port).indexOf(free) !== -1; });
    rows = rows.slice(0, INLINE_MAX);
    if (!rows.length) {
      return tg(env, "answerInlineQuery", {
        inline_query_id: iq.id, results: [], cache_time: 30,
        switch_pm_text: t(lang, "inline_none"), switch_pm_parameter: "start"
      });
    }
    const results = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "🔗";
      const h = await sha16(r.server + ":" + r.port);
      const f = await fbGet(env, h);
      results.push({
        type: "article",
        id: h + String(i).padStart(2, "0"),
        title: medal + " " + r.server + ":" + r.port + " · " + r.rtt + "ms",
        description: tierWord(lang, r.tier) + " · " + r.type + " · streak ×" + r.streak + " · 👍" + f.up + " 👎" + f.down,
        input_message_content: {
          message_text: medal + " <b>SAVIMU</b> · <b>" + hesc(r.server) + ":" + r.port + "</b>\n⏱ " + r.rtt + "ms · " + tierWord(lang, r.tier) + " · " + hesc(r.type) + " · ×" + r.streak + "\n<code>" + hesc(r.url) + "</code>" + t(lang, "inline_foot", { bot: "SAVIMU_vbot" }),
          parse_mode: "HTML"
        },
        reply_markup: { inline_keyboard: [[{ text: "⚡ اتصال", url: r.url }]] }
      });
    }
    return tg(env, "answerInlineQuery", { inline_query_id: iq.id, results: results, cache_time: 60, is_personal: true });
  } catch (e) {
    try { return tg(env, "answerInlineQuery", { inline_query_id: iq.id, results: [], cache_time: 10 }); } catch (e2) { return null; }
  }
}

// ---------------------------------------------------------------- digest

async function dailyDigest(env, force) {
  try {
    const subsRaw = await kvGet(env, SUBS_KEY);
    let subs = [];
    try { subs = subsRaw ? JSON.parse(subsRaw) : []; } catch (e) { subs = []; }
    if (!Array.isArray(subs) || !subs.length) return { sent: 0, failed: 0, blocked_removed: 0, skipped: "no_subs" };
    const today = new Date().toISOString().slice(0, 10);
    const last = await kvGet(env, DIGEST_KEY);
    if (!force && last === today) return { sent: 0, failed: 0, blocked_removed: 0, skipped: "already_sent" };
    const loaded = await loadData(env);
    const p = loaded && loaded.payload;
    if (!p || p.stale) return { sent: 0, failed: 0, blocked_removed: 0, skipped: "stale_data" };
    const s = p.stats || {};
    const top = (p.proxies || []).filter(function (r) { return r.tier === "gold"; }).slice(0, 3);
    const kb = top.map(function (r) {
      return [{ text: "⚡ " + r.rtt + "ms · " + r.server + ":" + r.port, url: r.url }];
    });
    kb.push([{ text: "🚀 مینی‌اپ SAVIMU", web_app: { url: APP_URL } }]);
    const text = "🌙 گزارش روزانهٔ SAVIMU — " + today + "\n\n"
      + "⚡ زنده: " + (s.alive != null ? s.alive : "؟") + (s.gold != null ? " (طلا " + s.gold + ")" : "") + "\n"
      + "⏱ میانهٔ RTT: " + (s.median_rtt_ms || "؟") + "ms\n"
      + "🩺 منابع سالم: " + (s.sources_ok != null ? s.sources_ok + "/" + s.sources_total : "؟") + "\n\n"
      + "سه پروکسی برتر امروز 👇";
    const blocked = [];
    let sent = 0;
    for (const id of subs) {
      const r = await tg(env, "sendMessage", { chat_id: id, text: text, reply_markup: { inline_keyboard: kb } });
      if (r && r.ok) sent++;
      if (r && r.ok === false && r.error_code === 403) blocked.push(id);
      await sleep(120);
    }
    if (blocked.length) {
      const next = subs.filter(function (x) { return blocked.indexOf(x) === -1; });
      await kvPut(env, SUBS_KEY, JSON.stringify(next));
    }
    await kvPut(env, DIGEST_KEY, today);
    return { sent: sent, failed: subs.length - sent, blocked_removed: blocked.length, skipped: null };
  } catch (e) { return { sent: 0, failed: 0, blocked_removed: 0, skipped: "error" }; }
}

async function cmdDigest(env, chatId, uid, lang) {
  const admin = await isUserAdmin(env, uid);
  if (!admin) return tg(env, "sendMessage", { chat_id: chatId, text: t(lang || "fa", "deny", { id: uid }) });
  const res = await dailyDigest(env, true);
  let text = "📣 دایجست روزانه اجرا شد — ارسال‌شده: " + (res.sent || 0) + " · ناموفق: " + (res.failed || 0);
  if (res.blocked_removed) text += " · بلاک‌شده حذف‌شده: " + res.blocked_removed;
  if (res.skipped) text += "\nℹ️ وضعیت: " + res.skipped + " (ارسالی انجام نشد)";
  return tg(env, "sendMessage", { chat_id: chatId, text: text });
}

// ---- broadcast shared by admin API and /broadcast command

async function broadcastText(env, text) {
  const subsRaw = await kvGet(env, SUBS_KEY);
  let subs = [];
  try { subs = subsRaw ? JSON.parse(subsRaw) : []; } catch (e) { subs = []; }
  if (!Array.isArray(subs)) subs = [];
  const targets = subs.slice(0, BROADCAST_CAP);
  const blocked = [];
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < targets.length; i++) {
    const r = await tg(env, "sendMessage", { chat_id: targets[i], text: text });
    if (r && r.ok) sent++;
    else {
      failed++;
      if (r && r.error_code === 403) blocked.push(targets[i]);
    }
    if ((i + 1) % BROADCAST_CHUNK === 0) await sleep(400);
  }
  if (blocked.length) {
    const next = subs.filter(function (x) { return blocked.indexOf(x) === -1; });
    await kvPut(env, SUBS_KEY, JSON.stringify(next));
  }
  return { total: targets.length, sent: sent, failed: failed, blocked_removed: blocked.length };
}

// ---- daily channel card (Ariston dailyChannelCard pattern)

async function dailyChannelCard(env, force) {
  try {
    const cfg = await getBotCfg(env);
    if (!cfg.channel || !cfg.channel.id) return { sent: 0, skipped: "no_channel" };
    const tday = tehranNow().day;
    const last = await kvGet(env, CARD_KEY);
    if (!force && last === tday) return { sent: 0, skipped: "already_sent" };
    const loaded = await loadData(env);
    const p = loaded && loaded.payload;
    if (!p || p.stale) return { sent: 0, skipped: "stale_data" };
    const s = p.stats || {};
    const top = (p.proxies || []).filter(function (r) { return r.tier === "gold"; }).slice(0, 3);
    const kb = top.map(function (r) {
      return [{ text: "⚡ " + r.rtt + "ms · " + r.server + ":" + r.port, url: r.url }];
    });
    kb.push([{ text: "🚀 مینی‌اپ SAVIMU", web_app: { url: APP_URL } }, { text: "📦 گیت‌هاب", url: REPO_URL }]);
    const text = "<b>📡 کارت روزانهٔ SAVIMU</b> — " + tday + "\n\n"
      + "⚡ زنده: <b>" + (s.alive != null ? s.alive : "؟") + "</b> از " + (s.checked != null ? s.checked : "؟") + " کاندید (" + (s.alive_rate != null ? s.alive_rate : "؟") + "%)\n"
      + "🥇 طلا: " + (s.gold != null ? s.gold : "؟") + " · 🥈 نقره: " + (s.silver != null ? s.silver : "؟") + "\n"
      + "⏱ میانهٔ RTT: " + (s.median_rtt_ms || "؟") + "ms\n"
      + "🩺 منابع سالم: " + (s.sources_ok != null ? s.sources_ok + "/" + s.sources_total : "؟") + "\n\n"
      + "<b>🥇 سه پروکسی برتر امروز:</b>";
    const r = await tg(env, "sendMessage", {
      chat_id: cfg.channel.id, text: text, parse_mode: "HTML",
      reply_markup: { inline_keyboard: kb }, disable_web_page_preview: true
    });
    if (r && r.ok) {
      await kvPut(env, CARD_KEY, tday, 2 * 86400);
      return { sent: 1, skipped: null };
    }
    return { sent: 0, skipped: null, error: r && r.description ? r.description : "send_failed" };
  } catch (e) {
    return { sent: 0, skipped: "error", error: String(e && e.message || e) };
  }
}

// ---- user index (for favDeathScan) — Ariston idxAdd pattern

async function idxAdd(env, uid) {
  const raw = await kvGet(env, "idx:users");
  let idx = [];
  try { idx = raw ? JSON.parse(raw) : []; } catch (e) { idx = []; }
  if (!Array.isArray(idx)) idx = [];
  if (idx.indexOf(uid) === -1) {
    idx.push(uid);
    await kvPut(env, "idx:users", JSON.stringify(idx.slice(0, 5000)));
  }
}

// ---- fav death scan: notify users whose saved proxies died (Ariston favDeathScan)

async function favDeathScan(env) {
  try {
    const tday = tehranNow().day;
    const last = await kvGet(env, FS_KEY);
    if (last === tday) return { scanned: 0, notified: 0, skipped: "already_scanned" };
    const loaded = await loadData(env);
    const p = loaded && loaded.payload;
    if (!p || p.stale) return { scanned: 0, notified: 0, skipped: "stale_data" };
    const all = (p.proxies || []);
    const aliveSet = new Set();
    for (const r of all) aliveSet.add(await sha16(r.server + ":" + r.port));
    const raw = await kvGet(env, "idx:users");
    let idx = [];
    try { idx = raw ? JSON.parse(raw) : []; } catch (e) { idx = []; }
    if (!Array.isArray(idx)) idx = [];
    let scanned = 0, notified = 0;
    for (const uid of idx.slice(0, 500)) {
      const u = await getUser(env, uid);
      if (!u || !Array.isArray(u.saved) || !u.saved.length) continue;
      scanned++;
      const dead = u.saved.filter(function (h) { return !aliveSet.has(h); });
      if (!dead.length) continue;
      u.saved = u.saved.filter(function (h) { return aliveSet.has(h); });
      await saveUser(env, u);
      await tg(env, "sendMessage", {
        chat_id: uid,
        text: "⚠️ سلام! " + dead.length + " پروکسی از لیست ذخیره‌شده‌هایت منقضی شد و حذفش کردم.\nجایگزین تازه: /best",
        reply_markup: appKeyboard()
      });
      notified++;
      await sleep(120);
    }
    await kvPut(env, FS_KEY, tday, 2 * 86400);
    return { scanned: scanned, notified: notified, skipped: null };
  } catch (e) { return { scanned: 0, notified: 0, skipped: "error" }; }
}

// ---- late run check: alert admins when the data snapshot goes too stale

async function lateRunCheck(env) {
  try {
    const loaded = await loadData(env);
    const p = loaded && loaded.payload;
    const gen = p && (p.last_run_utc || p.generated_at);
    if (!gen) return { alerted: false, reason: "no_data" };
    const ageMin = Math.round((Date.now() - new Date(gen).getTime()) / 6e4);
    const cfg = await getBotCfg(env);
    const thr = cfg.late_min != null ? (Number(cfg.late_min) || 120) : 120;
    if (ageMin < thr) return { alerted: false, reason: "fresh", ageMin: ageMin };
    const lastAlert = await kvGet(env, LR_KEY);
    if (lastAlert) return { alerted: false, reason: "recently_alerted", ageMin: ageMin };
    const admins = await getAdmins(env);
    for (const a of admins) {
      await tg(env, "sendMessage", { chat_id: a, text: "🚨 هشدار SAVIMU: اسنپ‌شات data " + ageMin + " دقیقه است که کهنه است — پایپ‌لاین یا سکدولر گیر کرده.\nچک: GitHub Actions → pipeline / heartbeat" });
      await sleep(100);
    }
    await kvPut(env, LR_KEY, new Date().toISOString(), 6 * 3600);
    return { alerted: true, ageMin: ageMin, admins: admins.length };
  } catch (e) { return { alerted: false, reason: "error" }; }
}

// ---------------------------------------------------------------- admin APIs

async function adminOverview(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  let payload = null;
  let cacheState = "empty";
  try {
    const loaded = await loadData(env);
    payload = loaded.payload;
    cacheState = loaded.fromCache ? (payload && payload.stale ? "stale" : "cache") : "live";
  } catch (e) { /* keep null */ }
  let subs = [];
  const subsRaw = await kvGet(env, SUBS_KEY);
  try { subs = subsRaw ? JSON.parse(subsRaw) : []; } catch (e) { subs = []; }
  if (!Array.isArray(subs)) subs = [];
  let usersN = 0;
  const idxRaw = await kvGet(env, "idx:users");
  try { const idx = idxRaw ? JSON.parse(idxRaw) : []; if (Array.isArray(idx)) usersN = idx.length; } catch (e) { /* keep 0 */ }
  const digestLast = await kvGet(env, DIGEST_KEY);
  const admins = await getAdmins(env);
  const botCfg = await getBotCfg(env);
  let auditLog = [];
  const aRaw = await kvGet(env, AUDIT_KEY);
  try { auditLog = aRaw ? JSON.parse(aRaw) : []; } catch (e) { auditLog = []; }
  if (!Array.isArray(auditLog)) auditLog = [];
  let hbAge = null;
  const hbRaw = await kvGet(env, "cache:hb");
  try { if (hbRaw) hbAge = Math.round((Date.now() - Number(hbRaw)) / 6e4); } catch (e) { hbAge = null; }
  return jresp({
    ok: true,
    build: BUILD,
    you: { id: user.id, name: user.first_name || "" },
    admins: admins,
    stats: payload ? payload.stats : null,
    last_run_utc: payload ? payload.last_run_utc : null,
    generated_at: payload ? payload.generated_at : null,
    sources: payload ? payload.sources : [],
    subs: subs.length,
    users: usersN,
    channel: botCfg.channel,
    cfg: { channel: botCfg.channel, quiet_enabled: botCfg.quiet_enabled, quiet_start: botCfg.quiet_start, quiet_end: botCfg.quiet_end, late_min: botCfg.late_min },
    digest_last: digestLast || null,
    cache: cacheState,
    audit: auditLog.slice(0, 20)
  });
}

async function adminBroadcast(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  let body = null;
  try { body = await request.json(); } catch (e) { return jresp({ ok: false, error: "bad_json" }, 400); }
  const text = body && typeof body.text === "string" ? body.text.trim().slice(0, 3500) : "";
  if (!text) return jresp({ ok: false, error: "empty_text" }, 400);
  const res = await broadcastText(env, text);
  await audit(env, user, "broadcast", res.sent + "/" + res.total);
  return jresp({ ok: true, total: res.total, sent: res.sent, failed: res.failed, blocked_removed: res.blocked_removed });
}

async function adminCacheClear(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  await kvDel(env, CACHE_KEY);
  return jresp({ ok: true, cleared: CACHE_KEY });
}

async function adminTestNotify(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  const r = await tg(env, "sendMessage", {
    chat_id: user.id,
    text: "🧪 ارسال تستی SAVIMU — اگر این پیام را می‌بینی، کانال اعلان‌ها سالم است. (" + BUILD + ")"
  });
  return jresp({ ok: !!r.ok, description: r.description || null });
}

async function adminDigestRun(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  const res = await dailyDigest(env, true);
  return jresp({ ok: true, digest: res });
}

// bot settings editor (Ariston panel "set" pattern) — merges into cfg:bot
async function adminSettings(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  let body = null;
  try { body = await request.json(); } catch (e) { return jresp({ ok: false, error: "bad_json" }, 400); }
  const cfg = await getBotCfg(env);
  if (body && body.channel === null) cfg.channel = null;
  if (body && typeof body.channel === "string") {
    const arg = body.channel.trim();
    if (!/^(@[A-Za-z0-9_]{3,}|-100\d{8,})$/.test(arg)) return jresp({ ok: false, error: "bad_channel" }, 400);
    cfg.channel = { id: arg, title: arg };
  }
  if (body && body.quiet_enabled != null) cfg.quiet_enabled = !!body.quiet_enabled;
  if (body && body.quiet_start != null) cfg.quiet_start = Math.max(0, Math.min(23, Number(body.quiet_start) || 0));
  if (body && body.quiet_end != null) cfg.quiet_end = Math.max(0, Math.min(23, Number(body.quiet_end) || 0));
  if (body && body.late_min != null) cfg.late_min = Math.max(15, Math.min(360, Number(body.late_min) || 120));
  await kvPut(env, BOTCFG_KEY, JSON.stringify(cfg));
  await audit(env, user, "settings", JSON.stringify({ ch: cfg.channel && cfg.channel.id, q: cfg.quiet_enabled, lm: cfg.late_min }).slice(0, 120));
  return jresp({ ok: true, cfg: cfg });
}

// ---- user mini-app APIs (initData-gated)

async function userAuth(env, request) {
  return verifyInitData(env, request.headers.get("x-init-data") || "");
}

async function apiProfile(request, env) {
  const user = await userAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  const u = await getUser(env, user.id);
  await idxAdd(env, user.id);
  return jresp({ ok: true, profile: { id: user.id, name: user.first_name || "", lang: u.lang || "fa", subs: !!u.subs, saved: (u.saved || []).length, saved_hashes: u.saved || [], votes: u.votes || {} } });
}

async function apiFavs(request, env) {
  const user = await userAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  const u = await getUser(env, user.id);
  await idxAdd(env, user.id);
  let rows = [];
  try {
    const loaded = await loadData(env);
    const all = (loaded.payload && loaded.payload.proxies) || [];
    const byHash = {};
    for (const r of all) byHash[await sha16(r.server + ":" + r.port)] = r;
    const saved = Array.isArray(u.saved) ? u.saved : [];
    const dead = saved.filter(function (h) { return !byHash[h]; });
    if (dead.length) {
      u.saved = saved.filter(function (h) { return !!byHash[h]; });
      await saveUser(env, u);
    }
    rows = saved.filter(function (h) { return !!byHash[h]; }).map(function (h) { return byHash[h]; });
  } catch (e) { rows = []; }
  return jresp({ ok: true, saved: rows });
}

async function apiVote(request, env) {
  const user = await userAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  let body = null;
  try { body = await request.json(); } catch (e) { return jresp({ ok: false, error: "bad_json" }, 400); }
  const hash = body && typeof body.hash === "string" ? body.hash.slice(0, 32) : "";
  const vote = body && Number(body.vote) === 2 ? 2 : 1;
  if (!/^[0-9a-f]{16}$/.test(hash)) return jresp({ ok: false, error: "bad_hash" }, 400);
  const counts = await fbSet(env, hash, user.id, vote);
  const u = await getUser(env, user.id);
  u.votes = u.votes || {};
  u.votes[hash] = vote;
  await saveUser(env, u);
  await audit(env, user, "vote-app", hash + ":" + vote);
  return jresp({ ok: true, up: counts.up, down: counts.down });
}

async function apiFavToggle(request, env) {
  const user = await userAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  let body = null;
  try { body = await request.json(); } catch (e) { return jresp({ ok: false, error: "bad_json" }, 400); }
  const hash = body && typeof body.hash === "string" ? body.hash.slice(0, 32) : "";
  if (!/^[0-9a-f]{16}$/.test(hash)) return jresp({ ok: false, error: "bad_hash" }, 400);
  const u = await getUser(env, user.id);
  if (!Array.isArray(u.saved)) u.saved = [];
  await idxAdd(env, user.id);
  const i = u.saved.indexOf(hash);
  if (i !== -1) u.saved.splice(i, 1);
  else {
    if (u.saved.length >= FAVS_CAP) return jresp({ ok: false, error: "full" }, 409);
    u.saved.push(hash);
  }
  await saveUser(env, u);
  return jresp({ ok: true, saved: i === -1, count: u.saved.length });
}

// public vote counts — batch, for the mini app cards
async function apiVotesBatch(request, env) {
  const url = new URL(request.url);
  const q = String(url.searchParams.get("h") || "");
  const hashes = q.split(",").filter(function (h) { return /^[0-9a-f]{16}$/.test(h); }).slice(0, 80);
  const out = {};
  for (const h of hashes) {
    const f = await fbGet(env, h);
    out[h] = { up: f.up, down: f.down };
  }
  return jresp({ ok: true, votes: out });
}

// ---------------------------------------------------------------- router

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";

      if (request.method === "POST" && path.indexOf("/webhook/") === 0) {
        const seg = path.slice("/webhook/".length);
        const headerTok = request.headers.get("x-telegram-bot-api-secret-token") || "";
        if (!env.WEBHOOK_SECRET || seg !== env.WEBHOOK_SECRET || headerTok !== env.WEBHOOK_SECRET) {
          return jresp({ ok: false, error: "forbidden" }, 403);
        }
        let update = null;
        try { update = await request.json(); } catch (e) { return jresp({ ok: false, error: "bad_json" }, 400); }
        const handler = update && update.inline_query
          ? handleInline(env, update.inline_query)
          : (update && update.callback_query ? handleCallback(env, update.callback_query) : handleUpdate(env, update));
        if (ctx && ctx.waitUntil) ctx.waitUntil(handler);
        else await handler;
        return jresp({ ok: true });
      }

      if (request.method === "GET") {
        if (path === "/health") return jresp({ ok: true, build: BUILD, service: "savimu-bot" });
        if (path === "/") return Response.redirect(url.origin + "/app", 302);
        if (path === "/app") return htmlResp(MINI_APP_HTML, 120);
        if (path === "/panel") return htmlResp(ADMIN_PANEL_HTML, 0);
        if (path === "/api/data") {
          try { return jresp((await loadData(env)).payload); }
          catch (e) { return jresp({ ok: false, error: "upstream_unavailable" }, 503); }
        }
        if (path === "/api/stats") {
          try {
            const loaded = await loadData(env);
            return jresp({ ok: true, stats: loaded.payload && loaded.payload.stats, last_run_utc: loaded.payload && loaded.payload.last_run_utc, generated_at: loaded.payload && loaded.payload.generated_at, stale: !!(loaded.payload && loaded.payload.stale) });
          } catch (e) { return jresp({ ok: false, error: "upstream_unavailable" }, 503); }
        }
        if (path === "/api/profile") return apiProfile(request, env);
        if (path === "/api/favs") return apiFavs(request, env);
        if (path === "/api/votes") return apiVotesBatch(request, env);
        if (path === "/api/admin/overview") return adminOverview(request, env);
        if (path === "/favicon.ico") return new Response(null, { status: 204 });
      }

      if (request.method === "POST") {
        if (path === "/api/vote") return apiVote(request, env);
        if (path === "/api/fav") return apiFavToggle(request, env);
        if (path === "/api/admin/broadcast") return adminBroadcast(request, env);
        if (path === "/api/admin/cache-clear") return adminCacheClear(request, env);
        if (path === "/api/admin/test-notify") return adminTestNotify(request, env);
        if (path === "/api/admin/digest-run") return adminDigestRun(request, env);
        if (path === "/api/admin/settings") return adminSettings(request, env);
        if (path === "/api/admin/channel-card") {
          const user = await adminAuth(env, request);
          if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
          return jresp({ ok: true, card: await dailyChannelCard(env, true) });
        }
      }

      return jresp({ ok: false, error: "not_found" }, 404);
    } catch (e) {
      return jresp({ ok: false, error: "internal", detail: String((e && e.message) || e) }, 500);
    }
  },

  async scheduled(controller, env, ctx) {
    const runAll = async function () {
      await dailyDigest(env);
      await dailyChannelCard(env);
      await favDeathScan(env);
      await lateRunCheck(env);
    };
    if (ctx && ctx.waitUntil) ctx.waitUntil(runAll());
    else await runAll();
  }
};

// ---------------------------------------------------------------- mini app (served at /app)

const MINI_APP_HTML = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>SAVIMU — مینی‌اپ پروکسی زنده</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
  --ink:#0E2931;--teal900:#12484C;--teal:#2B7574;--crimson:#861211;--mist:#E2E2E0;
  --g1:#7F0F49;--g2:#2A0857;--wm:#380858;
  --bg:#0E2931;--panel:#12323B;--panel2:#0C2830;--fg:#E9EFEE;--muted:#9FB4B2;
  --gold:#D9A441;--line:rgba(226,226,224,.14);--radius:16px;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0}
body{background:var(--bg);color:var(--fg);font-family:Vazirmatn,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;font-size:14px;line-height:1.65}
.wrap{max-width:520px;margin:0 auto;padding:12px 12px 30px}
.hd{display:flex;align-items:center;gap:10px;padding:6px 2px 14px}
.hd img{width:34px;height:34px;border-radius:9px}
.brand{font-weight:800;font-size:19px;letter-spacing:.14em;color:var(--fg)}
.sub{font-size:12px;color:var(--muted);margin-inline-start:auto;text-align:left}
.hero{background:linear-gradient(135deg,var(--g1),var(--g2));border-radius:var(--radius);padding:20px 16px;text-align:center;border:1px solid var(--line)}
.hero-num{font-size:44px;font-weight:900;line-height:1.1;letter-spacing:.02em}
.hero-lbl{color:#F2D9E7;font-size:13px;margin-top:2px}
.hero-meta{color:rgba(242,217,231,.75);font-size:11.5px;margin-top:8px;direction:ltr}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
.cell{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 6px;text-align:center}
.cell b{display:block;font-size:16px;font-weight:800}
.cell span{display:block;font-size:10.5px;color:var(--muted);margin-top:3px}
.cell.gold b{color:var(--gold)}
.chips{display:flex;gap:6px;margin-top:14px;flex-wrap:wrap}
.chip{background:var(--panel2);border:1px solid var(--line);color:var(--muted);border-radius:999px;padding:6px 13px;font-size:12.5px;font-family:inherit;cursor:pointer}
.chip.on{background:var(--teal);border-color:var(--teal);color:#fff}
.q{width:100%;margin-top:10px;background:var(--panel2);border:1px solid var(--line);border-radius:12px;color:var(--fg);padding:10px 14px;font-family:inherit;font-size:13.5px;outline:none}
.q::placeholder{color:var(--muted)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:10px}
.row1{display:flex;align-items:center;gap:8px}
.srv{font-family:ui-monospace,monospace;direction:ltr;font-size:13.5px;font-weight:700;word-break:break-all}
.badge{font-size:10.5px;border-radius:999px;padding:2px 9px;border:1px solid var(--line);color:var(--muted);white-space:nowrap}
.badge.gold{color:var(--gold);border-color:rgba(217,164,65,.5)}
.badge.silver{color:#C8D4D3}
.badge.ftls{color:#D67BB1;border-color:rgba(127,15,73,.55)}
.row2{display:flex;align-items:center;gap:10px;margin-top:9px;flex-wrap:wrap}
.meta{font-size:11.5px;color:var(--muted);direction:ltr}
.btn{margin-inline-start:auto;display:inline-flex;align-items:center;gap:6px;background:var(--teal);color:#fff;border:none;border-radius:10px;padding:7px 14px;font-size:12.5px;font-family:inherit;font-weight:700;cursor:pointer;text-decoration:none}
.btn.copy{background:var(--panel2);color:var(--fg);border:1px solid var(--line)}
.statebox{text-align:center;color:var(--muted);padding:22px 8px;font-size:13px}
.statebox button{margin-top:10px;background:var(--teal);color:#fff;border:none;border-radius:10px;padding:8px 18px;font-family:inherit;font-size:13px;cursor:pointer}
.tabs{display:flex;gap:8px;margin-top:14px}
.tab{flex:1;background:var(--panel);border:1px solid var(--line);color:var(--muted);border-radius:12px;padding:9px 0;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.tab.on{background:var(--teal);border-color:var(--teal);color:#fff}
.starrow{display:flex;gap:8px;align-items:center;margin-top:9px;flex-wrap:wrap}
.vote{background:var(--panel2);border:1px solid var(--line);color:var(--fg);border-radius:9px;padding:5px 11px;font-size:12px;font-family:inherit;cursor:pointer;font-variant-numeric:tabular-nums}
.vote.mine{border-color:var(--teal);color:#7FD3C9}
.vote.star{margin-inline-start:auto}
.skel{height:64px;border-radius:14px;margin-top:10px;background:linear-gradient(100deg,var(--panel) 40%,var(--panel2) 50%,var(--panel) 60%);background-size:200% 100%;animation:sh 1.1s infinite linear}
@keyframes sh{to{background-position:-200% 0}}
.ft{margin-top:22px;text-align:center;color:var(--muted);font-size:11.5px;border-top:1px solid var(--line);padding-top:14px}
.ft .links a{color:var(--teal);text-decoration:none;font-weight:700}
.ft .v{margin-top:8px;opacity:.7;direction:ltr}
.toast{position:fixed;inset-inline:0;bottom:22px;margin:auto;width:max-content;max-width:80%;background:var(--teal900);color:#fff;border-radius:999px;padding:8px 18px;font-size:12.5px;opacity:0;transition:opacity .25s;pointer-events:none;z-index:9}
.toast.show{opacity:1}
@media (prefers-reduced-motion:reduce){.skel{animation:none}}
</style>
</head>
<body>
<div class="wrap">
  <header class="hd">
    <img src="https://epodoniosz.github.io/SAVIMU/assets/logo/mark-on-dark.png" alt="" onerror="this.style.display='none'">
    <div class="brand">SAVIMU</div>
    <div class="sub">مینی‌اپ پروکسی زنده</div>
  </header>
  <section class="hero">
    <div class="hero-num" id="aliveBig">—</div>
    <div class="hero-lbl">پروکسی زندهٔ تأییدشده با هندشیک واقعی MTProto</div>
    <div class="hero-meta" id="heroMeta">در حال بارگذاری…</div>
  </section>
  <section class="grid">
    <div class="cell gold"><b id="stGold">—</b><span>🥇 طلا</span></div>
    <div class="cell"><b id="stSilver">—</b><span>🥈 نقره‌ای</span></div>
    <div class="cell"><b id="stMedian">—</b><span>میانهٔ RTT</span></div>
    <div class="cell"><b id="stSources">—</b><span>منابع سالم</span></div>
  </section>
  <div class="tabs" id="tabs" hidden>
    <button class="tab on" data-t="list">📋 فهرست زنده</button>
    <button class="tab" data-t="saved">⭐ مال من (<span id="savedN">0</span>)</button>
  </div>
  <div class="chips" id="chips">
    <button class="chip on" data-f="all">همه</button>
    <button class="chip" data-f="gold">🥇 طلا</button>
    <button class="chip" data-f="faketls">فیک‌تی‌ال‌اس</button>
    <button class="chip" data-f="fast">سریع‌ترین</button>
  </div>
  <input class="q" id="q" type="search" placeholder="جستجوی سرور…" inputmode="search">
  <div id="list"></div>
  <div id="state" class="statebox"></div>
  <footer class="ft">
    <div>داده‌ها از پایپ‌لاین SAVIMU — اسکن هر ۳۰ دقیقه، انتشار روی شاخهٔ data</div>
    <div class="links" style="margin-top:6px">
      <a href="https://epodoniosz.github.io/SAVIMU/" target="_blank" rel="noopener">سایت</a> ·
      <a href="https://github.com/EPODONIOSz/SAVIMU" target="_blank" rel="noopener">GitHub</a>
    </div>
    <div class="v">SAVIMU · app build P6.1</div>
  </footer>
</div>
<div id="toast" class="toast">کپی شد ✓</div>
<script>
var T = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
var state = { data: null, filter: "all", q: "", tab: "list", savedRows: [], savedHashes: [], votes: {}, mine: {}, profile: null };
function gid(id) { return document.getElementById(id); }
function authHeaders(extra) {
  var h = extra || {};
  if (T && T.initData) h["X-Init-Data"] = T.initData;
  return h;
}
function applyTheme() {
  if (!T || !T.themeParams) return;
  try {
    var p = T.themeParams;
    if (p.bg_color) document.documentElement.style.setProperty("--bg", p.bg_color);
    if (p.secondary_bg_color) document.documentElement.style.setProperty("--panel", p.secondary_bg_color);
    if (p.text_color) document.documentElement.style.setProperty("--fg", p.text_color);
    if (p.hint_color) document.documentElement.style.setProperty("--muted", p.hint_color);
  } catch (e) {}
}
function toast(msg) {
  var t = gid("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(function () { t.classList.remove("show"); }, 1600);
}
function fallbackCopy(url) {
  try {
    var ta = document.createElement("textarea");
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    toast("لینک اتصال کپی شد ✓");
  } catch (e) { toast("کپی نشد — دستی کپی کن"); }
}
function copyUrl(url) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast("لینک اتصال کپی شد ✓"); }, function () { fallbackCopy(url); });
    } else { fallbackCopy(url); }
  } catch (e) { fallbackCopy(url); }
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function loadProfile() {
  if (!T || !T.initData) return; // بدون initData بخش شخصی مخفی می‌ماند
  gid("tabs").hidden = false;
  fetch("/api/profile", { headers: authHeaders({ "cache-control": "no-store" }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok && d.profile) {
        state.profile = d.profile;
        state.savedHashes = d.profile.saved_hashes || [];
        state.mine = d.profile.votes || {};
        gid("savedN").textContent = d.profile.saved || 0;
        if (state.tab === "saved") renderList();
      }
    })
    .catch(function () {});
  fetch("/api/favs", { headers: authHeaders({ "cache-control": "no-store" }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok && d.saved) { state.savedRows = d.saved; if (state.tab === "saved") renderList(); }
    })
    .catch(function () {});
}
function fetchVotes(rows) {
  var hs = [];
  for (var i = 0; i < rows.length && hs.length < 80; i++) {
    if (rows[i].hash && state.votes[rows[i].hash] === undefined) hs.push(rows[i].hash);
  }
  if (!hs.length) return;
  fetch("/api/votes?h=" + hs.join(","))
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok && d.votes) {
        for (var k in d.votes) state.votes[k] = d.votes[k];
        renderList();
      }
    })
    .catch(function () {});
}
function sendVote(hash, v) {
  fetch("/api/vote", { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ hash: hash, vote: v }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok) {
        state.votes[hash] = { up: d.up, down: d.down };
        state.mine[hash] = v;
        renderList();
        toast("رأی ثبت شد " + (v === 1 ? "👍" : "👎"));
      } else if (d && d.error === "unauthorized") { toast("برای رأی از داخل تلگرام وارد شو"); }
    })
    .catch(function () { toast("خطای شبکه"); });
}
function toggleSave(hash) {
  fetch("/api/fav", { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ hash: hash }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok) {
        var i = state.savedHashes.indexOf(hash);
        if (d.saved && i === -1) { state.savedHashes.push(hash); toast("ذخیره شد ⭐"); }
        else if (!d.saved && i !== -1) { state.savedHashes.splice(i, 1); toast("از ذخیره‌ها حذف شد"); }
        gid("savedN").textContent = d.count;
        if (state.tab === "saved") loadSaved();
        else renderList();
      } else if (d && d.error === "full") { toast("لیستت پر است (سقف ۵۰)"); }
      else if (d && d.error === "unauthorized") { toast("برای ذخیره از داخل تلگرام وارد شو"); }
    })
    .catch(function () { toast("خطای شبکه"); });
}
function loadSaved() {
  fetch("/api/favs", { headers: authHeaders({ "cache-control": "no-store" }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && d.ok && d.saved) { state.savedRows = d.saved; renderList(); }
    })
    .catch(function () { renderList(); });
}
function filtered() {
  if (state.tab === "saved") {
    var sv = state.savedRows || [];
    var q2 = state.q.trim().toLowerCase();
    if (q2) sv = sv.filter(function (r) { return (r.server + ":" + r.port).toLowerCase().indexOf(q2) !== -1; });
    return sv.slice(0, 80);
  }
  var d = state.data;
  if (!d) return [];
  var rows = (d.proxies || []).slice();
  if (state.filter === "gold") rows = rows.filter(function (r) { return r.tier === "gold"; });
  if (state.filter === "faketls") rows = rows.filter(function (r) { return r.type === "faketls"; });
  if (state.filter === "fast") rows = rows.slice().sort(function (a, b) { return a.rtt - b.rtt; }).slice(0, 50);
  var q = state.q.trim().toLowerCase();
  if (q) rows = rows.filter(function (r) { return (r.server + ":" + r.port).toLowerCase().indexOf(q) !== -1; });
  return rows.slice(0, 80);
}
function renderStats() {
  var d = state.data;
  if (!d) return;
  var s = d.stats || {};
  gid("aliveBig").textContent = s.alive != null ? s.alive : "—";
  var meta = d.generated_at ? String(d.generated_at).replace("T", " ").slice(0, 16) + " UTC" : "";
  if (d.stale) meta = "کش قدیمی · " + meta;
  gid("heroMeta").textContent = meta || "—";
  gid("stGold").textContent = s.gold != null ? s.gold : "—";
  gid("stSilver").textContent = s.silver != null ? s.silver : "—";
  gid("stMedian").textContent = s.median_rtt_ms ? s.median_rtt_ms + "ms" : "—";
  gid("stSources").textContent = s.sources_ok != null ? s.sources_ok + "/" + s.sources_total : "—";
}
function renderList() {
  var rows = filtered();
  var box = gid("list");
  var htmlOut = "";
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var tierCls = r.tier === "gold" ? "badge gold" : "badge silver";
    var tierTxt = r.tier === "gold" ? "🥇 طلا" : r.tier === "bronze" ? "🥉 برنز" : "🥈 نقره‌ای";
    var typeCls = r.type === "faketls" ? "badge ftls" : "badge";
    var typeTxt = r.type === "faketls" ? "فیک‌تی‌ال‌اس" : (r.type === "padded" ? "پدینگ" : "ساده");
    var h = r.hash || "";
    var v = state.votes[h] || { up: 0, down: 0 };
    var isSaved = state.savedHashes.indexOf(h) !== -1;
    var mv = state.mine[h];
    htmlOut += '<div class="card">'
      + '<div class="row1"><div class="srv">' + esc(r.server + ":" + r.port) + '</div>'
      + '<span class="' + tierCls + '">' + tierTxt + '</span></div>'
      + '<div class="row2">'
      + '<span class="' + typeCls + '">' + typeTxt + '</span>'
      + '<span class="meta">' + r.rtt + 'ms · ×' + r.streak + '</span>'
      + '<a class="btn" href="' + esc(r.url) + '" target="_blank" rel="noopener">اتصال ⚡</a>'
      + '<button class="btn copy" data-url="' + esc(r.url) + '">کپی</button>'
      + '</div>'
      + (h ? '<div class="starrow">'
        + '<button class="vote' + (mv === 1 ? ' mine' : '') + '" data-h="' + h + '" data-v="1">👍 ' + (v.up || 0) + '</button>'
        + '<button class="vote' + (mv === 2 ? ' mine' : '') + '" data-h="' + h + '" data-v="2">👎 ' + (v.down || 0) + '</button>'
        + '<button class="vote star' + (isSaved ? ' mine' : '') + '" data-h="' + h + '" data-s="1">' + (isSaved ? '✅ ذخیره شد' : '⭐ ذخیره') + '</button>'
        + '</div>' : "")
      + '</div>';
  }
  box.innerHTML = htmlOut;
  var st = gid("state");
  if (!rows.length) {
    st.textContent = state.tab === "saved" ? "هنوز چیزی ذخیره نکردی — از تب فهرست با ⭐ ذخیره کن."
      : (state.q ? "چیزی مطابق جستجو پیدا نشد." : "فعلاً پروکسی‌ای با این فیلتر نیست — بعد از ران بعدی پایپ‌لاین برگرد.");
  } else { st.textContent = ""; }
  fetchVotes(rows);
}
function bindList() {
  gid("list").addEventListener("click", function (ev) {
    var c = ev.target.closest("button.copy");
    if (c) { copyUrl(c.getAttribute("data-url")); return; }
    var v = ev.target.closest("button.vote");
    if (v && v.getAttribute("data-h")) {
      if (v.getAttribute("data-s")) toggleSave(v.getAttribute("data-h"));
      else sendVote(v.getAttribute("data-h"), Number(v.getAttribute("data-v")));
    }
  });
  gid("tabs").addEventListener("click", function (ev) {
    var b = ev.target.closest(".tab");
    if (!b) return;
    var tabs = document.querySelectorAll("#tabs .tab");
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.remove("on");
    b.classList.add("on");
    state.tab = b.getAttribute("data-t");
    gid("chips").style.display = state.tab === "saved" ? "none" : "";
    if (state.tab === "saved") loadSaved();
    else renderList();
  });
}
function setLoading() {
  gid("list").innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  gid("state").textContent = "";
}
function setError(retryable) {
  gid("list").innerHTML = "";
  gid("state").textContent = "خطا در دریافت داده‌ها — پایپ‌لاین یا شبکه در دسترس نیست.";
  if (retryable) {
    var btn = document.createElement("button");
    btn.textContent = "تلاش دوباره";
    btn.addEventListener("click", load);
    gid("state").appendChild(btn);
  }
}
function load() {
  setLoading();
  fetch("/api/data", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (d) {
      if (!d || d.ok === false || !d.proxies) throw new Error("bad_payload");
      state.data = d;
      renderStats();
      renderList();
    })
    .catch(function () { setError(true); });
}
gid("chips").addEventListener("click", function (ev) {
  var c = ev.target.closest(".chip");
  if (!c) return;
  var chips = document.querySelectorAll("#chips .chip");
  for (var i = 0; i < chips.length; i++) chips[i].classList.remove("on");
  c.classList.add("on");
  state.filter = c.getAttribute("data-f");
  renderList();
});
gid("q").addEventListener("input", function (ev) {
  state.q = ev.target.value || "";
  renderList();
});
applyTheme();
bindList();
load();
loadProfile();
</script>
</body>
</html>`;

// ---------------------------------------------------------------- admin panel (served at /panel)

const ADMIN_PANEL_HTML = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>SAVIMU — پنل مدیریت</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{
  --ink:#0E2931;--teal900:#12484C;--teal:#2B7574;--crimson:#861211;--mist:#E2E2E0;
  --bg:#0E2931;--panel:#12323B;--panel2:#0C2830;--fg:#E9EFEE;--muted:#9FB4B2;
  --gold:#D9A441;--line:rgba(226,226,224,.14);--radius:14px;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0}
body{background:var(--bg);color:var(--fg);font-family:Vazirmatn,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;font-size:14px;line-height:1.65}
.wrap{max-width:520px;margin:0 auto;padding:14px 12px 30px}
.hd{display:flex;align-items:center;gap:10px;padding-bottom:14px}
.hd .t{font-weight:800;font-size:17px}
.hd .chip{margin-inline-start:auto;font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:3px 10px}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tile{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 8px;text-align:center}
.tile b{display:block;font-size:17px;font-weight:800}
.tile span{display:block;font-size:10.5px;color:var(--muted);margin-top:3px}
.sec{margin-top:18px;background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:14px}
.sec h3{margin:0 0 10px;font-size:14px}
table{width:100%;border-collapse:collapse;font-size:12px}
td,th{padding:6px 4px;border-bottom:1px solid var(--line);text-align:right}
th{color:var(--muted);font-weight:700;font-size:11px}
.ok{color:var(--teal);font-weight:700}
.bad{color:#E08A8A;font-weight:700}
.mono{direction:ltr;text-align:left;font-family:ui-monospace,monospace;font-size:11px}
textarea{width:100%;min-height:110px;background:var(--panel2);border:1px solid var(--line);border-radius:12px;color:var(--fg);padding:10px 12px;font-family:inherit;font-size:13px;outline:none;resize:vertical}
.btnrow{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
button.act{background:var(--teal);color:#fff;border:none;border-radius:10px;padding:9px 16px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer}
button.act.ghost{background:var(--panel2);color:var(--fg);border:1px solid var(--line)}
button.act:disabled{opacity:.55;cursor:wait}
#bcResult,#auxResult{margin-top:10px;font-size:12px;color:var(--muted);min-height:18px}
.denied{text-align:center;padding:40px 10px;color:var(--muted)}
.denied b{color:var(--fg);font-size:16px;display:block;margin-bottom:8px}
.form{display:flex;flex-direction:column;gap:10px;margin-top:4px}
.form label{display:flex;gap:8px;align-items:center;color:var(--muted);font-size:12.5px;flex-wrap:wrap}
.form input[type=text],.form input[type=number]{background:var(--panel2);border:1px solid var(--line);color:var(--fg);border-radius:8px;padding:7px 10px;font-family:inherit;font-size:13px;outline:none}
.form input.inp{flex:1;min-width:140px;direction:ltr}
.form .num{width:64px}
.form input[type=checkbox]{accent-color:var(--teal);width:16px;height:16px}
#setResult{margin-top:8px;font-size:12px;color:var(--muted);min-height:16px}
.ft{margin-top:22px;text-align:center;color:var(--muted);font-size:11px;border-top:1px solid var(--line);padding-top:12px;direction:ltr}
</style>
</head>
<body>
<div class="wrap">
  <header class="hd">
    <div class="t">🛠 پنل مدیریت SAVIMU</div>
    <div class="chip" id="who">—</div>
  </header>
  <div id="main" hidden>
    <section class="tiles">
      <div class="tile"><b id="tAlive">—</b><span>زنده</span></div>
      <div class="tile"><b id="tGold">—</b><span>🥇 طلا</span></div>
      <div class="tile"><b id="tMedian">—</b><span>میانهٔ RTT</span></div>
      <div class="tile"><b id="tSubs">—</b><span>مشترکین</span></div>
      <div class="tile"><b id="tUsers">—</b><span>کاربران</span></div>
      <div class="tile"><b id="tSources">—</b><span>منابع سالم</span></div>
      <div class="tile"><b id="tCache">—</b><span>وضعیت کش</span></div>
      <div class="tile"><b id="tChan" class="mono">—</b><span>کانال</span></div>
    </section>
    <section class="sec">
      <h3>📡 سلامت منابع</h3>
      <table id="srcTable">
        <thead><tr><th>منبع</th><th>نوع</th><th>وضعیت</th><th>لینک</th></tr></thead>
        <tbody></tbody>
      </table>
    </section>
    <section class="sec">
      <h3>📣 ارسال همگانی به مشترکین</h3>
      <textarea id="bcText" placeholder="متن پیام… (حداکثر ۳۵۰۰ کاراکتر)"></textarea>
      <div class="btnrow">
        <button class="act" id="bcSend">ارسال همگانی</button>
        <button class="act ghost" id="bcTest">ارسال تستی به من</button>
        <button class="act ghost" id="dgBtn">📣 ارسال دایجست روزانه</button>
        <button class="act ghost" id="cardBtn">📺 کارت کانال</button>
        <button class="act ghost" id="ccBtn">پاک‌سازی کش</button>
      </div>
      <div id="bcResult"></div>
    </section>
    <section class="sec">
      <h3>🧾 Audit — آخرین رویدادها</h3>
      <table id="audTable">
        <thead><tr><th>زمان</th><th>کاربر</th><th>عمل</th><th>جزئیات</th></tr></thead>
        <tbody></tbody>
      </table>
    </section>
    <section class="sec">
      <h3>⚙️ تنظیمات ربات</h3>
      <div class="form">
        <label>کانال <input type="text" id="setChan" class="inp" placeholder="@mychan یا -100…"></label>
        <label class="chk"><input type="checkbox" id="setQuiet"> ساعات سکوت فعال</label>
        <label>سکوت از <input type="number" id="setQs" class="num" min="0" max="23"> تا <input type="number" id="setQe" class="num" min="0" max="23"> (ساعت تهران)</label>
        <label>آستانهٔ هشدار ران عقب (دقیقه) <input type="number" id="setLate" class="num" min="15" max="360"></label>
        <div class="btnrow"><button class="act" id="setSave">ذخیرهٔ تنظیمات</button></div>
        <div id="setResult"></div>
      </div>
    </section>
    <footer class="ft">SAVIMU · panel build P6.1</footer>
  </div>
  <div id="denied" class="denied" hidden>
    <b>🚫 دسترسی نداری</b>
    <div id="deniedMsg">این پنل فقط برای مدیرهای ربات باز می‌شود. از دکمهٔ «پنل» داخل ربات وارد شو.</div>
    <div id="deniedId" class="mono" style="margin-top:10px"></div>
  </div>
</div>
<script>
var T = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
function gid(id) { return document.getElementById(id); }
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function authHeaders(extra) {
  var h = extra || {};
  if (T && T.initData) h["X-Init-Data"] = T.initData;
  return h;
}
function myId() {
  try { return T && T.initDataUnsafe && T.initDataUnsafe.user ? T.initDataUnsafe.user.id : null; }
  catch (e) { return null; }
}
function setTile(id, v) { gid(id).textContent = (v === null || v === undefined || v === "") ? "—" : String(v); }
function loadOverview() {
  fetch("/api/admin/overview", { headers: authHeaders({ "cache-control": "no-store" }) })
    .then(function (r) { if (r.status === 401) throw new Error("unauthorized"); return r.json(); })
    .then(function (d) {
      if (!d || !d.ok) throw new Error("bad");
      gid("main").hidden = false;
      gid("denied").hidden = true;
      setTile("tAlive", d.stats && d.stats.alive);
      setTile("tGold", d.stats && d.stats.gold);
      setTile("tMedian", d.stats && d.stats.median_rtt_ms ? d.stats.median_rtt_ms + "ms" : null);
      setTile("tSubs", d.subs);
      setTile("tUsers", d.users);
      setTile("tSources", d.stats && d.stats.sources_ok != null ? d.stats.sources_ok + "/" + d.stats.sources_total : null);
      setTile("tCache", d.cache);
      setTile("tChan", d.channel && d.channel.title ? d.channel.title : "تنظیم نشده");
      gid("who").textContent = "ادمین: " + (d.you && d.you.name ? d.you.name : d.you.id);
      var c = d.cfg || {};
      gid("setChan").value = c.channel && c.channel.id ? c.channel.id : "";
      gid("setQuiet").checked = !!c.quiet_enabled;
      gid("setQs").value = c.quiet_start != null ? c.quiet_start : 2;
      gid("setQe").value = c.quiet_end != null ? c.quiet_end : 8;
      gid("setLate").value = c.late_min != null ? c.late_min : 120;
      var tb = gid("srcTable").querySelector("tbody");
      var htmlOut = "";
      var srcs = d.sources || [];
      for (var i = 0; i < srcs.length; i++) {
        var s = srcs[i];
        htmlOut += "<tr><td>" + esc(s.name) + "</td><td>" + esc(s.type) + "</td><td class='" + (s.ok ? "ok" : "bad") + "'>" + (s.ok ? "سالم" : "خطا") + "</td><td>" + s.links + "</td></tr>";
      }
      if (!srcs.length) htmlOut = "<tr><td colspan='4'>داده‌ای نیست</td></tr>";
      tb.innerHTML = htmlOut;
      var ab = gid("audTable").querySelector("tbody");
      var aOut = "";
      var aud = d.audit || [];
      for (var j = 0; j < aud.length; j++) {
        var e = aud[j];
        aOut += "<tr><td class='mono'>" + esc(String(e.ts || "").slice(5, 16)) + "</td><td>" + esc(e.name || e.uid || "—") + "</td><td>" + esc(e.act || "") + "</td><td class='mono'>" + esc(e.d || "") + "</td></tr>";
      }
      if (!aud.length) aOut = "<tr><td colspan='4'>لاگ خالی است</td></tr>";
      ab.innerHTML = aOut;
    })
    .catch(function (e) {
      gid("main").hidden = true;
      gid("denied").hidden = false;
      var id = myId();
      gid("deniedId").textContent = id ? ("ID: " + id) : "";
      if (String(e && e.message) === "unauthorized") {
        gid("deniedMsg").textContent = "این پنل فقط برای مدیرهای ربات باز می‌شود.";
      } else {
        gid("deniedMsg").textContent = "خطا در دریافت داده‌ها — دوباره تلاش کن.";
      }
    });
}
gid("bcSend").addEventListener("click", function () {
  var btn = gid("bcSend");
  var txt = gid("bcText").value.trim();
  if (!txt) { gid("bcResult").textContent = "متن خالی است."; return; }
  btn.disabled = true;
  gid("bcResult").textContent = "در حال ارسال…";
  fetch("/api/admin/broadcast", { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify({ text: txt }) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      btn.disabled = false;
      if (d && d.ok) gid("bcResult").textContent = "ارسال شد: " + d.sent + " موفق · " + d.failed + " ناموفق · " + d.blocked_removed + " بلاک‌شده حذف شد (کل: " + d.total + ")";
      else gid("bcResult").textContent = "خطا: " + ((d && d.error) || "نامشخص");
    })
    .catch(function () { btn.disabled = false; gid("bcResult").textContent = "خطای شبکه"; });
});
gid("bcTest").addEventListener("click", function () {
  fetch("/api/admin/test-notify", { method: "POST", headers: authHeaders({}) })
    .then(function (r) { return r.json(); })
    .then(function (d) { gid("bcResult").textContent = d && d.ok ? "پیام تستی برایت رفت ✓" : "خطا: " + ((d && d.description) || "نامشخص"); })
    .catch(function () { gid("bcResult").textContent = "خطای شبکه"; });
});
gid("dgBtn").addEventListener("click", function () {
  var btn = gid("dgBtn");
  btn.disabled = true;
  gid("bcResult").textContent = "در حال ارسال دایجست…";
  fetch("/api/admin/digest-run", { method: "POST", headers: authHeaders({}) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      btn.disabled = false;
      if (d && d.ok) {
        var g = d.digest || {};
        gid("bcResult").textContent = "دایجست: " + (g.sent || 0) + " ارسال موفق · " + (g.failed || 0) + " ناموفق" + (g.skipped ? " · وضعیت: " + g.skipped : "");
      } else gid("bcResult").textContent = "خطا: " + ((d && d.error) || "نامشخص");
    })
    .catch(function () { btn.disabled = false; gid("bcResult").textContent = "خطای شبکه"; });
});
gid("ccBtn").addEventListener("click", function () {
  fetch("/api/admin/cache-clear", { method: "POST", headers: authHeaders({}) })
    .then(function (r) { return r.json(); })
    .then(function (d) { gid("bcResult").textContent = d && d.ok ? "کش پاک شد ✓ — بار بعدی مستقیم از شاخهٔ data می‌خواند" : "خطا"; loadOverview(); })
    .catch(function () { gid("bcResult").textContent = "خطای شبکه"; });
});
gid("cardBtn").addEventListener("click", function () {
  var btn = gid("cardBtn");
  btn.disabled = true;
  gid("bcResult").textContent = "در حال ارسال کارت به کانال…";
  fetch("/api/admin/channel-card", { method: "POST", headers: authHeaders({}) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      btn.disabled = false;
      if (d && d.ok) {
        var g = d.card || {};
        gid("bcResult").textContent = g.sent ? "کارت برای کانال ارسال شد ✓" : "ارسال نشد" + (g.skipped ? " — وضعیت: " + g.skipped : "") + (g.error ? " (" + g.error + ")" : "");
      } else gid("bcResult").textContent = "خطا: " + ((d && d.error) || "نامشخص");
    })
    .catch(function () { btn.disabled = false; gid("bcResult").textContent = "خطای شبکه"; });
});
gid("setSave").addEventListener("click", function () {
  var btn = gid("setSave");
  btn.disabled = true;
  gid("setResult").textContent = "در حال ذخیره…";
  var chan = gid("setChan").value.trim();
  var payload = {
    channel: chan ? chan : null,
    quiet_enabled: gid("setQuiet").checked,
    quiet_start: Number(gid("setQs").value) || 0,
    quiet_end: Number(gid("setQe").value) || 0,
    late_min: Number(gid("setLate").value) || 120
  };
  fetch("/api/admin/settings", { method: "POST", headers: authHeaders({ "content-type": "application/json" }), body: JSON.stringify(payload) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      btn.disabled = false;
      if (d && d.ok) { gid("setResult").textContent = "تنظیمات ذخیره شد ✓"; loadOverview(); }
      else gid("setResult").textContent = "خطا: " + ((d && d.error) || "نامشخص");
    })
    .catch(function () { btn.disabled = false; gid("setResult").textContent = "خطای شبکه"; });
});
if (T) { try { T.ready(); T.expand(); } catch (e) {} }
loadOverview();
</script>
</body>
</html>`;
