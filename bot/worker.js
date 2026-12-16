/**
 * SAVIMU — Telegram bot worker (P5.0)
 * Telegram bot + Mini App (/app) + admin panel (/panel) + daily digest on Cloudflare Workers.
 *
 * Contract: additive & fail-safe — every external call is wrapped, webhook never throws,
 * data endpoints fall back to a stale KV copy when the pipeline data branch is unreachable.
 * (No raw "\n" escapes inside the embedded HTML template literals — see Ariston D8.0.1 lesson.)
 */

const BUILD = "P5.0";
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
const CACHE_TTL = 600;
const BROADCAST_CHUNK = 25;
const BROADCAST_CAP = 300;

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
      median_rtt_ms: Math.round(Number(stats.median_rtt_ms) || 0),
      sources_ok: stats.sources_ok,
      sources_total: stats.sources_total
    } : null,
    last_run_utc: (beat && beat.last_run_utc) || null,
    sources: sources.map(function (s) {
      return { name: s.name, type: s.type, ok: !!s.ok, links: s.links || 0, error: s.error || null };
    }),
    proxies: rows.slice(0, 200)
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

async function cmdStart(env, chatId) {
  return tg(env, "sendMessage", {
    chat_id: chatId,
    text: "👋 به SAVIMU خوش اومدی!\n\nجمع‌آورندهٔ پروکسی زندهٔ MTProto تلگرام — هر ۳۰ دقیقه اسکن واقعی با هندشیک MTProto.\n\n⚡ /best — ده پروکسی برتر (طلا)\n📊 /status — وضعیت پایپ‌لاین\n🔔 /subscribe — گزارش روزانهٔ خودکار\n🔕 /unsubscribe — لغو گزارش\n🚀 /app — مینی‌اپ با فهرست زنده\n🛠 /panel — پنل مدیریت (فقط ادمین)",
    reply_markup: appKeyboard([[{ text: "📦 صفحهٔ گیت‌هاب", url: REPO_URL }]])
  });
}

async function cmdHelp(env, chatId) {
  return tg(env, "sendMessage", {
    chat_id: chatId,
    text: "کتابچهٔ SAVIMU 📖\n\n⚡ /best — ده پروکسی برتر (طلا)\n📊 /status — وضعیت پایپ‌لاین\n🔔 /subscribe — گزارش روزانهٔ خودکار (هر شب ۲۴:۰۰ تهران)\n🔕 /unsubscribe — لغو گزارش\n🚀 /app — مینی‌اپ با فهرست زنده و اتصال یک‌کلیکی\n🛠 /panel — پنل مدیریت (فقط ادمین)",
    reply_markup: appKeyboard()
  });
}

async function cmdApp(env, chatId) {
  return tg(env, "sendMessage", {
    chat_id: chatId,
    text: "🚀 مینی‌اپ SAVIMU — فهرست زندهٔ پروکسی‌ها با فیلتر رده/نوع، جستجو و اتصال یک‌کلیکی:",
    reply_markup: appKeyboard()
  });
}

async function cmdBest(env, chatId) {
  let rows = [];
  let alive = null;
  let generated = null;
  try {
    const loaded = await loadData(env);
    const all = (loaded.payload && loaded.payload.proxies) || [];
    rows = all.filter(function (r) { return r.tier === "gold"; }).slice(0, 10);
    if (!rows.length) rows = all.slice(0, 10);
    alive = loaded.payload && loaded.payload.stats ? loaded.payload.stats.alive : null;
    generated = loaded.payload ? loaded.payload.generated_at : null;
  } catch (e) { /* fail-safe */ }
  if (!rows.length) {
    return tg(env, "sendMessage", { chat_id: chatId, text: "⏳ الان داده‌ای در دسترس نیست — چند دقیقه بعد دوباره /best رو بزن." });
  }
  const kb = rows.map(function (r) {
    return [{ text: (r.tier === "gold" ? "🥇 " : "🥈 ") + r.rtt + "ms · " + r.server + ":" + r.port, url: r.url }];
  });
  kb.push([{ text: "🚀 فهرست کامل در مینی‌اپ", web_app: { url: APP_URL } }]);
  let text = "⚡ ده پروکسی برتر" + (alive != null ? " — از " + alive + " زندهٔ تأییدشده" : "");
  if (generated) text += "\n🕒 به‌روزرسانی: " + String(generated).replace("T", " ").slice(0, 16) + " UTC";
  return tg(env, "sendMessage", { chat_id: chatId, text: text, reply_markup: { inline_keyboard: kb } });
}

