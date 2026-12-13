// Site Sağlığı → Hız testi: Google PageSpeed Insights, called from the server so the API key stays private.
// Google's shared key-less quota is used up every day for everyone, so a free API key is needed:
// PAGESPEED_API_KEY in Vercel, or the key saved from the panel (stored in the database as cfg:pskey).
const store = require("./store");

const KEY = "cfg:pskey";
async function key() {
  if (process.env.PAGESPEED_API_KEY) return { key: process.env.PAGESPEED_API_KEY.trim(), source: "env" };
  const k = await store.cmd("GET", KEY).catch(() => null);
  return k ? { key: k, source: "panel" } : { key: "", source: "" };
}
async function info() {
  const k = await key();
  return { set: !!k.key, source: k.source, tail: k.key ? k.key.slice(-4) : "" };
}
async function setKey(k) {
  k = String(k || "").trim();
  if (!k) { await store.cmd("DEL", KEY); return info(); }
  if (!/^[A-Za-z0-9_\-]{20,80}$/.test(k)) { const e = new Error("Bu bir Google API anahtarına benzemiyor (AIza… ile başlar)."); e.user = true; throw e; }
  await store.cmd("SET", KEY, k);
  return info();
}

function fail(code, message) { const e = new Error(message); e.code = code; return e; }

async function run(url, strategy) {
  url = String(url || "").trim();
  if (!/^https?:\/\/[^\s]+$/i.test(url)) throw fail("bad", "Geçerli bir adres girin (https:// ile).");
  strategy = strategy === "desktop" ? "desktop" : "mobile";
  const k = await key();
  const u = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=" + encodeURIComponent(url) + "&strategy=" + strategy + "&locale=tr" +
    (k.key ? "&key=" + encodeURIComponent(k.key) : "") + ["performance", "seo", "accessibility", "best-practices"].map(c => "&category=" + c).join("");
  let r, j;
  try {
    r = await fetch(u, { signal: AbortSignal.timeout(55000) });
    j = await r.json().catch(() => ({}));
  } catch (e) { throw fail("timeout", "Google 55 saniyede yanıt vermedi."); }
  if (!r.ok) {
    const msg = (j.error && j.error.message) || ("PageSpeed hata " + r.status);
    const reason = j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason || "";
    if (r.status === 429 && !k.key) throw fail("nokey", "Google'ın anahtarsız ortak kotası dolu, bu yüzden ölçüm yapılamıyor. Ücretsiz bir PageSpeed API anahtarı ekleyin.");
    if (r.status === 429) throw fail("quota", "API anahtarınızın günlük kotası doldu (" + msg + ").");
    if (r.status === 400 && /API key not valid|API_KEY_INVALID/i.test(msg + reason)) throw fail("badkey", "Kayıtlı API anahtarı geçersiz. Yeni bir anahtar girin.");
    if (r.status === 403) throw fail("badkey", "Google anahtarı reddetti: " + msg + " (Google Cloud'da PageSpeed Insights API açık olmalı.)");
    throw fail("google", msg);
  }
  const L = j.lighthouseResult, cat = L.categories, au = L.audits;
  const sc = id => Math.round((cat[id] && cat[id].score || 0) * 100);
  const metric = (id, name) => { const a = au[id]; return a ? [name, a.displayValue || "–", a.score == null ? 1 : a.score] : null; };
  const ops = Object.keys(au).map(id => au[id])
    .filter(a => a.details && a.details.type === "opportunity" && a.score != null && a.score < 0.9)
    .sort((a, b) => (b.details.overallSavingsMs || 0) - (a.details.overallSavingsMs || 0)).slice(0, 8)
    .map(a => [a.title, a.details.overallSavingsMs ? "≈ " + (a.details.overallSavingsMs / 1000).toFixed(1) + " sn kazanç" : a.displayValue || ""]);
  return {
    perf: sc("performance"), seo: sc("seo"), a11y: sc("accessibility"), bp: sc("best-practices"), url: L.finalDisplayedUrl || url, strategy, ops,
    metrics: [metric("first-contentful-paint", "İlk içerik görünümü (FCP)"), metric("largest-contentful-paint", "En büyük içerik (LCP)"), metric("total-blocking-time", "Toplam engelleme süresi (TBT)"), metric("cumulative-layout-shift", "Sayfa kayması (CLS)"), metric("speed-index", "Hız endeksi")].filter(Boolean)
  };
}
module.exports = { run, info, setKey };