async function cmdStatus(env, chatId) {
  let lines = null;
  try {
    const loaded = await loadData(env);
    const p = loaded.payload || {};
    const s = p.stats || {};
    lines = "📊 وضعیت پایپ‌لاین SAVIMU\n\n"
      + "• زنده: " + (s.alive != null ? s.alive : "؟") + (s.checked != null ? " از " + s.checked + " کاندید" : "") + (s.alive_rate != null ? " (" + s.alive_rate + "%)" : "") + "\n"
      + "• رده‌ها: 🥇 " + (s.gold != null ? s.gold : "؟") + " · 🥈 " + (s.silver != null ? s.silver : "؟") + "\n"
      + "• میانهٔ RTT: " + (s.median_rtt_ms || "؟") + "ms\n"
      + "• منابع سالم: " + (s.sources_ok != null ? s.sources_ok + "/" + s.sources_total : "؟") + "\n"
      + "• آخرین ران: " + (p.last_run_utc ? String(p.last_run_utc).replace("T", " ").slice(0, 16) + " UTC" : "؟");
    if (p.stale) lines += "\n\n⚠️ این داده کش قدیمی است — پایپ‌لاین موقتاً در دسترس نیست.";
  } catch (e) { /* fail-safe */ }
  if (!lines) lines = "📊 وضعیت پایپ‌لاین SAVIMU\n\n⏳ داده‌ای در دسترس نیست — چند دقیقه بعد دوباره امتحان کن.";
  return tg(env, "sendMessage", { chat_id: chatId, text: lines, reply_markup: appKeyboard() });
}

async function cmdSubscribe(env, chatId) {
  const raw = (await kvGet(env, SUBS_KEY)) || "[]";
  let subs = [];
  try { subs = JSON.parse(raw); } catch (e) { /* keep empty */ }
  if (!Array.isArray(subs)) subs = [];
  if (subs.indexOf(chatId) === -1) {
    subs.push(chatId);
    await kvPut(env, SUBS_KEY, JSON.stringify(subs));
    return tg(env, "sendMessage", {
      chat_id: chatId,
      text: "🔔 فعال شد! هر شب ساعت ۲۴:۰۰ به وقت تهران گزارش روزانهٔ SAVIMU برات میاد.\nلغو: /unsubscribe",
      reply_markup: appKeyboard()
    });
  }
  return tg(env, "sendMessage", { chat_id: chatId, text: "🔔 قبلاً فعال شده — هر شب ۲۴:۰۰ تهران گزارش می‌گیری.\nلغو: /unsubscribe" });
}

async function cmdUnsubscribe(env, chatId) {
  const raw = (await kvGet(env, SUBS_KEY)) || "[]";
  let subs = [];
  try { subs = JSON.parse(raw); } catch (e) { /* keep empty */ }
  if (!Array.isArray(subs)) subs = [];
  const next = subs.filter(function (x) { return x !== chatId; });
  await kvPut(env, SUBS_KEY, JSON.stringify(next));
  return tg(env, "sendMessage", { chat_id: chatId, text: "🔕 لغو شد. هر وقت خواستی دوباره /subscribe بزن." });
}

async function cmdPanel(env, chatId, uid) {
  const admin = await isUserAdmin(env, uid);
  if (!admin) {
    return tg(env, "sendMessage", {
      chat_id: chatId,
      text: "🚫 این پنل فقط برای مدیرهای ربات باز می‌شه.\n🪪 ID شما: " + uid
    });
  }
  return tg(env, "sendMessage", {
    chat_id: chatId,
    text: "🛠 پنل مدیریت SAVIMU — آمار، سلامت منابع، ارسال همگانی و کش:",
    reply_markup: { inline_keyboard: [[{ text: "🛠 باز کردن پنل", web_app: { url: PANEL_URL } }]] }
  });
}

async function handleUpdate(env, update) {
  try {
    const msg = update && update.message;
    if (!msg || !msg.chat || typeof msg.text !== "string") return;
    const chatId = msg.chat.id;
    const uid = (msg.from && msg.from.id) || chatId;
    const text = msg.text.trim();
    const cmd = text.indexOf("/") === 0 ? text.split(/[\s@]/)[0].slice(1).toLowerCase() : "";
    if (!cmd) return;
    switch (cmd) {
      case "start": return cmdStart(env, chatId);
      case "best": return cmdBest(env, chatId);
      case "status": return cmdStatus(env, chatId);
      case "subscribe": return cmdSubscribe(env, chatId);
      case "unsubscribe": return cmdUnsubscribe(env, chatId);
      case "help": return cmdHelp(env, chatId);
      case "app": return cmdApp(env, chatId);
      case "panel": return cmdPanel(env, chatId, uid);
      case "digest": return cmdDigest(env, chatId, uid);
      default: return tg(env, "sendMessage", { chat_id: chatId, text: "دستور نشناختم — /help رو بزن 😊" });
    }
  } catch (e) { /* webhook must never throw */ }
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

async function cmdDigest(env, chatId, uid) {
  const admin = await isUserAdmin(env, uid);
  if (!admin) {
    return tg(env, "sendMessage", {
      chat_id: chatId,
      text: "🚫 این دستور فقط برای مدیرهای ربات باز می‌شه.\n🪪 ID شما: " + uid
    });
  }
  const res = await dailyDigest(env, true);
  let text = "📣 دایجست روزانه اجرا شد — ارسال‌شده: " + (res.sent || 0) + " · ناموفق: " + (res.failed || 0);
  if (res.blocked_removed) text += " · بلاک‌شده حذف‌شده: " + res.blocked_removed;
  if (res.skipped) text += "\nℹ️ وضعیت: " + res.skipped + " (ارسالی انجام نشد)";
  return tg(env, "sendMessage", { chat_id: chatId, text: text });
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
  const digestLast = await kvGet(env, DIGEST_KEY);
  const admins = await getAdmins(env);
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
    digest_last: digestLast || null,
    cache: cacheState
  });
}

async function adminBroadcast(request, env) {
  const user = await adminAuth(env, request);
  if (!user) return jresp({ ok: false, error: "unauthorized" }, 401);
  let body = null;
  try { body = await request.json(); } catch (e) { return jresp({ ok: false, error: "bad_json" }, 400); }
  const text = body && typeof body.text === "string" ? body.text.trim().slice(0, 3500) : "";
  if (!text) return jresp({ ok: false, error: "empty_text" }, 400);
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
  return jresp({ ok: true, total: targets.length, sent: sent, failed: failed, blocked_removed: blocked.length });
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
        if (ctx && ctx.waitUntil) ctx.waitUntil(handleUpdate(env, update));
        else await handleUpdate(env, update);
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
        if (path === "/api/admin/overview") return adminOverview(request, env);
        if (path === "/favicon.ico") return new Response(null, { status: 204 });
      }

      if (request.method === "POST") {
        if (path === "/api/admin/broadcast") return adminBroadcast(request, env);
        if (path === "/api/admin/cache-clear") return adminCacheClear(request, env);
        if (path === "/api/admin/test-notify") return adminTestNotify(request, env);
        if (path === "/api/admin/digest-run") return adminDigestRun(request, env);
      }

      return jresp({ ok: false, error: "not_found" }, 404);
    } catch (e) {
      return jresp({ ok: false, error: "internal", detail: String((e && e.message) || e) }, 500);
    }
  },

  async scheduled(controller, env, ctx) {
    if (ctx && ctx.waitUntil) ctx.waitUntil(dailyDigest(env));
    else await dailyDigest(env);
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
    <div class="v">SAVIMU · app build P5.0</div>
  </footer>
</div>
<div id="toast" class="toast">کپی شد ✓</div>
<script>
var T = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
var state = { data: null, filter: "all", q: "" };
function gid(id) { return document.getElementById(id); }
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
function filtered() {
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
    var tierTxt = r.tier === "gold" ? "🥇 طلا" : "🥈 نقره‌ای";
    var typeCls = r.type === "faketls" ? "badge ftls" : "badge";
    var typeTxt = r.type === "faketls" ? "فیک‌تی‌ال‌اس" : (r.type === "padded" ? "پدینگ" : "ساده");
    htmlOut += '<div class="card">'
      + '<div class="row1"><div class="srv">' + esc(r.server + ":" + r.port) + '</div>'
      + '<span class="' + tierCls + '">' + tierTxt + '</span></div>'
      + '<div class="row2">'
      + '<span class="' + typeCls + '">' + typeTxt + '</span>'
      + '<span class="meta">' + r.rtt + 'ms · ×' + r.streak + '</span>'
      + '<a class="btn" href="' + esc(r.url) + '" target="_blank" rel="noopener">اتصال ⚡</a>'
      + '<button class="btn copy" data-url="' + esc(r.url) + '">کپی</button>'
      + '</div></div>';
  }
  box.innerHTML = htmlOut;
  var st = gid("state");
  if (!rows.length) {
    st.textContent = state.q ? "چیزی مطابق جستجو پیدا نشد." : "فعلاً پروکسی‌ای با این فیلتر نیست — بعد از ران بعدی پایپ‌لاین برگرد.";
  } else { st.textContent = ""; }
}
function bindList() {
  gid("list").addEventListener("click", function (ev) {
    var b = ev.target.closest("button[data-url]");
    if (b) copyUrl(b.getAttribute("data-url"));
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
      <div class="tile"><b id="tSources">—</b><span>منابع سالم</span></div>
      <div class="tile"><b id="tCache">—</b><span>وضعیت کش</span></div>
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
        <button class="act ghost" id="ccBtn">پاک‌سازی کش</button>
      </div>
      <div id="bcResult"></div>
    </section>
    <footer class="ft">SAVIMU · panel build P5.0</footer>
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
      setTile("tSources", d.stats && d.stats.sources_ok != null ? d.stats.sources_ok + "/" + d.stats.sources_total : null);
      setTile("tCache", d.cache);
      gid("who").textContent = "ادمین: " + (d.you && d.you.name ? d.you.name : d.you.id);
      var tb = gid("srcTable").querySelector("tbody");
      var htmlOut = "";
      var srcs = d.sources || [];
      for (var i = 0; i < srcs.length; i++) {
        var s = srcs[i];
        htmlOut += "<tr><td>" + esc(s.name) + "</td><td>" + esc(s.type) + "</td><td class='" + (s.ok ? "ok" : "bad") + "'>" + (s.ok ? "سالم" : "خطا") + "</td><td>" + s.links + "</td></tr>";
      }
      if (!srcs.length) htmlOut = "<tr><td colspan='4'>داده‌ای نیست</td></tr>";
      tb.innerHTML = htmlOut;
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
if (T) { try { T.ready(); T.expand(); } catch (e) {} }
loadOverview();
</script>
</body>
</html>`;
