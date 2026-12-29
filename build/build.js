// Builds the static site into public/: home, booking page, route pages (airport × district), price list,
// legal pages, sitemap.xml, robots.txt, llms.txt and 404.html, in English (/) and in Turkish, Russian, German,
// French, Italian, Dutch and Arabic (right to left) under /tr, /ru, /de, /fr, /it, /nl and /ar.
// Prices come from data/pricing.json with the panel's saved prices and fees over it (build/live-prices.js), so a
// price saved in the panel updates every page on the next build (a panel save starts one, see api/admin.js).
// Run: node build/build.js
const fs = require("fs");
const path = require("path");
const P = require("../data/pricing.json");
// before the page modules below read the prices
if (require("./live-prices").apply(P)) console.log("Prices: the panel's");
const site = require("../data/site.json");
const Q = require("../public/assets/quote.js");
const I = require("./i18n");
const legal = require("./legal");
// Blog posts dated after today (Istanbul time) are scheduled: left out of the site until their day, when the
// morning cron in api/admin.js starts a new build. The panel's Blog page lists them (admin/blog.json, see blogFeed).
const ALL_POSTS = require("./blog");
const BLOG_PHOTOS = require("./blog-photos");
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
const POSTS = ALL_POSTS.filter(p => p.date <= TODAY);
// A post can carry `updated` (a later date when it was expanded); it shows from that day on
const postUpdated = p => p.updated && p.updated <= TODAY ? p.updated : p.date;
const PORT = require("./port");
const CO = require("./company");
const CI = require("./company-info");
const GUIDES = require("./guides");
const GI = require("./guides-i18n");
const DI = require("./districts");
const PL = require("./places");
const SV = require("./services");
const TOUR = require("./tour");
const AB = require("./about");
const HW = require("./howto");
const FL = require("./fleet");
const FQ = require("./faq");
const HB = require("./hubs");
const MAP = require("./map");
const POI = require("./poi");
// German, French, Italian and Dutch: page texts, blog posts and legal texts in one file per language
["de", "fr", "it", "nl"].forEach(l => {
  const X = require("./lang/" + l);
  I[l] = X.ui;
  ALL_POSTS.forEach(p => { p[l] = p[l] || X.blog[p.id]; });
});
// Turkish and Arabic: the same, plus their texts for every other page group and the zone and car names
["tr", "ar"].forEach(l => {
  const X = require("./lang/" + l);
  I[l] = { ...X.ui, dir: X.dir };
  ALL_POSTS.forEach(p => { p[l] = p[l] || X.blog[p.id]; });
  PORT[l] = X.port;
  CO.T[l] = X.company;
  DI.T[l] = X.districts.T;
  Object.keys(X.districts.Z).forEach(z => { DI.Z[z][l] = X.districts.Z[z]; });
  PL.T[l] = X.places.T;
  PL.L.forEach(x => { const y = X.places.L[x.id]; x.name[l] = y.name; x[l] = { about: y.about, sights: y.sights, tip: y.tip }; });
  SV.T[l] = X.services.T;
  SV.S.forEach(x => { x[l] = X.services.S[x.id]; });
  P.zones.forEach(z => Object.entries(X.zones[z.id] || {}).forEach(([k, v]) => { z[k][l] = v; }));
  P.cars.forEach(c => Object.entries(X.cars[c.id] || {}).forEach(([k, v]) => { c[k][l] = v; }));
  site.address[l] = X.site.address;
  if (X.site.meet) Object.keys(X.site.meet).forEach(a => { site.meet[a][l] = X.site.meet[a]; });
});

const OUT = path.join(__dirname, "..", "public");
const URL_ = (process.env.SITE_URL || site.url).replace(/\/$/, "");
const LANGS = ["en", "tr", "ru", "de", "fr", "it", "nl", "ar"];
// The same page in every language: { en: "/prices", ru: "/ru/ceny", ... }
// Every WhatsApp chat opened from the site starts with this line, so the team knows the customer came from the website (site.js uses SITE.hi).
const WA_HI = "Hello, I am writing to you from the ITB website.";
const waLink = text => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text ? WA_HI + "\n" + text : WA_HI)}`;
const WA = waLink();
const ALL = fn => Object.fromEntries(LANGS.map(l => [l, fn(l)]));
const AIRPORTS = P.zones.filter(z => z.type === "airport");
const PLACES = P.zones.filter(z => z.type !== "airport");
const CAR = id => P.cars.find(c => c.id === id);
const pages = [];

const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => v[k] != null ? v[k] : m);
// Busy hours (pricing rules, the panel's when it has saved): an airport's surcharge in % or null. The texts say
// "{pct}% more", so a fixed EUR surcharge is not written into them; the booking form still adds it.
const peakOf = a => { const r = P.rules.peak && P.rules.peak[a]; return r && r.pct > 0 && !r.fix ? r : null; };
// The texts' placeholders for both airports: {istFrom} {istTo} {sawFrom} {sawTo} {pct}, times in the language's
// clock style (15h00 in French). null when the two airports differ in %, or one has no % surcharge.
function peakVars(l) {
  const I_ = peakOf("IST"), S = peakOf("SAW"), hm = t => l === "fr" ? t.replace(":", "h") : t;
  return I_ && S && I_.pct === S.pct ? { istFrom: hm(I_.from), istTo: hm(I_.to), sawFrom: hm(S.from), sawTo: hm(S.to), pct: I_.pct } : null;
}
// The price tables' note: one-way prices, then the busy hours when both airports share them
LANGS.forEach(l => { const h = I[l].home, v = peakVars(l); if (v) h.routesLead += " " + fill(h.routesPeak, v); });
const minPrice = Math.min(...AIRPORTS.flatMap(a => PLACES.map(z => Q.base(P, a.id, z.id, "sedan")).filter(Boolean)));
// Highest one-way price of any route and car, for the price range in the structured data
const maxPrice = () => Math.max(...ROUTES.flatMap(([a, z]) => P.cars.map(c => Q.base(P, a, z, c.id)).filter(Boolean)));
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const dist = (a, b) => (P.dist[a] && P.dist[a][b]) || (P.dist[b] && P.dist[b][a]) || null;
const css = fs.readFileSync(path.join(OUT, "assets", "site.css"), "utf8");
const ver = require("crypto").createHash("md5").update(css + fs.readFileSync(path.join(OUT, "assets", "site.js"), "utf8") + fs.readFileSync(path.join(OUT, "assets", "timewheel.js"), "utf8") + fs.readFileSync(path.join(OUT, "assets", "map.js"), "utf8")).digest("hex").slice(0, 8);

// Every page: same head, header and footer. alts = the same page in every language.
function layout(o) {
  const t = I[o.lang], alts = o.alts || ALL(l => I[l].paths.home);
  const ld = [{
    "@context": "https://schema.org", "@type": "TaxiService", "@id": URL_ + "/#service", name: site.brand, alternateName: ["Istanbul Taxi Booking"].concat(site.listingName || []), url: URL_ + "/", logo: URL_ + "/img/icon-192.png", image: URL_ + "/img/og.png",
    telephone: site.phone, email: site.email, areaServed: { "@type": "City", name: "Istanbul" },
    ...(site.profiles && site.profiles.length ? { sameAs: site.profiles } : {}),
    hoursAvailable: { "@type": "OpeningHoursSpecification", dayOfWeek: DAYS, opens: "00:00", closes: "23:59" },
    offers: { "@type": "AggregateOffer", priceCurrency: P.currency, lowPrice: minPrice, highPrice: maxPrice(), offerCount: ROUTES.length * P.cars.length },
    provider: {
      "@type": "TravelAgency", "@id": URL_ + "/#company", name: site.company, alternateName: [site.brand].concat(site.listingName || []), foundingDate: site.founded, url: URL_ + "/", telephone: site.phone, email: site.email,
      address: { "@type": "PostalAddress", addressLocality: "Istanbul", addressCountry: "TR" }, areaServed: { "@type": "City", name: "Istanbul" },
      priceRange: `€${minPrice}–€${maxPrice()}`, openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: DAYS, opens: "00:00", closes: "23:59" },
      knowsLanguage: LANGS, identifier: { "@type": "PropertyValue", name: "TÜRSAB licence", value: site.tursab },
      ...(site.profiles && site.profiles.length ? { sameAs: site.profiles } : {})
    }
  }].concat(o.ld || []);
  const head = `<!doctype html><html lang="${t.htmlLang}"${t.dir ? ` dir="${t.dir}"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}">${site.googleVerification && o.path === I.en.paths.home ? `<meta name="google-site-verification" content="${esc(site.googleVerification)}">` : ""}${site.yandexVerification && o.path === I.en.paths.home ? `<meta name="yandex-verification" content="${esc(site.yandexVerification)}">` : ""}
<link rel="canonical" href="${URL_}${o.path === "/" ? "/" : o.path}">
${o.alts ? (o.hl || LANGS).map(l => `<link rel="alternate" hreflang="${l}" href="${URL_}${o.alts[l]}">`).join("") + `<link rel="alternate" hreflang="x-default" href="${URL_}${o.alts.en}">` : ""}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${URL_}${o.path}"><meta property="og:image" content="${URL_}${o.og || "/img/og.png"}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#000000"><link rel="icon" href="/img/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="/img/icon-192.png">
${o.noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="preload" href="/fonts/noto-sans-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/site.css?v=${ver}">
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n")}
</head><body>`;
  const p = t.paths;
  const header = `<header class="top"><div class="wrap top-in">
<a class="logo" href="${p.home}"><img src="/img/logo.webp" alt="${esc(site.brand)} – Istanbul Taxi Booking" width="92" height="52"></a>
<nav class="nav"><div class="nav-links" id="nav-links"><button class="menu-x" type="button" aria-label="Close" data-menu-close>×</button><a href="${p.prices}">${t.nav.prices}</a><a href="${FL[o.lang].path}">${t.nav.fleet}</a><a href="${HW[o.lang].path}">${t.nav.how}</a><a href="${FQ[o.lang].path}">${t.nav.faq}</a><a href="${p.blog}">${t.nav.blog}</a>${o.lang === "en" ? `<a href="${MAP.T.path}">${MAP.T.nav}</a>` : ""}</div>
${langSwitch(o.lang, alts)}</nav>
<a class="btn btn-y btn-sm" href="${p.book}">${t.nav.book}</a>
<button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav-links" data-menu><span></span></button><div class="menu-bg" data-menu-close></div></div></header>`;
  const popular = [["IST", "sultanahmet"], ["IST", "taksim"], ["IST", "kadikoy"], ["SAW", "taksim"], ["SAW", "kadikoy"], ["SAW", "sultanahmet"]];
  const footer = `<footer class="foot"><div class="wrap foot-in">
<div><a class="logo" href="${p.home}"><img src="/img/logo.webp" alt="${esc(site.brand)}" width="141" height="80" loading="lazy"></a>
<p><bdi>${esc(site.company)}</bdi><br>${esc(site.address[o.lang])}<br>${t.footer.tursab}: ${esc(site.tursab)}</p></div>
<div><h3>${t.footer.routes}</h3>${popular.map(([a, z]) => `<a href="${p.route(a, Q.zone(P, z).slug)}">${esc(Q.zone(P, a).short[o.lang])} → ${esc(Q.zone(P, z).short[o.lang])}</a>`).join("")}<a href="${PORT[o.lang].path}">${esc(Q.zone(P, "galataport").name[o.lang])}</a>${o.lang === "en" ? `<a href="${MAP.T.path}">Istanbul transfer map</a>` : ""}${GUIDES.map(g => GI.text(g, o.lang)).map(x => `<a href="${x.path}">${esc(x.nav)}</a>`).join("")}</div>
<div><h3>${SV.T[o.lang].head}</h3>${SV.S.map(x => `<a href="${x[o.lang].path}">${esc(x[o.lang].nav)}</a>`).join("")}</div>
<div><h3>${CO.T[o.lang].head}</h3><a href="${AB[o.lang].path}">${esc(AB[o.lang].nav)}</a>${CO.ORDER.map(k => `<a href="${CO.path(o.lang, k)}">${CO.T[o.lang].pages[k].nav}</a>`).join("")}</div>
<div><h3>${t.footer.contact}</h3><a href="${WA}" rel="noopener">WhatsApp <bdi dir="ltr">${esc(site.phone)}</bdi></a><a href="tel:${site.phone.replace(/\s/g, "")}"><bdi dir="ltr">${esc(site.phone)}</bdi></a><a href="mailto:${site.email}">${esc(site.email)}</a></div>
<div><h3>${t.footer.legal}</h3><a href="${p.terms}">${t.ui.terms}</a><a href="${p.privacy}">${t.ui.privacy}</a><a href="${p.prices}">${t.nav.prices}</a><a href="${p.blog}">${t.nav.blog}</a></div>
</div><div class="wrap copy">© ${new Date().getFullYear()} ${esc(site.brand)}. ${t.footer.rights}</div></footer>
<a class="wa-float" href="${WA}" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg></a>
<script>window.SITE=${JSON.stringify({ lang: o.lang, book: p.book, wa: site.whatsapp, hi: WA_HI })};</script>
${o.scripts || ""}<script src="/assets/timewheel.js?v=${ver}" defer></script><script src="/assets/site.js?v=${ver}" defer></script></body></html>`;
  const html = head + header + "<main>" + o.body + "</main>" + footer;
  // right-to-left pages: arrows point the reading direction
  return t.dir === "rtl" ? html.replace(/→/g, "←") : html;
}

function write(p, html) {
  const file = p === "/" ? "index.html" : p.replace(/^\//, "") + ".html";
  const f = path.join(OUT, file);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}
function page(o) {
  write(o.path, layout(o));
  if (!o.noindex) pages.push({ path: o.path, alts: o.alts, hl: o.hl, lang: o.lang });
}

// Language menu in the header: the current language's flag, opening a list of all eight
const FLAGS = {
  en: '<svg viewBox="0 0 60 30" width="22" height="11" aria-hidden="true"><clipPath id="fe"><path d="M0 0h60v30H0z"/></clipPath><clipPath id="ft"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#fe)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#ft)" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g></svg>',
  ru: '<svg viewBox="0 0 9 6" width="17" height="11" aria-hidden="true"><path fill="#fff" d="M0 0h9v2H0z"/><path fill="#0039A6" d="M0 2h9v2H0z"/><path fill="#D52B1E" d="M0 4h9v2H0z"/></svg>',
  de: '<svg viewBox="0 0 5 3" width="17" height="11" aria-hidden="true"><path d="M0 0h5v1H0z"/><path fill="#D00" d="M0 1h5v1H0z"/><path fill="#FFCE00" d="M0 2h5v1H0z"/></svg>',
  fr: '<svg viewBox="0 0 3 2" width="17" height="11" aria-hidden="true"><path fill="#002654" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#CE1126" d="M2 0h1v2H2z"/></svg>',
  it: '<svg viewBox="0 0 3 2" width="17" height="11" aria-hidden="true"><path fill="#009246" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#CE2B37" d="M2 0h1v2H2z"/></svg>',
  nl: '<svg viewBox="0 0 9 6" width="17" height="11" aria-hidden="true"><path fill="#AE1C28" d="M0 0h9v2H0z"/><path fill="#fff" d="M0 2h9v2H0z"/><path fill="#21468B" d="M0 4h9v2H0z"/></svg>',
  tr: '<svg viewBox="0 0 30 20" width="17" height="11" aria-hidden="true"><path fill="#E30A17" d="M0 0h30v20H0z"/><circle cx="10.5" cy="10" r="5" fill="#fff"/><circle cx="11.75" cy="10" r="4" fill="#E30A17"/><polygon fill="#fff" points="14.00,10.00 15.75,9.38 15.80,7.53 16.92,9.00 18.70,8.47 17.65,10.00 18.70,11.53 16.92,11.00 15.80,12.47 15.75,10.62"/></svg>',
  ar: '<svg viewBox="0 0 30 20" width="17" height="11" aria-hidden="true"><path fill="#00732F" d="M0 0h30v20H0z"/><text x="15" y="12.5" font-size="7" fill="#fff" text-anchor="middle" font-family="sans-serif">ع</text></svg>'
};
const LANG_NAME = { en: "English", tr: "Türkçe", ar: "العربية", ru: "Русский", de: "Deutsch", fr: "Français", it: "Italiano", nl: "Nederlands" };
function langSwitch(lang, alts) {
  return `<details class="langs"><summary aria-label="${LANG_NAME[lang]}">${FLAGS[lang]}${lang.toUpperCase()}</summary><div class="langs-menu">${LANGS.map(l => l === lang
    ? `<span class="on" aria-current="true">${FLAGS[l]}${LANG_NAME[l]}</span>`
    : `<a class="lang" href="${alts[l]}" hreflang="${l}" lang="${l}">${FLAGS[l]}${LANG_NAME[l]}</a>`).join("")}</div></details>`;
}

// The search box: from, to, date, time, passengers, optional return (on the same route back, or on its own route
// when "different return route" is ticked). Sends to the booking page.
function searchForm(lang, pre, side) {
  const t = I[lang].form;
  pre = pre || {};
  const opts = sel => `<option value="">${t.choose}</option>
<optgroup label="${t.airports}">${AIRPORTS.map(z => `<option value="${z.id}"${sel === z.id ? " selected" : ""}>${esc(z.name[lang])}</option>`).join("")}</optgroup>
<optgroup label="${t.districts}">${PLACES.filter(z => z.type === "district").map(z => `<option value="${z.id}"${sel === z.id ? " selected" : ""}>${esc(z.name[lang])}</option>`).join("")}</optgroup>
<optgroup label="${t.port}">${PLACES.filter(z => z.type === "port").map(z => `<option value="${z.id}"${sel === z.id ? " selected" : ""}>${esc(z.name[lang])}</option>`).join("")}</optgroup>`;
  return `<form class="search${side ? "" : " wide"}" action="${I[lang].paths.book}" method="get" data-search>
<h2 class="search-h">${t.title}</h2>
<div class="row2"><label>${t.from}<select name="from" required>${opts(pre.from)}</select></label>
<button type="button" class="swap" data-swap aria-label="${t.swap}" title="${t.swap}">⇅</button>
<label>${t.to}<select name="to" required>${opts(pre.to)}</select></label></div>
<div class="row3"><label>${t.date}<input type="date" name="date" required></label><label>${t.time}<select name="time" class="tsel" required>${TIMES}</select></label>
<label>${t.pax}<select name="pax">${Array.from({ length: 16 }, (_, i) => `<option${i === 1 ? " selected" : ""}>${i + 1}</option>`).join("")}</select></label></div>
<div class="checks"><label class="check"><input type="checkbox" name="ret" value="1" data-ret> ${t.ret}</label>
<label class="check" data-rdiff-box hidden><input type="checkbox" name="rdiff" value="1" data-rdiff> ${t.rdiff}</label></div>
<div class="row2 ret" hidden><label>${t.rdate}<input type="date" name="rdate"></label><label>${t.rtime}<select name="rtime" class="tsel">${TIMES}</select></label></div>
<div class="row2 rroute" hidden><label>${t.rfrom}<select name="rfrom">${opts()}</select></label><label>${t.rto}<select name="rto">${opts()}</select></label></div>
<button class="btn btn-y btn-block" type="submit">${t.submit}</button></form>`;
}

// Pickup times every 15 minutes, 24-hour clock; timewheel.js puts the wheel over these selects
const TIMES = Array.from({ length: 96 }, (_, i) => { const v = String(i >> 2).padStart(2, "0") + ":" + String(i % 4 * 15).padStart(2, "0"); return `<option${v === "12:00" ? " selected" : ""}>${v}</option>`; }).join("");

const ICONS = {
  price: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  cancel: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M9.5 13.5l5 5M14.5 13.5l-5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'
};
// Four promises under the booking box
function assure(lang) {
  return `<ul class="assure">${I[lang].assure.map(([k, h, p]) => `<li><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg><div><strong>${h}</strong><span>${p}</span></div></li>`).join("")}</ul>`;
}

// noPrice: the cars only, for the service pages, whose prices are on request
function fleet(lang, from, to, noPrice) {
  const t = I[lang];
  return `<div class="fleet">${P.cars.map(c => {
    const pr = from ? Q.base(P, from, to, c.id) : Math.min(...AIRPORTS.flatMap(a => PLACES.map(z => Q.base(P, a.id, z.id, c.id)).filter(Boolean)));
    return `<article class="car${c.popular ? " pop" : ""}"><img src="${c.img}" alt="${esc(c.name[lang])} – ${esc(c.models[lang])}" width="320" height="160" loading="lazy">
<h3>${esc(c.name[lang])}</h3><p class="models">${esc(c.models[lang])}</p>
<p class="cap"><span>👤 ${c.seats}</span><span>🧳 ${c.bags}</span></p><p class="note">${esc(c.note[lang])}</p>
${noPrice ? "" : `<p class="from">${from ? "" : t.ui.from}<strong>€${pr}</strong> <span>${t.book.perCar}</span></p>`}</article>`;
  }).join("")}</div>`;
}

function faqBlock(items) {
  return `<div class="faq">${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("")}</div>`;
}
const postPath = (lang, post) => I[lang].paths.blog + "/" + post[lang].slug;
// max: show only the newest ones (home page, other posts)
function blogCards(lang, skip, max) {
  // each card shows the post's header photo, small and lazy (the cards are below the fold)
  const th = x => BLOG_PHOTOS[x.id] ? `<img class="post-th" src="/img/blog/${x.id}-480.webp" width="480" height="320" alt="" loading="lazy" decoding="async">` : "";
  return `<div class="posts">${POSTS.filter(x => x.id !== skip && x[lang]).slice(0, max || POSTS.length).map(x => `<a class="post-c" href="${postPath(lang, x)}">${th(x)}<h3>${esc(x[lang].title)}</h3><p>${esc(fill(x[lang].lead, { brand: site.brand }))}</p><span class="more">${I[lang].blog.read} →</span></a>`).join("")}</div>`;
}
// The booking box in a blog post: it leaves the narrow text column so the search fields fit in one row on desktop
const blogWidget = lang => `</div><div class="wrap"><aside class="blog-widget"><h2>${I[lang].blog.widgetH}</h2>${searchForm(lang)}${assure(lang)}</aside></div><div class="wrap narrow prose">`;

function blogIndex(lang) {
  const t = I[lang], b = t.blog;
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><h1>${b.h1}</h1><p class="lead">${b.lead}</p></div>${searchForm(lang)}${assure(lang)}</div></section>
<section class="sec ice"><div class="wrap">${blogCards(lang)}</div></section>`;
  page({ lang, path: t.paths.blog, alts: ALL(l => I[l].paths.blog), title: b.title, desc: b.desc, body });
}

function blogPost(lang, post) {
  const t = I[lang], x = post[lang], v = { brand: site.brand };
  const p = postPath(lang, post);
  const ph = BLOG_PHOTOS[post.id], img = ph && `/img/blog/${post.id}-960.webp`;
  // more photos inside the text, each right under its h2 (build/blog-photos.js), loaded only when scrolled to
  let n = -1;
  const inline = (ph ? ph.body : []).map((b, i) => ({ ...b, f: `/img/blog/${post.id}-${i + 1}` }));
  const withPhotos = String(x.body).replace(/<\/h2>/g, m => { n++; return m + inline.filter(b => b.at === n).map(b => `<figure class="post-in"><img src="${b.f}-960.webp" srcset="${b.f}-480.webp 480w, ${b.f}-960.webp 960w" sizes="(max-width: 820px) calc(100vw - 40px), 780px" width="960" height="640" alt="${esc(b.alt[lang] || b.alt.en)}" loading="lazy" decoding="async">${b.own ? "" : `<figcaption><a href="https://www.pexels.com/photo/${b.px}/" rel="noopener nofollow" target="_blank">Pexels</a></figcaption>`}</figure>`).join(""); });
  // a widget at the very end leaves an empty text column behind
  const article = `<article class="sec"><div class="wrap narrow prose">${fill(withPhotos, v).replace(/\{widget\}/g, blogWidget(lang))}</div></article>`.replace(/<div class="wrap narrow prose"><\/div>/g, "");
  // the header photo (build/blog-photos.js): beside the title on desktop, under it on mobile. It is near the top of
  // the page, so it loads right away (no lazy loading) at the size the screen needs.
  const fig = ph ? `<figure class="post-ph"><img src="${img}" srcset="/img/blog/${post.id}-480.webp 480w, ${img} 960w" sizes="(max-width: 900px) min(calc(100vw - 40px), 640px), (max-width: 1100px) 380px, 460px" width="960" height="640" alt="${esc(ph.alt[lang] || ph.alt.en)}" fetchpriority="high" decoding="async"><figcaption><a href="https://www.pexels.com/photo/${ph.px}/" rel="noopener nofollow" target="_blank">Pexels</a></figcaption></figure>` : "";
  const body = `<section class="hero hero-s"><div class="wrap${ph ? " post-hd" : ""}"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › <a href="${t.paths.blog}">${t.nav.blog}</a></nav>
<h1>${esc(x.title)}</h1><p class="lead">${esc(fill(x.lead, v))}</p><p class="small" style="color:var(--ice-ink)">${t.blog.updated}: ${postUpdated(post)}</p></div>${fig}</div></section>
${article}
<section class="sec ice"><div class="wrap"><h2>${t.blog.more}</h2>${blogCards(lang, post.id, 4)}</div></section>`;
  const ld = { "@context": "https://schema.org", "@type": "BlogPosting", headline: x.title, description: x.desc, datePublished: post.date, dateModified: postUpdated(post), inLanguage: lang, mainEntityOfPage: URL_ + p, author: { "@type": "Organization", name: site.brand }, publisher: { "@id": URL_ + "/#service" }, image: URL_ + (img || "/img/og.png") };
  page({ lang, path: p, alts: ALL(l => post[l] ? postPath(l, post) : I[l].paths.blog), hl: LANGS.filter(l => post[l]), title: x.title, desc: x.desc, og: img, body, ld: [ld, crumbs([[site.brand, t.paths.home], [t.nav.blog, t.paths.blog], [x.title, p]])] });
}

const faqLd = items => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) });
const crumbs = list => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: URL_ + p })) });

function meetCards(lang, only) {
  return `<div class="meet">${AIRPORTS.filter(a => !only || a.id === only).map(a => `<div class="meet-c"><h3>${esc(a.name[lang])}</h3><p>${esc(site.meet[a.id][lang])}</p></div>`).join("")}</div>`;
}

// Route list: airport → every other place, IST ↔ SAW once, and Galataport → the central districts it
// has a page for (Galataport ↔ the airports are the airports' "to Galataport" pages)
const ROUTES = [];
AIRPORTS.forEach(a => PLACES.forEach(z => ROUTES.push([a.id, z.id])));
ROUTES.push(["IST", "SAW"]);
const PORT_TO = ["taksim", "sultanahmet"];
PORT_TO.forEach(z => ROUTES.push(["galataport", z]));
const isPort = id => id === "galataport";
const routePath = (lang, a, z) => isPort(a) ? PORT[lang].route(Q.zone(P, z).slug) : z === "SAW" ? I[lang].paths.airportPair : I[lang].paths.route(a, Q.zone(P, z).slug);
const hubPath = (lang, a) => isPort(a) ? PORT[lang].path : I[lang].paths[a];
// Everything the Galataport page lists, as [route, destination]: the airports first, then the districts
const portList = () => AIRPORTS.map(a => [[a.id, "galataport"], a.id]).concat(PORT_TO.map(z => [["galataport", z], z]));

// One-way prices of every car on the most asked-for routes (home page, fleet page)
function popularTable(lang) {
  const t = I[lang], popular = ROUTES.filter(([a, z]) => ["sultanahmet", "taksim", "besiktas", "kadikoy", "sisli", "SAW"].includes(z));
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t.ui.route}</th>${P.cars.map(c => `<th>${esc(c.name[lang])}</th>`).join("")}</tr></thead><tbody>
${popular.map(([a, z]) => `<tr><td><a href="${routePath(lang, a, z)}">${esc(Q.zone(P, a).short[lang])} → ${esc(Q.zone(P, z).short[lang])}</a></td>${P.cars.map(c => `<td>€${Q.base(P, a, z, c.id)}</td>`).join("")}</tr>`).join("")}
</tbody></table></div>`;
}

function home(lang) {
  const t = I[lang], h = t.home;
  // a short FAQ here, every question on the FAQ page (build/faq.js)
  const faq = t.faq.slice(0, 5).map(([q, a]) => [fill(q, { brand: site.brand }), fill(a, { brand: site.brand })]);
  const body = `<section class="hero hero-home"><div class="wrap hero-in"><div class="hero-t">
<h1>${h.h1}</h1><p class="lead">${fill(h.lead, { min: minPrice, brand: site.brand })}</p></div>

${searchForm(lang)}${assure(lang)}</div></section>
<section class="sec ice" id="fleet"><div class="wrap"><h2>${h.fleetH}</h2><p class="sub">${h.fleetLead}</p>${fleet(lang)}<p><a class="more" href="${FL[lang].path}">${esc(FL[lang].more)} →</a></p></div></section>
<section class="sec"><div class="wrap"><h2>${h.routesH}</h2><p class="sub">${h.routesLead}</p>
${popularTable(lang)}<p><a class="more" href="${t.paths.prices}">${t.nav.prices} →</a></p></div></section>
<section class="sec dark"><div class="wrap"><h2>${h.vsH}</h2><div class="tbl-wrap"><table class="tbl vs"><thead><tr>${h.vsCols.map(c => `<th>${esc(fill(c, { brand: site.brand }))}</th>`).join("")}</tr></thead>
<tbody>${h.vs.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td class="ok">${r[2]}</td></tr>`).join("")}</tbody></table></div></div></section>
<section class="sec" id="how"><div class="wrap"><h2>${h.howH}</h2><ol class="how">${h.how.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join("")}</ol><p><a class="more" href="${HW[lang].path}">${esc(HW[lang].more)} →</a></p></div></section>
<section class="sec ice"><div class="wrap"><h2>${h.meetH}</h2>${meetCards(lang)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${t.blog.latest}</h2>${blogCards(lang, null, 4)}<p><a class="more" href="${t.paths.blog}">${t.blog.more} →</a></p></div></section>
<section class="sec" id="faq"><div class="wrap narrow"><h2>${h.faqH}</h2>${faqBlock(faq)}<p><a class="more" href="${FQ[lang].path}">${esc(FQ[lang].more)} →</a></p></div></section>
<section class="cta"><div class="wrap"><h2>${h.ctaH}</h2><p>${h.ctaP}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  page({ lang, path: t.paths.home, alts: ALL(l => I[l].paths.home), title: fill(h.title, { min: minPrice, brand: site.brand }), desc: fill(h.desc, { min: minPrice, brand: site.brand }), body, ld: [faqLd(faq)] });
}

function route(lang, a, z) {
  const t = I[lang], r = t.route;
  const A = Q.zone(P, a), Z = Q.zone(P, z), d = dist(a, z);
  const v = {
    from: A.short[lang], to: Z.short[lang], fromLong: A.name[lang], toLong: Z.name[lang], brand: site.brand,
    price: Q.base(P, a, z, "sedan"), van: Q.base(P, a, z, "minivan"), vclass: Q.base(P, a, z, "vclass"), bus: Q.base(P, a, z, "minibus"),
    km: d ? d[0] : "", min: d ? d[1] : ""
  };
  const port = isPort(a) && PORT[lang];
  const faq = (port ? r.faq.slice(0, 2).concat([port.late]) : r.faq).filter((x, i) => d || i !== r.faqNoDist).map(([q, ans]) => [fill(q, v), fill(ans, v)]);
  const p = routePath(lang, a, z);
  // other routes from the same place: [href, destination, price]
  const others = port ? portList().filter(([, y]) => y !== z).map(([[x, y], to]) => [routePath(lang, x, y), to, Q.base(P, x, y, "sedan")])
    : ROUTES.filter(([x, y]) => x === a && y !== z).slice(0, 14).map(([x, y]) => [routePath(lang, x, y), y, Q.base(P, x, y, "sedan")]);
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t">
<nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › <a href="${hubPath(lang, a)}">${esc(A.short[lang])}</a></nav>
<h1>${esc(fill(r.h1, v))}</h1><p class="lead answer">${fill(d ? r.answer : r.answerNoDist, v)}</p>
${d ? `<ul class="facts"><li><strong>${d[0]} km</strong></li><li><strong>~${d[1]} ${t.ui.min}</strong></li><li><strong>€${v.price}</strong> ${t.book.perCar}</li></ul>` : ""}</div>
${searchForm(lang, { from: a, to: z })}${assure(lang)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(fill(r.pricesH, v))}</h2>${fleet(lang, a, z)}
<p class="sub small">${t.home.routesLead}</p></div></section>
${about(lang, z)}
<section class="sec ice"><div class="wrap"><h2>${port ? port.meetH : r.meetH}</h2>${port ? portMeet(lang) : meetCards(lang, a === "SAW" ? "SAW" : "IST")}</div></section>
<section class="sec"><div class="wrap narrow"><h2>${t.home.faqH}</h2>${faqBlock(faq)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(fill(r.otherH, v))}</h2><div class="chips">${others.map(([href, y, price]) => `<a href="${href}">${esc(Q.zone(P, y).short[lang])} <b>€${price}</b></a>`).join("")}</div>
<p><a class="more" href="${hubPath(lang, a)}">${esc(fill(r.back, v))} →</a></p></div></section>`;
  const offer = {
    "@context": "https://schema.org", "@type": "Service", serviceType: port ? PORT.en.service : "Airport taxi", name: fill(r.h1, v), provider: { "@id": URL_ + "/#service" },
    areaServed: "Istanbul", offers: P.cars.map(c => ({ "@type": "Offer", name: c.name[lang], price: Q.base(P, a, z, c.id), priceCurrency: P.currency, eligibleQuantity: { "@type": "QuantitativeValue", maxValue: c.seats, unitText: "passengers" } }))
  };
  page({
    lang, path: p, alts: ALL(l => routePath(l, a, z)), title: fill(r.title, v), desc: fill(port ? port.desc : d ? r.desc : r.desc.replace(/,? ?\{km\}[^.]*\./, "."), v), body,
    ld: [offer, faqLd(faq), crumbs([[site.brand, t.paths.home], [A.short[lang], hubPath(lang, a)], [fill(r.h1, v), p]])]
  });
}

// "About Taksim" on a route page: what the place is like, sights, the driver's tip, the areas at this price and
// how far each airport is (build/districts.js)
function about(lang, z) {
  const Z = Q.zone(P, z), D = DI.Z[z] && DI.Z[z][lang], T = DI.T[lang];
  if (!D) return Z.area ? `<section class="sec"><div class="wrap narrow"><h2>${I[lang].route.areaH}</h2><p>${esc(Z.area[lang])}</p></div></section>` : "";
  const far = AIRPORTS.map(a => [a, dist(a.id, z)]).filter(([, d]) => d).sort((x, y) => x[1][0] - y[1][0]);
  const row = (k, v) => `<li><strong>${esc(k)}:</strong> ${v}</li>`;
  return `<section class="sec"><div class="wrap narrow prose"><h2>${esc(fill(T.aboutH, { to: Z.short[lang] }))}</h2><p>${esc(D.about)}</p><ul>
${row(T.sights, esc(D.sights.join(", ")))}
${Z.area ? row(T.areas, esc(Z.area[lang])) : ""}
${far.length > 1 ? row(T.closer, far.map(([a, d]) => `${esc(a.short[lang])} (${fill(T.km, { km: d[0], min: d[1] })})`).join(" · ")) : ""}
${row(T.tip, esc(D.tip))}
${PL.L.some(x => x.zone === z) ? row(PL.T[lang].more, PL.L.filter(x => x.zone === z).map(x => `<a href="${PL.T[lang].path(x.id)}">${esc(x.name[lang])}</a>`).join(", ")) : ""}</ul></div></section>`;
}

// Neighbourhood page: a well-known place inside a price zone, with both airports' prices (build/places.js)
function place(lang, pl) {
  const t = I[lang], T = PL.T[lang], D = pl[lang], z = pl.zone, Z = Q.zone(P, z);
  const di = a => dist(a, z) || ["", ""];
  const v = {
    place: pl.name[lang], zone: Z.short[lang], brand: site.brand, ist: Q.base(P, "IST", z, "sedan"), saw: Q.base(P, "SAW", z, "sedan"),
    van: Q.base(P, "IST", z, "minivan"), vclass: Q.base(P, "IST", z, "vclass"), istKm: di("IST")[0], istMin: di("IST")[1], sawKm: di("SAW")[0], sawMin: di("SAW")[1]
  };
  v.min = Math.min(v.ist, v.saw);
  const F = x => fill(x, v), p = T.path(pl.id);
  const faq = T.faq.map(([q, a]) => [F(q), F(a)]);
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › <a href="${t.paths.prices}">${t.nav.prices}</a></nav>
<h1>${esc(F(T.h1))}</h1><p class="lead answer">${F(T.lead)}</p></div>${searchForm(lang, { from: "IST", to: z })}${assure(lang)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(F(T.pricesH))}</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T.from}</th>${P.cars.map(c => `<th>${esc(c.name[lang])}</th>`).join("")}<th>km</th></tr></thead><tbody>
${AIRPORTS.map(a => `<tr><td><a href="${routePath(lang, a.id, z)}">${esc(a.name[lang])}</a></td>${P.cars.map(c => `<td>€${Q.base(P, a.id, z, c.id)}</td>`).join("")}<td>${di(a.id)[0]}</td></tr>`).join("")}
</tbody></table></div><p class="sub small">${t.home.routesLead}</p></div></section>
<section class="sec"><div class="wrap narrow prose"><h2>${esc(F(T.aboutH))}</h2><p>${esc(D.about)}</p><ul>
<li><strong>${esc(T.sights)}:</strong> ${esc(D.sights.join(", "))}</li><li><strong>${esc(T.zone)}:</strong> <a href="${routePath(lang, "IST", z)}">${esc(Z.name[lang])}</a></li><li><strong>${esc(T.tip)}:</strong> ${esc(D.tip)}</li></ul></div></section>
<section class="sec ice"><div class="wrap"><h2>${t.route.meetH}</h2>${meetCards(lang)}</div></section>
<section class="sec"><div class="wrap narrow"><h2>${t.home.faqH}</h2>${faqBlock(faq)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(T.more)}</h2><div class="chips">${PL.L.filter(x => x.id !== pl.id).map(x => `<a href="${T.path(x.id)}">${esc(x.name[lang])} <b>€${Math.min(Q.base(P, "IST", x.zone, "sedan"), Q.base(P, "SAW", x.zone, "sedan"))}</b></a>`).join("")}</div></div></section>`;
  const offer = {
    "@context": "https://schema.org", "@type": "Service", serviceType: "Airport taxi", name: F(T.h1), provider: { "@id": URL_ + "/#service" },
    areaServed: { "@type": "Place", name: pl.name.en + ", Istanbul" },
    offers: AIRPORTS.flatMap(a => P.cars.map(c => ({ "@type": "Offer", name: `${a.short[lang]} → ${pl.name[lang]} · ${c.name[lang]}`, price: Q.base(P, a.id, z, c.id), priceCurrency: P.currency })))
  };
  page({ lang, path: p, alts: ALL(l => PL.T[l].path(pl.id)), title: F(T.title), desc: F(T.desc), body, ld: [offer, faqLd(faq), crumbs([[site.brand, t.paths.home], [t.nav.prices, t.paths.prices], [F(T.h1), p]])] });
}

// The VIP cars with driver (build/chauffeur-cars.js): real photos of each car (outside large, inside below), what it
// offers and a WhatsApp button that asks for that car. Shown on every service page.
const CC = require("./chauffeur-cars");
function vipCars(lang) {
  const T = CC.T[lang];
  const img = (n, alt, i, half) => `<img src="/img/vip/${n}-640.webp" srcset="/img/vip/${n}-640.webp 640w, /img/vip/${n}-1200.webp 1200w" sizes="${half ? "(max-width: 860px) 46vw, 280px" : "(max-width: 860px) 92vw, 560px"}" alt="${esc(alt)}" width="640" height="480" loading="lazy" decoding="async">`;
  return `<section class="sec" id="vip"><div class="wrap"><h2>${esc(T.h)}</h2><p class="sub">${esc(T.lead)}</p><div class="vip-list">${CC.cars.map(c => {
    const x = T.cars[c.id], wa = waLink(fill(T.waText, { car: x.name }));
    return `<article class="vip-car" id="vip-${c.id}"><div class="vip-ph" style="--n:${c.photos.length - 1}">${c.photos.map((n, i) => img(n, x.alt[i], i, i && c.photos.length > 2)).join("")}</div>
<div class="vip-t"><h3>${esc(x.name)}</h3><p class="models">${esc(x.tag)}</p><p class="cap"><span>👤 ${c.seats} ${esc(T.pax)}</span><span>🧳 ${c.bags} ${esc(T.bags)}</span></p>
<p>${esc(x.desc)}</p><ul class="vip-f">${x.feats.map(f => `<li>${esc(f)}</li>`).join("")}</ul><a class="btn btn-y" href="${wa}" rel="noopener">${esc(T.ask)}</a></div></article>`;
  }).join("")}</div></div></section>`;
}

// Service page (build/services.js): chauffeur by the hour, city tour, wedding and event cars. Priced on request on WhatsApp.
function service(lang, sv) {
  const t = I[lang], T = SV.T[lang], x = sv[lang];
  const wa = waLink(fill(T.waText, { service: x.nav }));
  const cta = `<p class="cta-row"><a class="btn btn-y" href="${wa}" rel="noopener">${esc(T.ask)}</a> <span class="small">${esc(T.call)} <a href="tel:${site.phone.replace(/\s/g, "")}"><bdi dir="ltr">${esc(site.phone)}</bdi></a></span></p>`;
  const corp = sv.id === "wedding" ? ` <a href="${CO.path(lang, "corporate")}">${esc(CO.T[lang].pages.corporate.nav)}</a>` : "";
  const tour = sv.id === "tour" ? tourParts(lang) : null;
  const faq = (tour ? tour.faq : []).concat(x.faq.map(([q, a], i) => [q, a + (i === x.faq.length - 1 ? corp : "")]));
  const body = `<section class="hero hero-s"><div class="wrap"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › ${esc(T.head)}</nav>
<h1>${esc(x.h1)}</h1><p class="lead answer">${esc(x.lead)}</p>${cta}</div></div></section>
${tour ? tour.free : ""}<section class="sec ice"><div class="wrap narrow prose"><h2>${esc(T.whatH)}</h2><ul>${x.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul></div></section>
${vipCars(lang)}
${tour ? tour.rest : ""}<section class="sec ice" id="how"><div class="wrap"><h2>${esc(T.howH)}</h2><ol class="how">${x.how.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join("")}</ol>${cta}</div></section>
<section class="sec"><div class="wrap"><h2>${esc(T.cars)}</h2>${fleet(lang, null, null, true)}</div></section>
<section class="sec ice"><div class="wrap narrow"><h2>${t.home.faqH}</h2>${faqBlock(faq)}</div></section>
<section class="sec"><div class="wrap"><h2>${esc(T.head)}</h2><div class="chips">${SV.S.filter(y => y.id !== sv.id).map(y => `<a href="${y[lang].path}">${esc(y[lang].nav)}</a>`).join("")}<a href="${t.paths.IST}">${esc(Q.zone(P, "IST").short[lang])}</a><a href="${t.paths.SAW}">${esc(Q.zone(P, "SAW").short[lang])}</a></div></div></section>`;
  const ld = { "@context": "https://schema.org", "@type": "Service", serviceType: sv.en.nav, name: x.h1, description: x.desc, provider: { "@id": URL_ + "/#service" }, areaServed: { "@type": "City", name: "Istanbul" } };
  page({ lang, path: x.path, alts: ALL(l => sv[l].path), title: x.title, desc: x.desc, body, ld: [ld, faqLd(faq), crumbs([[site.brand, t.paths.home], [x.h1, x.path]])] });
}

// The city tour page's extra sections (build/tour.js): the route is the guest's own, sample days, a planner that
// sends the picked places to WhatsApp (site.js, [data-tour]), what the price covers, and FAQ entries put first.
function tourParts(lang) {
  const X = TOUR[lang], wa = waLink;
  const free = `<section class="sec"><div class="wrap narrow prose"><h2>${esc(X.freeH)}</h2>${X.free.map(p => `<p>${esc(p)}</p>`).join("")}<p><a class="more" href="#plan">${esc(X.planH)} →</a></p></div></section>\n`;
  const plans = `<section class="sec"><div class="wrap"><h2>${esc(X.plansH)}</h2><p class="sub">${esc(X.plansLead)}</p><div class="tp-plans">${X.plans.map(([n, d, p]) => `<article class="tp-plan"><p class="tp-dur">${esc(d)}</p><h3>${esc(n)}</h3><p>${esc(p)}</p><a class="more" href="${wa(`${X.wa.intro}\n${X.wa.stops}: ${n}\n${X.wa.dur}: ${d}`)}" rel="noopener">${esc(SV.T[lang].ask)} →</a></article>`).join("")}</div></div></section>`;
  const opt = v => `<option>${esc(v)}</option>`;
  const planner = `<section class="sec ice" id="plan"><div class="wrap"><h2>${esc(X.planH)}</h2><p class="sub">${esc(X.planLead)}</p>
<form class="form tp-form" data-tour data-wa="${site.whatsapp}" data-text="${esc(JSON.stringify(X.wa))}">
${X.groups.map(([g, list]) => `<fieldset class="tp-g"><legend>${esc(g)}</legend><span class="tp-chips">${list.map(v => `<label class="tp-chip"><input type="checkbox" name="stop" value="${esc(v)}"> <span>${esc(v)}</span></label>`).join("")}</span></fieldset>`).join("\n")}
<label class="full">${esc(X.otherL)}<input name="other" type="text" placeholder="${esc(X.otherPh)}"></label>
<label>${esc(X.durL)}<select name="dur"><option value="">–</option>${X.durs.map(opt).join("")}</select></label>
<label>${esc(X.carL)}<select name="car"><option value="">–</option>${P.cars.map(c => opt(`${c.name[lang]} (${c.seats})`)).join("")}</select></label>
<label>${esc(X.dateL)}<input name="date" type="date"></label>
<label>${esc(X.paxL)}<input name="pax" type="number" min="1" max="99"></label>
<label class="full">${esc(X.pickL)}<input name="pick" type="text" placeholder="${esc(X.pickPh)}"></label>
<div class="full"><button class="btn btn-y" type="submit">${esc(X.send)}</button><p class="help">${esc(X.note)}</p></div></form></div></section>`;
  const incl = `<section class="sec"><div class="wrap tp-incl"><div class="prose"><h2>${esc(X.inclH)}</h2><ul class="tp-yes">${X.incl.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div><div class="prose"><h2>${esc(X.exclH)}</h2><ul class="tp-no">${X.excl.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div></div></section>\n`;
  return { free, rest: plans + "\n" + planner + "\n" + incl, faq: X.faq };
}

// The hub pages' text below the price table (build/hubs.js): intro, the ways into the city compared, what the
// price includes, busy hours and an FAQ. Returns the HTML and the FAQ for the structured data.
function hubExtra(lang, hub) {
  const T = HB.T[lang], H = HB[hub], x = H[lang], peak = peakOf(hub);
  const name = hub === "galataport" ? Q.zone(P, hub).name[lang] : Q.zone(P, hub).short[lang];
  const v = { from: name, wait: P.rules.freeWaitMin, seat: P.rules.childSeat, ret: P.rules.returnDiscountPct, meet: hub === "galataport" ? PORT[lang].meet : site.meet[hub][lang] };
  if (peak) Object.assign(v, { pct: peak.pct, peakFrom: peak.from, peakTo: peak.to });
  P.zones.forEach(z => {
    const d = dist(hub, z.id), pr = Q.base(P, hub, z.id, "sedan") || Q.base(P, z.id, hub, "sedan");
    if (d) { v["km_" + z.id] = d[0]; v["min_" + z.id] = d[1]; }
    if (pr) v["p_" + z.id] = pr;
  });
  const F = s => fill(s, v), dest = H.dest, min = v["min_" + dest];
  const rows = [[T.transfer, fill(T.min, { n: min }), fill(T.fixed, { p: v["p_" + dest] }), T.yes], [T.taxi, fill(hub === "galataport" ? T.min : T.queue, { n: min }), T.meter, T.yes]]
    .concat(H.ways.map(([n, time, price]) => [T[n] || fill(n, T), fill(T.min, { n: time }), T[price], T.no]));
  const faq = x.faq.map(([q, a]) => [F(q), esc(F(a))]).concat(T.faqShared.map(([q, a]) => [q, esc(a)]));
  const guide = POSTS.find(p => p.id === (hub === "IST" ? "ist-arrival" : hub === "SAW" ? "saw-arrival" : "galataport"));
  const incl = (hub === "galataport" ? [T.incl[0], T.inclPort].concat(T.incl.slice(2)) : T.incl).map(F);
  const html = `<section class="sec"><div class="wrap narrow prose"><h2>${esc(F(T.aboutH))}</h2>${x.about.map(p => `<p>${esc(F(p))}</p>`).join("")}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(fill(T.waysH, { from: name, dest: Q.zone(P, dest).short[lang] }))}</h2><div class="tbl-wrap"><table class="tbl"><thead><tr>${T.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>
${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<td><strong>${esc(c)}</strong></td>`).join("")}</tr>`).join("")}</tbody></table></div></div></section>
<section class="sec"><div class="wrap narrow prose"><h2>${esc(T.inclH)}</h2><ul>${incl.map(i => `<li>${esc(i)}</li>`).join("")}</ul>${peak ? `<p>${esc(F(T.peak))}</p>` : ""}
<p><a class="more" href="${postPath(lang, guide)}">${esc(T.guide)} →</a><br><a class="more" href="${HW[lang].path}">${esc(T.how)} →</a></p></div></section>
<section class="sec ice"><div class="wrap narrow"><h2>${I[lang].home.faqH}</h2>${faqBlock(faq)}</div></section>`;
  return { html, faq };
}

function hub(lang, a) {
  const t = I[lang], hb = t.hub, A = Q.zone(P, a);
  const list = ROUTES.filter(([x]) => x === a).concat(a === "SAW" ? [["SAW", "IST"]] : []);
  const v = { from: A.short[lang], fromLong: A.name[lang], brand: site.brand, price: Math.min(...list.map(([x, y]) => Q.base(P, x, y, "sedan"))) }, ex = hubExtra(lang, a);
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><h1>${esc(fill(hb.h1, v))}</h1><p class="lead">${esc(fill(hb.lead, v))}</p></div>${searchForm(lang, { from: a })}${assure(lang)}</div></section>
<section class="sec"><div class="wrap"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t.prices.to}</th>${P.cars.map(c => `<th>${esc(c.name[lang])}</th>`).join("")}<th>km</th><th>${HB.T[lang].minH}</th></tr></thead><tbody>
${list.map(([x, y]) => { const d = dist(x, y), href = y === "IST" || y === "SAW" ? t.paths.airportPair : routePath(lang, x, y); return `<tr><td><a href="${href}">${esc(Q.zone(P, y).name[lang])}</a></td>${P.cars.map(c => `<td>€${Q.base(P, x, y, c.id)}</td>`).join("")}<td>${d ? d[0] : ""}</td><td>${d ? d[1] : ""}</td></tr>`; }).join("")}
</tbody></table></div><p class="sub small">${t.home.routesLead}</p></div></section>
<section class="sec ice"><div class="wrap"><h2>${t.route.meetH}</h2>${meetCards(lang, a)}</div></section>
${ex.html}`;
  page({ lang, path: t.paths[a], alts: ALL(l => I[l].paths[a]), title: fill(hb.title, v), desc: fill(hb.desc, v), body, ld: [faqLd(ex.faq), crumbs([[site.brand, t.paths.home], [A.short[lang], t.paths[a]]])] });
}

const portMeet = lang => `<div class="meet"><div class="meet-c"><h3>${esc(Q.zone(P, "galataport").name[lang])}</h3><p>${esc(PORT[lang].meet)}</p></div></div>`;

// Galataport's price page: the airports and the districts it has route pages for
function portHub(lang) {
  const t = I[lang], X = PORT[lang], A = Q.zone(P, "galataport"), list = portList();
  const v = { from: A.short[lang], fromLong: A.name[lang], brand: site.brand, price: Math.min(...list.map(([[x, y]]) => Q.base(P, x, y, "sedan"))) }, ex = hubExtra(lang, "galataport");
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a></nav><h1>${esc(X.hub.h1)}</h1><p class="lead">${esc(fill(X.hub.lead, v))}</p></div>${searchForm(lang, { from: "galataport" })}${assure(lang)}</div></section>
<section class="sec"><div class="wrap"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t.prices.to}</th>${P.cars.map(c => `<th>${esc(c.name[lang])}</th>`).join("")}<th>km</th><th>${HB.T[lang].minH}</th></tr></thead><tbody>
${list.map(([[x, y], to]) => { const d = dist(x, y); return `<tr><td><a href="${routePath(lang, x, y)}">${esc(Q.zone(P, to).name[lang])}</a></td>${P.cars.map(c => `<td>€${Q.base(P, x, y, c.id)}</td>`).join("")}<td>${d ? d[0] : ""}</td><td>${d ? d[1] : ""}</td></tr>`; }).join("")}
</tbody></table></div><p class="sub small">${t.home.routesLead}</p></div></section>
<section class="sec ice"><div class="wrap"><h2>${X.meetH}</h2>${portMeet(lang)}</div></section>
${ex.html}`;
  page({ lang, path: X.path, alts: ALL(l => PORT[l].path), title: fill(X.hub.title, v), desc: fill(X.hub.desc, v), body, ld: [faqLd(ex.faq), crumbs([[site.brand, t.paths.home], [A.short[lang], X.path]])] });
}

// The longer part of a company page (build/company-info): who it is for, the steps and its questions
function companyInfo(lang, kind) {
  const y = CI[lang][kind], F = s => fill(s, { brand: site.brand, min: minPrice, wait: P.rules.freeWaitMin, phone: site.phone });
  const faq = y.faq.map(([q, a]) => [F(q), F(a)]);
  const html = `<section class="sec ice"><div class="wrap narrow prose"><h2>${esc(F(y.h))}</h2>${y.intro.map(p => `<p>${esc(F(p))}</p>`).join("")}
<h2>${esc(y.stepsH)}</h2><ol>${y.steps.map(s => `<li>${esc(F(s))}</li>`).join("")}</ol></div></section>
<section class="sec"><div class="wrap narrow"><h2>${esc(y.faqH)}</h2>${faqBlock(faq.map(([q, a]) => [q, esc(a)]))}</div></section>`;
  return { html, faq };
}

// Company pages: what we offer the group, and its application form (sent to api/apply.js, panel: Başvurular)
function companyPage(lang, kind) {
  const C = CO.T[lang], x = C.pages[kind], info = companyInfo(lang, kind);
  const field = ([name, type, req, opts]) => {
    const label = C.labels[name] + (req ? " *" : ""), full = type === "textarea" || type === "checks";
    const input = type === "textarea" ? `<textarea name="${name}" rows="4"></textarea>`
      : type === "select" ? `<select name="${name}"${req ? " required" : ""}><option value="">–</option>${opts.map(v => `<option value="${v}">${esc(C.opts[v])}</option>`).join("")}</select>`
      : type === "checks" ? `<span class="checks">${opts.map(v => `<label class="check"><input type="checkbox" name="${name}" value="${v}"> <span>${esc(C.opts[v])}</span></label>`).join("")}</span>`
      : `<input name="${name}" type="${type}"${type === "number" ? ' min="0" max="9999"' : ""}${req ? " required" : ""}>`;
    return type === "checks" ? `<fieldset class="full"><legend>${esc(label)}</legend>${input}</fieldset>` : `<label${full ? ' class="full"' : ""}>${esc(label)}${input}</label>`;
  };
  const body = `<section class="hero hero-s"><div class="wrap"><div class="hero-t"><nav class="crumbs"><a href="${I[lang].paths.home}">${esc(site.brand)}</a> › ${esc(C.head)}</nav>
<h1>${esc(x.h1)}</h1><p class="lead">${esc(x.lead)}</p></div></div></section>
<section class="sec"><div class="wrap co-in"><ul class="co-pts">${x.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
<form class="form co-form" data-apply="${kind}" data-ok="${esc(C.ok)}" data-err="${esc(C.err)}" data-req="${esc(C.req)}" novalidate>
${CO.FORMS[kind].map(field).join("\n")}
<input class="hp" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="full" data-msg></div><div class="full"><button class="btn btn-y" type="submit">${esc(C.send)}</button></div></form></div></section>
${info.html}
<section class="sec ice"><div class="wrap"><h2>${esc(C.head)}</h2><div class="chips">${CO.ORDER.filter(k => k !== kind).map(k => `<a href="${CO.path(lang, k)}">${esc(C.pages[k].nav)}</a>`).join("")}</div></div></section>`;
  page({ lang, path: CO.path(lang, kind), alts: ALL(l => CO.path(l, kind)), title: fill(x.title, { brand: site.brand }), desc: x.desc, body,
    ld: [faqLd(info.faq), crumbs([[site.brand, I[lang].paths.home], [x.h1, CO.path(lang, kind)]])] });
}

// About us: why the company was started, what it stands for, and the facts a guest can check
function aboutPage(lang) {
  const t = I[lang], x = AB[lang], F = s => fill(s, { brand: site.brand, company: site.company, tursab: site.tursab }), f = x.facts;
  const facts = [[f.company, `<bdi>${esc(site.company)}</bdi>`], [f.licence, esc(site.tursab)], [f.founded, esc(f.foundedOn)], [f.area, esc(f.areaText)], [f.hours, esc(f.hoursText)]];
  const body = `<section class="hero hero-s"><div class="wrap"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › ${esc(CO.T[lang].head)}</nav>
<h1>${esc(F(x.h1))}</h1><p class="lead answer">${esc(F(x.lead))}</p></div></div></section>
<section class="sec"><div class="wrap narrow prose"><h2>${esc(x.storyH)}</h2>${x.story.map(p => `<p>${fill(esc(p), { brand: esc(site.brand), company: `<bdi>${esc(site.company)}</bdi>`, tursab: esc(site.tursab) })}</p>`).join("")}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(x.valuesH)}</h2><ul class="vals">${x.values.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ul></div></section>
<section class="sec"><div class="wrap narrow"><h2>${esc(x.factsH)}</h2><dl class="kv">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl></div></section>
<section class="cta"><div class="wrap"><h2>${esc(x.ctaH)}</h2><p>${esc(x.ctaP)}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  const ld = { "@context": "https://schema.org", "@type": "AboutPage", name: F(x.title), description: x.desc, url: URL_ + x.path, inLanguage: lang, about: { "@id": URL_ + "/#company" } };
  page({ lang, path: x.path, alts: ALL(l => AB[l].path), title: F(x.title), desc: F(x.desc), body, ld: [ld, crumbs([[site.brand, t.paths.home], [F(x.h1), x.path]])] });
}

// Width and height of a JPEG, read from its frame header, so the screenshots get their real size in the HTML
function jpegSize(file) {
  const b = fs.readFileSync(file);
  for (let i = 2; i < b.length;) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + len;
  }
}

// How it works: the booking form screen by screen (screenshots of the real form), what happens after, FAQ
function howPage(lang) {
  const t = I[lang], x = HW[lang];
  const shot = n => { const src = `/img/how/${lang}-${n}.jpg`, [w, h] = jpegSize(path.join(OUT, src)); return `<img src="${src}" alt="${esc(x.steps[n - 1][0])}" width="${w / 2}" height="${h / 2}" loading="${n > 1 ? "lazy" : "eager"}">`; };
  const body = `<section class="hero hero-s"><div class="wrap"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › ${esc(x.nav)}</nav>
<h1>${esc(x.h1)}</h1><p class="lead answer">${esc(x.lead)}</p></div></div></section>
<section class="sec"><div class="wrap"><ol class="howto">${x.steps.map(([h, p], i) => `<li><div class="howto-t"><span class="howto-n">${esc(x.step)} ${i + 1}</span><h2>${esc(h)}</h2><p>${esc(p)}</p>${i === 0 ? `<p><a class="btn btn-y" href="${t.paths.book}">${t.nav.book}</a></p>` : ""}</div><figure class="shot">${shot(i + 1)}</figure></li>`).join("")}</ol></div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(x.afterH)}</h2><ol class="how how-4">${x.after.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol></div></section>
<section class="sec"><div class="wrap narrow"><h2>${t.home.faqH}</h2>${faqBlock(x.faq.map(([q, a]) => [q, esc(a)]))}</div></section>
<section class="cta"><div class="wrap"><h2>${esc(x.ctaH)}</h2><p>${esc(x.ctaP)}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  const ld = { "@context": "https://schema.org", "@type": "HowTo", name: x.h1, description: x.desc, inLanguage: lang, totalTime: "PT2M", estimatedCost: { "@type": "MonetaryAmount", currency: "EUR", value: 0 },
    step: x.steps.map(([h, p], i) => ({ "@type": "HowToStep", position: i + 1, name: h, text: p, image: `${URL_}/img/how/${lang}-${i + 1}.jpg`, url: `${URL_}${x.path}` })) };
  page({ lang, path: x.path, alts: ALL(l => HW[l].path), title: x.title, desc: x.desc, body, ld: [ld, faqLd(x.faq), crumbs([[site.brand, t.paths.home], [x.nav, x.path]])] });
}

// Fleet page (build/fleet.js): each car in detail with its lowest price and a button that books it, a
// comparison table, prices on popular routes, what every ride includes and an FAQ
function fleetPage(lang) {
  const t = I[lang], x = FL[lang];
  const v = { seat: P.rules.childSeat, wait: P.rules.freeWaitMin, ret: P.rules.returnDiscountPct };
  const F = s => fill(s, v);
  // the same "from" price as the home page cars
  const low = id => Math.min(...AIRPORTS.flatMap(a => PLACES.map(z => Q.base(P, a.id, z.id, id)).filter(Boolean)));
  const book = id => `${t.paths.book}?car=${id}`;
  const cars = P.cars.map((c, i) => { const d = x.cars[c.id]; return `<article class="fl-car${c.popular ? " pop" : ""}" id="${c.id}">
<figure class="fl-img"><img src="${c.img}" alt="${esc(c.name[lang])} – ${esc(c.models[lang])}" width="760" height="380" loading="${i ? "lazy" : "eager"}">${c.popular ? `<span class="fl-badge">★ ${esc(x.popular)}</span>` : ""}</figure>
<div class="fl-t"><h2>${esc(c.name[lang])}</h2><p class="models">${esc(c.models[lang])}</p>
<p class="cap"><span>👤 ${c.seats} ${esc(x.pax)}</span><span>🧳 ${c.bags} ${esc(x.bags)}</span></p>
<p class="fl-ideal"><strong>${esc(x.ideal)}:</strong> ${esc(d.ideal)}</p><p>${esc(d.desc)}</p>
<ul class="ticks">${d.feats.map(f => `<li>${esc(F(f))}</li>`).join("")}</ul>
<div class="fl-buy"><p class="from">${esc(x.from)} <strong>€${low(c.id)}</strong> <span>${esc(x.per)}</span></p><a class="btn btn-y" href="${book(c.id)}">${esc(x.book)}</a></div></div></article>`; }).join("");
  const body = `<section class="hero hero-s"><div class="wrap"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › ${esc(x.nav)}</nav>
<h1>${esc(x.h1)}</h1><p class="lead answer">${esc(x.lead)}</p>
<nav class="chips fl-jump">${P.cars.map(c => `<a href="#${c.id}">${esc(c.name[lang])} · 👤 ${c.seats}</a>`).join("")}</nav></div></div></section>
<section class="sec"><div class="wrap fl-list">${cars}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(x.cmpH)}</h2><div class="tbl-wrap"><table class="tbl"><thead><tr>${x.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>
${P.cars.map(c => `<tr><th scope="row"><a href="#${c.id}">${esc(c.name[lang])}</a></th><td>${c.seats}</td><td>${c.bags}</td><td>${esc(x.cars[c.id].ideal)}</td><td>€${low(c.id)}</td></tr>`).join("")}
</tbody></table></div></div></section>
<section class="sec"><div class="wrap"><h2>${esc(x.pricesH)}</h2><p class="sub">${esc(x.pricesLead)}</p>${popularTable(lang)}<p><a class="more" href="${t.paths.prices}">${t.nav.prices} →</a></p></div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(x.inclH)}</h2><ol class="how how-4">${x.incl.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(F(p))}</p></li>`).join("")}</ol></div></section>
<section class="sec"><div class="wrap narrow"><h2>${t.home.faqH}</h2>${faqBlock(x.faq.map(([q, a]) => [q, esc(F(a))]))}</div></section>
<section class="cta"><div class="wrap"><h2>${esc(x.ctaH)}</h2><p>${esc(x.ctaP)}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: x.h1, description: x.desc, url: URL_ + x.path, inLanguage: lang,
    itemListElement: P.cars.map((c, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Product", name: `${c.name[lang]} (${c.models[lang]})`, description: x.cars[c.id].desc, image: URL_ + c.img, url: `${URL_}${x.path}#${c.id}`,
      additionalProperty: [{ "@type": "PropertyValue", name: "seatingCapacity", value: c.seats }, { "@type": "PropertyValue", name: "suitcases", value: c.bags }],
      offers: { "@type": "AggregateOffer", priceCurrency: P.currency, lowPrice: low(c.id), highPrice: Math.max(...ROUTES.map(([a, z]) => Q.base(P, a, z, c.id)).filter(Boolean)) } } })) };
  const faq = x.faq.map(([q, a]) => [q, F(a)]);
  page({ lang, path: x.path, alts: ALL(l => FL[l].path), title: x.title, desc: x.desc, body, ld: [ld, faqLd(faq), crumbs([[site.brand, t.paths.home], [x.nav, x.path]])] });
}

// FAQ page (build/faq.js): every question by topic, a search box that filters them (site.js), a "read more" link
// per topic, a contact box and FAQPage structured data. A question whose placeholder has no value is left out.
// the values the FAQ texts (build/faq.js) are filled with
const faqVars = lang => ({ brand: site.brand, phone: site.phone, tursab: site.tursab, min: minPrice, wait: P.rules.freeWaitMin, seat: P.rules.childSeat,
  ret: P.rules.returnDiscountPct, ...(peakVars(lang) || {}), meetIST: (site.meet.IST || {})[lang], meetSAW: (site.meet.SAW || {})[lang] });

function faqPage(lang) {
  const t = I[lang], x = FQ[lang], v = faqVars(lang);
  const F = s => fill(s, v);
  const zn = id => Q.zone(P, id).name[lang];
  // the pages each topic links to, as [label, path]
  const rel = {
    booking: [[HW[lang].nav, HW[lang].path]],
    prices: [[t.nav.prices, t.paths.prices]],
    airport: AIRPORTS.map(a => [zn(a.id), t.paths[a.id]]),
    cars: [[FL[lang].nav, FL[lang].path]],
    changes: [[t.ui.terms, t.paths.terms]],
    ride: [[AB[lang].nav, AB[lang].path]],
    services: [[zn("galataport"), PORT[lang].path]].concat(SV.S.map(s => [s[lang].nav, s[lang].path]), [[CO.T[lang].pages.corporate.nav, CO.path(lang, "corporate")]])
  };
  const cats = FQ.CATS.map((id, i) => ({ id, h: x.cats[i][0], items: x.cats[i][1].map(([q, a]) => [F(q), F(a)]).filter(([q, a]) => !/\{\w+\}/.test(q + a)) }));
  const all = cats.flatMap(c => c.items);
  const body = `<section class="hero hero-s"><div class="wrap"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › ${esc(x.nav)}</nav>
<h1>${esc(x.h1)}</h1><p class="lead answer">${esc(F(x.lead))}</p>
<input class="fq-search" type="search" data-faq-q placeholder="${esc(x.search)}" aria-label="${esc(x.search)}">
<nav class="chips fq-jump">${cats.map(c => `<a href="#${c.id}">${esc(c.h)} · ${c.items.length}</a>`).join("")}</nav></div></div></section>
<section class="sec"><div class="wrap narrow" data-faq>${cats.map(c => `<div class="fq-cat" id="${c.id}"><h2>${esc(c.h)}</h2>${faqBlock(c.items.map(([q, a]) => [q, esc(a)]))}
<p class="fq-rel">${esc(x.related)}: ${rel[c.id].map(([l, p]) => `<a href="${p}">${esc(l)}</a>`).join(" · ")}</p></div>`).join("\n")}
<p class="fq-none" data-faq-none hidden>${esc(x.noHits)}</p></div></section>
<section class="sec ice"><div class="wrap narrow fq-contact"><h2>${esc(x.contactH)}</h2><p>${esc(x.contactP)}</p>
<p class="fq-btns"><a class="btn btn-y" href="${WA}" rel="noopener">WhatsApp</a><a class="btn btn-o" href="tel:${site.phone.replace(/\s/g, "")}"><bdi dir="ltr">${esc(site.phone)}</bdi></a><a class="btn btn-o" href="mailto:${site.email}">${esc(site.email)}</a></p></div></section>
<section class="cta"><div class="wrap"><h2>${esc(x.ctaH)}</h2><p>${esc(x.ctaP)}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  page({ lang, path: x.path, alts: ALL(l => FQ[l].path), title: F(x.title), desc: F(x.desc), body, ld: [faqLd(all), crumbs([[site.brand, t.paths.home], [x.nav, x.path]])] });
}

// English guide pages for the big searches (build/guides.js): a quotable answer, a price table, sections, FAQ
function guide(g, lang) {
  const t = I[lang], X = GI.text(g, lang), U = GI.ui[lang], sedan = (a, z) => Q.base(P, a, z, "sedan");
  const lowest = (car, a) => Math.min(...ROUTES.filter(([x]) => !a || x === a).map(([x, y]) => Q.base(P, x, y, car)).filter(Boolean));
  const v = {
    brand: site.brand, min: minPrice, istMin: lowest("sedan", "IST"), sawMin: lowest("sedan", "SAW"), van: lowest("minivan"), vip: lowest("vclass"), bus: lowest("minibus"),
    istSult: sedan("IST", "sultanahmet"), seat: P.rules.childSeat, wait: P.rules.freeWaitMin, ret: P.rules.returnDiscountPct, tursab: site.tursab
  };
  const pk = peakVars(lang);
  if (pk) Object.assign(v, pk, { peak: pk.pct });
  // without shared busy hours the tip about them is left out
  const F = x => fill(pk ? x : String(x).replace(/<li><strong>[^<]*<\/strong>[^<]*\{istFrom\}[^<]*<\/li>/g, ""), v);
  const name = (a, z) => `${esc(Q.zone(P, a).short[lang])} → ${esc(Q.zone(P, z).short[lang])}`;
  const popular = ROUTES.filter(([a, z]) => a !== "galataport" && ["sultanahmet", "taksim", "besiktas", "kadikoy", "sisli", "SAW"].includes(z));
  const row = (a, z, cells) => `<tr><td><a href="${routePath(lang, a, z)}">${name(a, z)}</a></td>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`;
  let head, rows;
  if (g.table === "cheap") {
    const cheap = ROUTES.filter(([a]) => a !== "galataport").sort((x, y) => sedan(...x) - sedan(...y)).slice(0, 10);
    const car = id => CAR(id).name[lang] + " (" + CAR(id).seats + ")";
    head = [t.ui.route, car("sedan"), U.perPerson, car("minivan"), U.perPerson];
    rows = cheap.map(([a, z]) => { const s = sedan(a, z), m = Q.base(P, a, z, "minivan"); return row(a, z, [`€${s}`, `€${Math.ceil(s / CAR("sedan").seats)}`, `€${m}`, `€${Math.ceil(m / CAR("minivan").seats)}`]); });
  } else if (g.table === "vip") {
    head = [t.ui.route, CAR("vclass").name[lang], U.perPerson + " (6)"];
    rows = popular.map(([a, z]) => { const p = Q.base(P, a, z, "vclass"); return row(a, z, [`€${p}`, `€${Math.ceil(p / CAR("vclass").seats)}`]); });
  } else {
    head = [t.ui.route].concat(P.cars.map(c => c.name[lang]));
    rows = popular.map(([a, z]) => row(a, z, P.cars.map(c => `€${Q.base(P, a, z, c.id)}`)));
  }
  const faq = X.faq.map(([q, a]) => [F(q), F(a)]);
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a></nav>
<h1>${esc(F(X.h1))}</h1><p class="lead answer">${F(X.lead)}</p></div>${searchForm(lang)}${assure(lang)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(F(X.tableH))}</h2><div class="tbl-wrap"><table class="tbl"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>
${rows.join("\n")}</tbody></table></div><p class="sub small">${esc(X.tableNote)} ${t.home.routesLead}</p><p><a class="more" href="${t.paths.prices}">${t.nav.prices} →</a></p></div></section>
${g.id === "black" ? "" : `<section class="sec"><div class="wrap"><h2>${t.home.fleetH}</h2><p class="sub">${t.home.fleetLead}</p>${fleet(lang)}</div></section>`}
${X.sections.map(([h, html], i) => `<section class="sec${i % 2 ? " ice" : ""}"><div class="wrap narrow prose"><h2>${esc(F(h))}</h2>${F(html)}</div></section>`).join("\n")}
<section class="sec"><div class="wrap narrow"><h2>${t.home.faqH}</h2>${faqBlock(faq)}</div></section>
<section class="sec ice"><div class="wrap"><h2>${esc(U.more)}</h2><div class="chips">${GUIDES.filter(x => x.id !== g.id).map(x => GI.text(x, lang)).map(x => `<a href="${x.path}">${esc(x.nav)}</a>`).join("")}<a href="${t.paths.IST}">${esc(Q.zone(P, "IST").short[lang])}</a><a href="${t.paths.SAW}">${esc(Q.zone(P, "SAW").short[lang])}</a></div></div></section>
<section class="cta"><div class="wrap"><h2>${t.home.ctaH}</h2><p>${t.home.ctaP}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  const offer = {
    "@context": "https://schema.org", "@type": "Service", serviceType: g.service, name: F(X.h1), description: F(X.desc), provider: { "@id": URL_ + "/#service" }, areaServed: { "@type": "City", name: "Istanbul" },
    offers: (g.table === "vip" ? [CAR("vclass")] : P.cars).map(c => ({ "@type": "AggregateOffer", name: c.name[lang], priceCurrency: P.currency, lowPrice: lowest(c.id), highPrice: Math.max(...ROUTES.map(([x, y]) => Q.base(P, x, y, c.id)).filter(Boolean)), eligibleQuantity: { "@type": "QuantitativeValue", maxValue: c.seats, unitText: "passengers" } }))
  };
  page({ lang, path: X.path, alts: ALL(l => GI.text(g, l).path), title: F(X.title), desc: F(X.desc), body, ld: [offer, faqLd(faq), crumbs([[site.brand, t.paths.home], [F(X.h1), X.path]])] });
}

// Istanbul transfer map (build/map.js; public/assets/map.js makes it interactive). English only for now.
const MAP_FROM = ["IST", "SAW", "galataport"];
// Shared by the map hub and its six category pages: routes, the route card, the SVG and the map section
function mapBase() {
  const lang = "en", t = I[lang], M = MAP, X = M.T, Z = id => Q.zone(P, id);
  const zones = P.zones.filter(z => M.POS[z.id]);
  const xy = id => [M.X(M.POS[id].at[1]), M.Y(M.POS[id].at[0])];
  const routeUrl = (a, z) => ROUTES.some(([x, y]) => x === a && y === z) ? routePath(lang, a, z) : ROUTES.some(([x, y]) => x === z && y === a) ? routePath(lang, z, a) : null;
  const bookUrl = (a, z) => `${t.paths.book}?from=${a}&to=${z}`;
  // every route the map can show: price of each car, km and minutes, its page and the booking link
  const R = {};
  MAP_FROM.forEach(a => zones.forEach(z => {
    // from Galataport only the routes the port's own page sells: the airports, Taksim and Sultanahmet
    if (z.id === a || a === "galataport" && z.type !== "airport" && !PORT_TO.includes(z.id)) return;
    const d = dist(a, z.id);
    R[a + "|" + z.id] = { p: P.cars.map(c => Q.base(P, a, z.id, c.id)), km: d ? d[0] : null, min: d ? d[1] : null, u: routeUrl(a, z.id), b: bookUrl(a, z.id) };
  }));
  const sedan = (a, z) => Q.base(P, a, z, "sedan");
  const places = PLACES.filter(z => M.POS[z.id]);
  // which airport is closer to a place (by road distance, then time)
  const closer = id => { const a = dist("IST", id), b = dist("SAW", id); return !a || !b ? null : a[0] !== b[0] ? (a[0] < b[0] ? "IST" : "SAW") : a[1] <= b[1] ? "IST" : "SAW"; };
  const cars = r => `<ul class="tm-cars">${P.cars.map((c, i) => `<li><span>${esc(c.name.en)} <small>${fill(X.card.seats, { n: c.seats })}</small></span><strong>€${r.p[i]}</strong></li>`).join("")}</ul>`;
  const meta = (r, side) => `<p class="tm-meta">${r.km ? `<span>${fill(X.card.km, r)}</span><span>${fill(X.card.min, r)}</span>` : `<span>${X.card.noKm}</span>`}<span>${X.card.side[side]}</span></p>`;
  // The info card of a route (public/assets/map.js draws the same card when another route is picked)
  const card = (a, z) => {
    const r = R[a + "|" + z], C = X.card, zz = Z(z);
    return `<p class="tm-rt">${esc(Z(a).short.en)} → ${esc(zz.short.en)}</p><h3>${esc(zz.name.en)}</h3>
${meta(r, M.POS[z].side)}
${zz.area ? `<p class="tm-area"><strong>${C.areas}:</strong> ${esc(zz.area.en)}</p>` : ""}
${cars(r)}
<p class="small tm-per">${C.perCar}</p><p class="tm-act"><a class="btn btn-y" href="${r.b}">${C.book}</a>${r.u ? `<a class="more" href="${r.u}">${C.details} →</a>` : ""}</p>`;
  };
  // the card of one place: the route to its price zone, booked with the place as the drop-off
  const IC = M.IT;
  const itemBook = (a, x) => `${t.paths.book}?from=${a}&to=${x.zone}&dropoff=${encodeURIComponent(x.n)}`;
  const itemCard = (a, x) => {
    const r = R[a + "|" + x.zone], zz = Z(x.zone);
    return `<p class="tm-rt">${esc(Z(a).short.en)} → ${esc(x.n)}<button type="button" class="tm-rev" data-rev aria-label="${IC.rev}">⇄</button></p><h3>${esc(x.n)}</h3>
${meta(r, M.POS[x.zone].side)}
<p class="tm-area"><strong>${IC.zone}:</strong> ${esc(zz.name.en)}${x.area ? ` · ${esc(x.area)}` : ""}</p>
${cars(r)}
<p class="small tm-per">${IC.per}</p><p class="tm-act"><a class="btn btn-y" href="${esc(itemBook(a, x))}">${X.card.book}</a>${r.u ? `<a class="more" href="${r.u}">${X.card.details} →</a>` : ""}</p>`;
  };
  // route line: a gentle curve between two points
  const curveXY = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1]; return `M${p[0]} ${p[1]}Q${Math.round((p[0] + q[0]) / 2 - dy * .18)} ${Math.round((p[1] + q[1]) / 2 + dx * .18)} ${q[0]} ${q[1]}`; };
  const kind = z => z.type === "airport" ? "air" : z.type === "port" ? "port" : "zone";
  const LAB = { r: 'x="12" y="4.5"', l: 'x="-12" y="4.5" text-anchor="end"', t: 'y="-12" text-anchor="middle"', b: 'y="20" text-anchor="middle"' };
  const icon = k => k === "air" ? '<circle r="12"/><path class="ic" d="M0-8l1.6 5 6.4 3.4v1.8L1.6 1l-.4 4.6 2.4 1.6v1.2L0 7.4l-3.6 1V7.2l2.4-1.6L-1.6 1-8 2.2V.4l6.4-3.4z"/>'
    : k === "port" ? '<circle r="10"/><path class="ic ic-s" d="M0-5.5v11M-3.5-2.5h7M-5.5 1.5a5.5 5 0 0 0 11 0"/>' : '<circle r="7"/>';
  const placeZone = id => PL.L.find(x => x.id === id).zone;
  const pinXY = x => [M.X(x.at[1]), M.Y(x.at[0])];
  // pins: { list: [{ id, n, at, zone }], cls, toggle, href(x) }; first: the place picked when the page opens
  const svg = (pins, first) => `<svg class="tm-svg" viewBox="0 0 ${M.W} ${M.H}" role="img" aria-labelledby="tm-title" data-map>
<title id="tm-title">${esc(pins.alt || X.mapAlt)}</title>
<rect class="tm-land" width="${M.W}" height="${M.H}"/>
<path class="tm-sea" d="M${M.pts(M.SEA).join("L")}Z"/><path class="tm-sea" d="M${M.pts(M.HORN).join("L")}Z"/>
${M.ISLANDS.map(([la, lo, rx, ry]) => `<ellipse class="tm-land" cx="${M.X(lo)}" cy="${M.Y(la)}" rx="${rx}" ry="${ry}"/>`).join("")}
<g class="tm-labels">${M.SEA_LABELS.map(([n, la, lo, k]) => `<g transform="translate(${M.X(lo)} ${M.Y(la)})"><text class="sc tl-${k}" text-anchor="middle">${esc(n)}</text></g>`).join("")}</g>
<g class="tm-cross">${M.CROSS.map(c => `<path class="${c.tunnel ? "tm-tn" : "tm-br"}" d="M${M.X(c.a[1])} ${M.Y(c.a[0])}L${M.X(c.b[1])} ${M.Y(c.b[0])}" vector-effect="non-scaling-stroke"><title>${esc(c.name)}</title></path>`).join("")}
${M.CROSS.map(c => `<g transform="translate(${M.X(c.lab[1])} ${M.Y(c.lab[0])})"><text class="sc z2 tl-cross"${c.tunnel ? ' text-anchor="end"' : ""}>${esc(c.name)}</text></g>`).join("")}</g>
<g class="tm-lines" data-lines>${zones.filter(z => z.id !== "IST").map(z => `<path d="${curveXY(xy("IST"), xy(z.id))}" data-to="${z.id}"${!first && z.id === "sultanahmet" ? ' class="on"' : ""} vector-effect="non-scaling-stroke"/>`).join("")}${first ? `<path d="${curveXY(xy("IST"), pinXY(first))}" data-item-line class="on" vector-effect="non-scaling-stroke"/>` : ""}</g>
<g class="tm-places">${PL.L.filter(x => M.PLACE_POS[x.id]).map(x => `<a href="${PL.T.en.path(x.id)}" data-id="${placeZone(x.id)}" class="mk mk-place"><g transform="translate(${M.X(M.PLACE_POS[x.id][1])} ${M.Y(M.PLACE_POS[x.id][0])})"><g class="sc"><circle r="4"/><text class="z3" x="7" y="4">${esc(x.name.en)}</text></g></g><title>${esc(x.name.en)}</title></a>`).join("")}</g>
<g class="tm-sights pins-${pins.cls}">${pins.list.map(x => { const [px, py] = pinXY(x); return `<a href="${esc(pins.href(x))}" data-sight="${x.id}" class="mk mk-sight${first && first.id === x.id ? " sel" : ""}${x.zone ? "" : " off"}"><g transform="translate(${px} ${py})"><g class="sc"><path d="M0 0C-2-4.5-7-7.5-7-12.5a7 7 0 1 1 14 0C7-7.5 2-4.5 0 0z"/><circle cy="-12.5" r="2.6"/><text class="z3" x="9" y="-9">${esc(x.n)}</text></g></g><title>${esc(x.n)}</title></a>`; }).join("")}</g>
<g class="tm-marks">${zones.map(z => { const p = M.POS[z.id], [x, y] = xy(z.id), k = kind(z); return `<a href="${R["IST|" + z.id] ? R["IST|" + z.id].u || R["IST|" + z.id].b : hubPath(lang, "IST")}" data-id="${z.id}" class="mk mk-${k}${z.id === "IST" ? " from" : !first && z.id === "sultanahmet" ? " on" : ""}"><g transform="translate(${x} ${y})"><g class="sc">${icon(k)}<text ${LAB[p.lab]}${p.dense ? ' class="z2"' : ""}>${esc(z.short.en)}</text></g></g><title>${esc(z.name.en)}</title></a>`; }).join("")}</g>
</svg>`;
  const group = z => z.type !== "district" ? "a" : M.POS[z.id].side === "a" ? "s" : "e";
  const dests = first => ["a", "e", "s"].map(g => `<div class="tm-dg"><h3>${X.groups[g]}</h3><ul>${zones.filter(z => group(z) === g).map(z => { const r = R["IST|" + z.id]; return `<li${z.id === "IST" ? " hidden" : ""}><a href="${r ? r.u || r.b : hubPath(lang, "IST")}" data-id="${z.id}"${!first && z.id === "sultanahmet" ? ' aria-current="true"' : ""}><span>${esc(z.short.en)}</span><b>${r ? "€" + r.p[0] : ""}</b></a></li>`; }).join("")}</ul></div>`).join("");
  // the map section: hub = all three starts and the sights; a category = the two airports and its own pins
  const section = (pins, o) => {
    const from = o.from || MAP_FROM, first = o.first;
    const legend = `<ul class="tm-legend">${X.legend.map(([k, n]) => k === "sight" ? [k, pins.legend || n] : [k, n]).map(([k, n]) => `<li><i class="lg-${k}${k === "sight" ? " lgp-" + pins.cls : ""}"></i>${n}</li>`).join("")}</ul>`;
    return `<section class="sec ice" id="map"><div class="wrap"><h2>${o.h}</h2>
<div class="tm" data-tmap><div class="tm-map"><div class="tm-bar"><div class="tm-from" role="group" aria-label="${X.startFrom}"><span>${X.startFrom}:</span>${from.map(a => `<button type="button" data-from="${a}" aria-pressed="${a === "IST"}">${esc(Z(a).short.en)}</button>`).join("")}</div><button type="button" class="tm-sgt sgt-${pins.cls}" data-sights aria-pressed="true"><i></i>${esc(pins.toggle)}</button></div>
<div class="tm-frame">${svg(pins, first)}<div class="tm-pop" data-pop hidden></div><div class="tm-zoom"><button type="button" data-zoom="1" aria-label="${X.zoomIn}">+</button><button type="button" data-zoom="-1" aria-label="${X.zoomOut}">−</button></div></div>
<div class="tm-views" role="group" aria-label="${X.views}">${M.VIEWS.map(([n], i) => `<button type="button" data-view="${i}">${esc(n)}</button>`).join("")}</div>
${legend}<p class="small tm-hint">${o.hint || X.hint}</p><p class="small sub tm-note">${X.mapNote}</p></div>
<aside class="tm-side"><div class="tm-card" data-card aria-live="polite">${first ? itemCard("IST", first) : card("IST", "sultanahmet")}</div>
<nav class="tm-dests" aria-label="${X.dests}">${dests(first)}</nav></aside></div></div></section>`;
  };
  // data for public/assets/map.js; s: the pins (about/tip/img shown in the pop-up), more: where "Read more" goes
  const data = (pins, o) => ({
    W: M.W, H: M.H, from: o.from || MAP_FROM, views: M.VIEWS.map(([, la, lo, z]) => [M.X(lo), M.Y(la), z]),
    z: Object.fromEntries(zones.map(z => [z.id, { xy: xy(z.id), n: z.name.en, s: z.short.en, side: M.POS[z.id].side, area: z.area ? z.area.en : "" }])),
    r: R, cars: P.cars.map(c => ({ n: c.name.en, seats: c.seats })), T: X.card, ST: Object.assign({}, M.ST, M.IT, pins.st || {}),
    s: Object.fromEntries(pins.list.map(x => [x.id, { xy: pinXY(x), n: x.n, zone: x.zone, area: x.area || "", about: x.about || x.note || "", tip: x.tip || "", img: x.px ? `/img/sights/${x.id}.webp` : "", more: pins.href(x) }])),
    first: o.first ? o.first.id : null, book: t.paths.book, wa: WA,
    hub: Object.fromEntries(MAP_FROM.map(a => [a, hubPath(lang, a)]))
  });
  const script = d => `<script>window.TMAP=${JSON.stringify(d).replace(/</g, "\\u003c")};</script><script src="/assets/map.js?v=${ver}" defer></script>`;
  return { lang, t, M, X, Z, zones, R, sedan, places, closer, card, itemCard, itemBook, routeUrl, bookUrl, section, data, script, pinXY };
}

// Hub: /istanbul-transfer-map
function mapPage() {
  const B = mapBase(), { lang, t, M, X, Z, sedan, places, closer, routeUrl, bookUrl } = B;
  const andList = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a.join("");
  const v = { min: minPrice, istSult: dist("IST", "sultanahmet")[0], istSultMin: dist("IST", "sultanahmet")[1], istSultP: sedan("IST", "sultanahmet"), sawSult: dist("SAW", "sultanahmet")[0],
    pairKm: dist("IST", "SAW")[0], pairMin: dist("IST", "SAW")[1], pairP: sedan("IST", "SAW"), pairVan: Q.base(P, "IST", "SAW", "minivan"),
    gIst: dist("IST", "galataport")[0], gIstMin: dist("IST", "galataport")[1], gSaw: dist("SAW", "galataport")[0], gSawMin: dist("SAW", "galataport")[1],
    gT: dist("galataport", "taksim")[1], gS: dist("galataport", "sultanahmet")[1], wait: P.rules.freeWaitMin };
  v.eList = andList(places.filter(z => closer(z.id) === "IST").map(z => z.short.en));
  v.aList = andList(places.filter(z => closer(z.id) === "SAW").map(z => z.short.en));
  v.maxDiff = Math.max(...places.filter(z => closer(z.id)).map(z => Math.abs(dist("IST", z.id)[1] - dist("SAW", z.id)[1])));
  const tk = [dist("IST", "taksim"), dist("SAW", "taksim")], tc = closer("taksim");
  v.taksimAns = `${Z(tc).name.en} is closer: Taksim is ${tk[0][0]} km (about ${tk[0][1]} min) from Istanbul Airport and ${tk[1][0]} km (about ${tk[1][1]} min) from Sabiha Gökçen. A sedan costs €${sedan("IST", "taksim")} from IST and €${sedan("SAW", "taksim")} from SAW.`;
  const pk = peakVars(lang);
  const F = s => fill(s, v);
  const sightsPath = POI.path("sights");
  const pins = { list: M.SIGHTS, cls: "sight", toggle: M.ST.toggle, href: x => `${sightsPath}#sight-${x.id}` };
  const mapSec = B.section(pins, { h: X.mapH });

  // the six categories: what each page holds, with a few of its places
  const cats = `<section class="sec" id="categories"><div class="wrap"><h2>${M.IT.catH}</h2><p class="sub">${M.IT.catLead}</p><div class="tc-grid">${POI.CATS.map(c => {
    const list = c.id === "sights" ? M.SIGHTS : POI.ITEMS[c.id], zs = new Set(list.map(x => x.d || x.zone).filter(Boolean));
    const low = Math.min(...list.filter(x => x.zone).map(x => sedan(closer(x.zone) || "IST", x.zone)));
    const cv = c.cover ? `<img class="tc-img${c.cover.fit ? " tc-fit" : ""}" src="${c.cover.src}" alt="${esc(c.cover.alt)}" width="${c.cover.w}" height="${c.cover.h}" loading="lazy" decoding="async">` : `<span class="tc-img tc-noimg" aria-hidden="true"></span>`;
    return `<a class="tc tc-${c.pin}" href="${POI.path(c.slug)}">${cv}<i aria-hidden="true"></i><h3>${esc(c.nav)}</h3><p>${esc(fill(M.IT.catCount, { n: list.length, a: zs.size, one: c.one }))}</p><p class="tc-eg">${list.slice(0, 4).map(x => esc(x.n)).join(" · ")}</p><span class="more">${esc(fill(M.IT.catFrom, { p: low }))} →</span></a>`;
  }).join("")}</div></div></section>`;
  const td = (a, z) => { const d = dist(a, z); return d ? fill(X.cell, { km: d[0], min: d[1], p: sedan(a, z) }) : "–"; };
  const table = `<section class="sec ice"><div class="wrap"><h2>${X.tableH}</h2><p class="sub">${X.tableLead}</p><div class="tbl-wrap"><table class="tbl tm-tbl"><thead><tr>${X.cols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>
${places.map(z => { const c = closer(z.id); return `<tr><td><a href="${routePath(lang, c || "IST", z.id)}">${esc(z.short.en)}</a></td><td>${X.card.side[M.POS[z.id].side]}</td><td${c === "IST" ? ' class="ok"' : ""}>${td("IST", z.id)}</td><td${c === "SAW" ? ' class="ok"' : ""}>${td("SAW", z.id)}</td><td>${c ? (c === "IST" ? "IST ✓" : "SAW ✓") : "–"}</td></tr>`; }).join("\n")}
</tbody></table></div><p class="sub small">${t.home.routesLead}</p></div></section>`;

  const two = `<section class="sec"><div class="wrap narrow prose"><h2>${X.twoH}</h2>${X.two.map(p => `<p>${esc(F(p))}</p>`).join("")}</div></section>`;
  const cross = `<section class="sec ice"><div class="wrap"><h2>${X.crossH}</h2><p class="sub">${X.crossLead}</p><div class="tm-x">${X.cross.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div></div></section>`;
  const pricePair = (a, z) => { const d = dist(a, z); return `<a href="${routeUrl(a, z) || bookUrl(a, z)}">${a === "galataport" ? X.fromPort : a === "IST" ? X.fromIst : X.fromSaw}${d ? ` ${d[0]} km` : ""} · €${sedan(a, z)}</a>`; };
  // what each category has in each area, linked to the category page's area heading
  const inArea = zid => POI.CATS.map(c => { const n = (c.id === "sights" ? M.SIGHTS : POI.ITEMS[c.id]).filter(x => x.zone === zid).length; return n ? `<a href="${POI.path(c.slug)}#in-${c.id === "hotels" ? POI.ITEMS.hotels.find(x => x.zone === zid).d : Z(zid).slug}">${n} ${esc(c.nav.toLowerCase())}</a>` : ""; }).filter(Boolean);
  const areas = `<section class="sec"><div class="wrap"><h2>${X.areaH}</h2><p class="sub">${X.areaLead}</p><div class="tm-areas">${PLACES.filter(z => M.AREA[z.id]).map(z => {
    const d1 = dist("IST", z.id), d2 = dist("SAW", z.id), sub = PL.L.filter(x => x.zone === z.id), ia = inArea(z.id);
    return `<article class="tm-a" id="area-${z.slug}"><h3>${esc(z.name.en)} <small>${X.card.side[M.POS[z.id].side]}</small></h3><p>${esc(fill(M.AREA[z.id], { gT: v.gT, gS: v.gS, istKm: d1 && d1[0], sawKm: d2 && d2[0] }))}</p>
<p class="tm-a-areas"><strong>${X.card.areas}:</strong> ${esc(z.area.en)}</p>
<p class="tm-a-go">${AIRPORTS.map(a => pricePair(a.id, z.id)).join("")}${z.id === "galataport" ? "" : PORT_TO.includes(z.id) ? pricePair("galataport", z.id) : ""}</p>${sub.length ? `<p class="tm-a-sub">${sub.map(x => `<a href="${PL.T.en.path(x.id)}">${esc(x.name.en)}</a>`).join("")}</p>` : ""}${ia.length ? `<p class="tm-a-in"><strong>${M.IT.onMap}:</strong> ${ia.join(", ")}</p>` : ""}</article>`; }).join("")}</div></div></section>`;
  const rush = `<section class="sec ice"><div class="wrap narrow prose"><h2>${X.rushH}</h2>${X.rush.map(p => p === "{peak}" ? (pk ? `<p>${esc(fill(X.peak, pk))}</p>` : "") : `<p>${esc(F(p))}</p>`).join("")}</div></section>`;
  const faq = X.faq.map(([q, a]) => [F(q), esc(F(a))]);
  const more = `<section class="sec"><div class="wrap"><h2>${X.more}</h2><div class="chips"><a href="${t.paths.IST}">${esc(Z("IST").short.en)}</a><a href="${t.paths.SAW}">${esc(Z("SAW").short.en)}</a><a href="${PORT.en.path}">${esc(Z("galataport").name.en)}</a><a href="${t.paths.prices}">${t.nav.prices}</a><a href="${FL.en.path}">${esc(FL.en.nav)}</a><a href="${HW.en.path}">${esc(HW.en.nav)}</a><a href="${FQ.en.path}">${esc(FQ.en.nav)}</a></div></div></section>`;
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › ${esc(X.nav)}</nav>
<h1>${X.h1}</h1><p class="lead answer">${F(X.lead)}</p></div>${searchForm(lang)}${assure(lang)}</div></section>
${mapSec}
${cats}
${table}
${two}
${cross}
${areas}
${rush}
<section class="sec ice"><div class="wrap narrow"><h2>${X.faqH}</h2>${faqBlock(faq)}</div></section>
${more}
<section class="cta"><div class="wrap"><h2>${X.ctaH}</h2><p>${X.ctaP}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  const ld = [
    { "@context": "https://schema.org", "@type": "Map", name: X.h1, description: F(X.desc), url: URL_ + X.path, mapType: "https://schema.org/TransitMap", about: { "@type": "City", name: "Istanbul" }, provider: { "@id": URL_ + "/#service" } },
    { "@context": "https://schema.org", "@type": "ItemList", name: "Istanbul transfer routes", itemListElement: ROUTES.filter(([a]) => a !== "galataport").map(([a, z], i) => { const d = dist(a, z); return { "@type": "ListItem", position: i + 1, url: URL_ + routePath(lang, a, z), name: `${Z(a).short.en} → ${Z(z).short.en}${d ? ` · ${d[0]} km` : ""} · from €${sedan(a, z)}` }; }) },
    { "@context": "https://schema.org", "@type": "ItemList", name: "Istanbul transfer map by category", itemListElement: POI.CATS.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: URL_ + POI.path(c.slug), name: c.h1 })) },
    faqLd(faq), crumbs([[site.brand, t.paths.home], [X.nav, X.path]])
  ];
  page({ lang, path: X.path, alts: ALL(l => l === "en" ? X.path : I[l].paths.home), hl: ["en"], title: X.title, desc: F(X.desc), body, ld, scripts: B.script(B.data(pins, {})) });
}

// One category of the map: /istanbul-transfer-map/{hotels, shopping-malls, …}
function mapCategory(c) {
  const B = mapBase(), { lang, t, M, X, Z, sedan, closer } = B, IT = M.IT;
  const path = POI.path(c.slug), sights = c.id === "sights";
  const list = sights ? M.SIGHTS : POI.ITEMS[c.id];
  const anchor = x => `${c.pin}-${x.id}`;
  const first = list.find(x => x.zone === "sultanahmet") || list.find(x => x.zone);
  const pins = { list, cls: c.pin, toggle: c.nav, legend: c.nav, href: x => "#" + anchor(x), alt: `Map of ${c.nav.toLowerCase()} in Istanbul with transfer routes from the airports`, st: { tip: c.tipL } };
  const from = ["IST", "SAW"];
  const mapSec = B.section(pins, { h: fill(IT.mapH, { c: c.nav }), from, first, hint: IT.hint });
  // the places, grouped by price zone in the order of data/pricing.json, then those outside the zones
  const order = P.zones.map(z => z.id).filter(id => list.some(x => x.zone === id)).concat(list.some(x => !x.zone) ? [null] : []);
  const img = x => x.px ? `<img class="sg-img" src="/img/sights/${x.id}.webp" alt="${esc(x.n)}, Istanbul" width="640" height="420" loading="lazy" decoding="async">` : `<div class="sg-img sg-ph" aria-hidden="true"><svg viewBox="0 0 24 24" width="44" height="44"><path d="M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg><span>${esc(x.n)}</span></div>`;
  const prices = x => x.zone ? `<p class="pi-pr">${["IST", "SAW"].map(a => { const d = dist(a, x.zone); return `<span${closer(x.zone) === a ? ' class="ok"' : ""}>${a}${d ? ` · ${d[0]} km · ${d[1]} min` : ""} · <b>€${sedan(a, x.zone)}</b></span>`; }).join("")}</p>` : `<p class="pi-pr pi-ask">${IT.ask}</p>`;
  const acts = x => { const a = closer(x.zone) || "IST"; return x.zone
    ? `<p class="sg-act"><a class="more" href="#map" data-route-item="${x.id}">${IT.show}</a><a class="sg-go" href="${esc(B.itemBook(a, x))}">${fill(IT.bookFrom, { a })}</a></p>`
    : `<p class="sg-act"><a class="more" href="#map" data-route-item="${x.id}">${IT.where}</a><a class="sg-go" href="${WA}" rel="nofollow">${IT.askWa}</a></p>`; };
  // Hotels: listed by district (POI.HOTEL_DISTRICTS), each hotel with the lowest price from both airports linked to the
  // booking form, and its name opening the map's transfer widget with the hotel picked
  const hotels = c.id === "hotels";
  const low = (a, z) => Math.min(...P.cars.map(k => Q.base(P, a, z, k.id)).filter(Boolean));
  const HD = hotels ? POI.HOTEL_DISTRICTS.filter(d => list.some(x => x.d === d.id)) : [];
  const dName = id => (POI.HOTEL_DISTRICTS.find(d => d.id === id) || {}).n || "";
  const dLow = (d, a) => { const z = [...new Set(list.filter(x => x.d === d.id && x.zone).map(x => x.zone))]; return z.length ? Math.min(...z.map(id => low(a, id))) : 0; };
  const hotelPrices = x => x.zone ? `<p class="pi-pr">${["IST", "SAW"].map(a => { const d = dist(a, x.zone); return `<span${closer(x.zone) === a ? ' class="ok"' : ""}><a href="${esc(B.itemBook(a, x))}">${a}${d ? ` · ${d[0]} km · ${d[1]} min` : ""} · <b>${fill(IT.fromP, { p: low(a, x.zone) })}</b></a></span>`; }).join("")}</p>` : `<p class="pi-pr pi-ask">${IT.ask}</p>`;
  const hotelActs = x => x.zone
    ? `<p class="sg-act"><a class="more" href="#map" data-route-item="${x.id}">${IT.widget}</a><a class="sg-go" href="${esc(B.itemBook(closer(x.zone) || "IST", x))}">${fill(IT.bookFrom, { a: closer(x.zone) || "IST" })}</a></p>`
    : `<p class="sg-act"><a class="more" href="#map" data-route-item="${x.id}">${IT.where}</a><a class="sg-go" href="${esc(waLink(fill(IT.waHotel, { h: x.n, d: dName(x.d) })))}" rel="nofollow">${IT.askWa}</a></p>`;
  const hotelItem = x => `<article class="pi pi-${c.pin}" id="${anchor(x)}"><h3><a href="#map" data-route-item="${x.id}">${esc(x.n)}</a></h3><p class="pi-ar">${esc(x.area)}</p><p class="pi-n"><strong>${esc(c.tipL)}:</strong> ${esc(x.note)}</p>${hotelPrices(x)}${hotelActs(x)}</article>`;
  const dHead = d => { const p = ["IST", "SAW"].map(a => [a, dLow(d, a)]); return `<h3 class="sg-h" id="in-${d.id}">${esc(d.n)} <small>${X.card.side[d.side]} · ${p[0][1] ? p.map(([a, v]) => `${a} ${fill(IT.fromP, { p: v })}`).join(" · ") : IT.onReq}</small></h3><p class="sub pi-d">${esc(d.about)}</p>`; };
  const item = x => hotels ? hotelItem(x) : sights
    ? `<article class="sg" id="${anchor(x)}">${img(x)}<div class="sg-t"><h3>${esc(x.n)}</h3><p>${esc(x.about)}</p><p class="sg-tip"><strong>${M.ST.tip}:</strong> ${esc(x.tip)}</p>${prices(x)}${acts(x)}${x.px ? `<p class="sg-cr"><a href="https://www.pexels.com/photo/${x.px}/" rel="noopener nofollow">${M.ST.credit}</a></p>` : ""}</div></article>`
    : `<article class="pi pi-${c.pin}" id="${anchor(x)}">${POI.PHOTOS[x.id] ? `<img class="pi-img" src="/img/places/${x.id}.webp" alt="${esc(POI.PHOTOS[x.id])}" width="640" height="420" loading="lazy" decoding="async">` : ""}<h3>${esc(x.n)}</h3><p class="pi-ar">${esc(x.area)}</p><p class="pi-n"><strong>${esc(c.tipL)}:</strong> ${esc(x.note)}</p>${prices(x)}${acts(x)}</article>`;
  const groupH = zid => zid ? `<h3 class="sg-h" id="in-${Z(zid).slug}">${esc(Z(zid).name.en)} <small>${X.card.side[M.POS[zid].side]} · ${fill(IT.fromP, { p: sedan(closer(zid) || "IST", zid) })}</small></h3>` : `<h3 class="sg-h" id="in-outside">${IT.outside}</h3><p class="sub small">${IT.outsideP}</p>`;
  const chips = hotels
    ? ["e", "a"].map(sd => `<nav class="chips pi-jump" aria-label="${IT.jump} · ${X.card.side[sd]}"><b>${X.card.side[sd]}:</b> ${HD.filter(d => d.side === sd).map(d => `<a href="#in-${d.id}">${esc(d.n)} <small>${list.filter(x => x.d === d.id).length}</small></a>`).join("")}</nav>`).join("\n")
    : `<nav class="chips pi-jump" aria-label="${IT.jump}">${order.map(zid => `<a href="#in-${zid ? Z(zid).slug : "outside"}">${esc(zid ? Z(zid).short.en : IT.outsideS)} <small>${list.filter(x => x.zone === zid).length}</small></a>`).join("")}</nav>`;
  const groups = hotels
    ? HD.map(d => `${dHead(d)}<div class="pi-list">${list.filter(x => x.d === d.id).map(item).join("")}</div>`).join("\n")
    : order.map(zid => `${groupH(zid)}<div class="${sights ? "sg-list" : "pi-list"}">${list.filter(x => x.zone === zid).map(item).join("")}</div>`).join("\n");
  const listSec = `<section class="sec" id="list"><div class="wrap"><h2>${esc(c.listH)}</h2><p class="sub">${esc(fill(hotels ? IT.listLeadD : IT.listLead, { n: list.length, d: HD.length, c: c.nav.toLowerCase(), one: c.one }))}</p>
${chips}
${groups}
${c.other ? `<p class="pi-other">${esc(c.other)} <a href="${t.paths.book}">${IT.bookAny} →</a></p>` : ""}</div></section>`;
  const intro = `<section class="sec ice"><div class="wrap narrow prose"><h2>${esc(fill(IT.introH, { c: c.nav.toLowerCase() }))}</h2>${c.intro.map(p => `<p>${esc(p)}</p>`).join("")}</div></section>`;
  // the price of each area that has places of this category, from both airports
  const zs = order.filter(Boolean);
  const tableD = `<section class="sec ice"><div class="wrap"><h2>${esc(IT.tableHD)}</h2><p class="sub">${IT.tableLeadD}</p><div class="tbl-wrap"><table class="tbl tm-tbl"><thead><tr><th>${IT.colDistrict}</th><th>${esc(c.nav)}</th>${["IST", "SAW"].map(a => `<th>${esc(Z(a).name.en)}</th>`).join("")}</tr></thead><tbody>
${HD.map(d => { const v = ["IST", "SAW"].map(a => dLow(d, a)), best = v[0] && v[1] ? (v[0] <= v[1] ? 0 : 1) : -1; return `<tr><td><a href="#in-${d.id}">${esc(d.n)}</a> <small>${X.card.side[d.side]}</small></td><td>${list.filter(x => x.d === d.id).length}</td>${v.map((p, i) => `<td${i === best ? ' class="ok"' : ""}>${p ? fill(IT.fromP, { p }) : IT.onReqS}</td>`).join("")}</tr>`; }).join("\n")}
</tbody></table></div></div></section>`;
  const table = hotels ? tableD : `<section class="sec ice"><div class="wrap"><h2>${esc(fill(IT.tableH, { c: c.nav.toLowerCase() }))}</h2><p class="sub">${IT.tableLead}</p><div class="tbl-wrap"><table class="tbl tm-tbl"><thead><tr><th>${IT.colArea}</th><th>${esc(c.nav)}</th>${["IST", "SAW"].map(a => `<th>${esc(Z(a).name.en)}</th>`).join("")}</tr></thead><tbody>
${zs.map(zid => `<tr><td><a href="#in-${Z(zid).slug}">${esc(Z(zid).short.en)}</a></td><td>${list.filter(x => x.zone === zid).length}</td>${["IST", "SAW"].map(a => { const d = dist(a, zid); return `<td${closer(zid) === a ? ' class="ok"' : ""}><a href="${B.routeUrl(a, zid) || B.bookUrl(a, zid)}">€${sedan(a, zid)}</a>${d ? ` <small>${d[0]} km · ${d[1]} min</small>` : ""}</td>`; }).join("")}</tr>`).join("\n")}
</tbody></table></div></div></section>`;
  const faq = c.faq.map(([q, a]) => [q, esc(a)]);
  const others = `<section class="sec"><div class="wrap"><h2>${IT.othersH}</h2><div class="tc-grid tc-sm">${POI.CATS.filter(o => o.id !== c.id).map(o => `<a class="tc tc-${o.pin}" href="${POI.path(o.slug)}"><i aria-hidden="true"></i><h3>${esc(o.nav)}</h3><span class="more">${IT.open} →</span></a>`).join("")}</div><p><a class="more" href="${X.path}">${IT.back} →</a></p></div></section>`;
  const body = `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><nav class="crumbs"><a href="${t.paths.home}">${esc(site.brand)}</a> › <a href="${X.path}">${esc(X.nav)}</a> › ${esc(c.nav)}</nav>
<h1>${esc(c.h1)}</h1><p class="lead answer">${esc(c.lead)}</p></div>${searchForm(lang)}${assure(lang)}</div></section>
${mapSec}
${listSec}
${intro}
${table}
<section class="sec"><div class="wrap narrow"><h2>${IT.faqH}</h2>${faqBlock(faq)}</div></section>
${others}
<section class="cta"><div class="wrap"><h2>${X.ctaH}</h2><p>${X.ctaP}</p><a class="btn btn-k" href="${t.paths.book}">${t.nav.book}</a></div></section>`;
  const ld = [
    { "@context": "https://schema.org", "@type": "ItemList", name: c.h1, url: URL_ + path, numberOfItems: list.length, itemListElement: list.map((x, i) => ({ "@type": "ListItem", position: i + 1, item: {
      "@type": c.kind, name: x.n, description: x.about || x.note, url: URL_ + path + "#" + anchor(x), ...(x.px ? { image: URL_ + `/img/sights/${x.id}.webp` } : POI.PHOTOS[x.id] ? { image: URL_ + `/img/places/${x.id}.webp` } : {}),
      ...(x.area ? { address: { "@type": "PostalAddress", addressLocality: x.d ? dName(x.d) : x.area, addressRegion: "Istanbul", addressCountry: "TR" } } : {}),
      geo: { "@type": "GeoCoordinates", latitude: x.at[0], longitude: x.at[1] }, containedInPlace: { "@type": "City", name: "Istanbul" } } })) },
    faqLd(faq), crumbs([[site.brand, t.paths.home], [X.nav, X.path], [c.nav, path]])
  ];
  page({ lang, path, alts: ALL(l => l === "en" ? path : I[l].paths.home), hl: ["en"], title: c.title, desc: c.desc, body, ld, scripts: B.script(B.data(pins, { from, first })) });
}

function prices(lang) {
  const t = I[lang], v = faqVars(lang), F = s => fill(s, v);
  // the FAQ's "prices and payment" questions explain what the prices include and how to pay
  const cat = FQ[lang].cats[FQ.CATS.indexOf("prices")];
  const faq = cat[1].map(([q, a]) => [F(q), F(a)]).filter(([q, a]) => !/\{\w+\}/.test(q + a));
  const body = `<section class="sec"><div class="wrap"><h1>${t.prices.h1}</h1><p class="sub">${t.home.routesLead}</p>${lang === "en" ? `<p><a class="more" href="${MAP.T.path}">See every route on the Istanbul transfer map →</a></p>` : ""}
${AIRPORTS.concat(Q.zone(P, "galataport")).map(a => `<h2>${esc(a.name[lang])}</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t.prices.to}</th>${P.cars.map(c => `<th>${esc(c.name[lang])}</th>`).join("")}</tr></thead><tbody>
${ROUTES.filter(([x, y]) => x === a.id || y === a.id).map(([x, y]) => { const to = x === a.id ? y : x; return `<tr><td><a href="${routePath(lang, x, y)}">${esc(Q.zone(P, to).name[lang])}</a></td>${P.cars.map(c => `<td>€${Q.base(P, x, y, c.id)}</td>`).join("")}</tr>`; }).join("")}
</tbody></table></div>`).join("")}
<h2>${esc(PL.T[lang].more)}</h2><div class="chips">${PL.L.map(x => `<a href="${PL.T[lang].path(x.id)}">${esc(x.name[lang])}</a>`).join("")}</div></div></section>
<section class="sec ice"><div class="wrap narrow"><h2>${esc(cat[0])}</h2>${faqBlock(faq.map(([q, a]) => [q, esc(a)]))}<p class="fq-rel"><a href="${FQ[lang].path}">${esc(FQ[lang].more)} →</a></p></div></section>`;
  page({ lang, path: t.paths.prices, alts: ALL(l => I[l].paths.prices), title: fill(t.prices.title, { brand: site.brand, min: minPrice }), desc: fill(t.prices.desc, { min: minPrice }), body, ld: [faqLd(faq)] });
}

function book(lang) {
  const t = I[lang];
  const body = `<section class="sec book-sec"><div class="wrap book-in"><div class="book-side">${searchForm(lang, null, true)}</div>
<div class="book-main" id="book" data-book><h1>${t.book.h1}</h1><ol class="steps">${t.book.steps.map((s, i) => `<li data-step-i="${i}">${s}</li>`).join("")}</ol>
<div data-view><p class="sub">${t.book.noRoute}</p></div></div></div></section>`;
  const data = { P, T: t.book, cars: P.cars, zones: P.zones, lang, terms: t.book.terms.replace(/\{seat\}/g, P.rules.childSeat) };
  page({
    lang, path: t.paths.book, alts: ALL(l => I[l].paths.book), title: fill(t.book.title, { brand: site.brand }), desc: fill(t.home.desc, { min: minPrice, brand: site.brand }), body, noindex: true,
    scripts: `<script src="/assets/quote.js?v=${ver}"></script><script>window.BOOK=${JSON.stringify(data).replace(/</g, "\\u003c")};</script>`
  });
}

function legalPages(lang) {
  const t = I[lang], L = legal[lang], R = L.ui.rows, info = site.legal || {};
  const address = info.address || site.address[lang];
  // Company details: only the fields filled in data/site.json → legal are shown
  const rows = [[R.company, site.company], [R.address, address], [R.mersis, info.mersis], [R.tax, [info.taxOffice, info.taxNo].filter(Boolean).join(" · ")],
    [R.tradeReg, info.tradeReg], [R.kep, info.kep], [R.tursab, site.tursab], [R.verbis, info.verbis], [R.euRep, info.euRep],
    [R.email, `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`], [R.phone, `<a href="${WA}"><bdi>${esc(site.phone)}</bdi></a>`]];
  const details = `<ul>${rows.filter(r => r[1]).map(([k, v]) => `<li><strong>${k}:</strong> <bdi>${/^<a /.test(v) ? v : esc(v)}</bdi></li>`).join("")}</ul>`;
  const link = k => `<a href="${t.paths[k]}">${legal[lang][k].title}</a>`;
  const vars = { ...site, address: `<bdi>${esc(address)}</bdi>`, company: `<bdi>${esc(site.company)}</bdi>`, url: site.url.replace(/^https?:\/\//, ""), seat: P.rules.childSeat, wait: P.rules.freeWaitMin,
    returnPct: P.rules.returnDiscountPct, details, termsLink: link("terms"), privacyLink: link("privacy") };
  ["terms", "privacy"].forEach(k => {
    const D = L[k];
    const toc = `<nav class="legal-toc" aria-label="${L.ui.toc}"><p><strong>${L.ui.toc}</strong></p><ol>${D.sections.map((s, i) => `<li><a href="#s${i + 1}">${s[0]}</a></li>`).join("")}</ol></nav>`;
    const secs = D.sections.map((s, i) => `<h2 id="s${i + 1}">${i + 1}. ${s[0]}</h2>${s[1]}`).join("\n");
    page({ lang, path: t.paths[k], alts: ALL(l => I[l].paths[k]), title: D.title + " · " + site.brand, desc: D.desc,
      body: `<section class="sec"><div class="wrap narrow prose"><h1>${D.title}</h1><p><em>${L.ui.updated}: ${L.updated}</em></p>${fill(D.intro + toc + secs, vars)}</div></section>` });
  });
}

function notFound() {
  const t = I.en;
  write("/404", layout({ lang: "en", path: "/404", title: t.notFound.title + " · " + site.brand, desc: t.notFound.p, noindex: true,
    body: `<section class="hero hero-s"><div class="wrap hero-in"><div class="hero-t"><h1>${t.notFound.title}</h1><p class="lead">${t.notFound.p}</p><p><a class="btn btn-y" href="/">${t.notFound.home}</a></p></div>${searchForm("en")}</div></section>` }));
}

function extras() {
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map(p => `<url><loc>${URL_}${p.path}</loc><lastmod>${today}</lastmod>${p.alts ? (p.hl || LANGS).map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${URL_}${p.alts[l]}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${URL_}${p.alts.en}"/>` : ""}</url>`).join("\n")}
</urlset>
`);
  // AI search and answer bots get the same rules as everyone (a bot's own group replaces the * group, so it is one group)
  const BOTS = ["*", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "ClaudeBot", "Claude-SearchBot", "Claude-User",
    "Google-Extended", "Googlebot", "Bingbot", "Applebot", "Applebot-Extended", "DuckAssistBot", "Meta-ExternalAgent", "MistralAI-User", "YandexBot"];
  fs.writeFileSync(path.join(OUT, "robots.txt"), `${BOTS.map(b => "User-agent: " + b).join("\n")}
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /b2b

Sitemap: ${URL_}/sitemap.xml
`);
  // IndexNow: the key file Bing, Yandex and the other engines check (api/admin.js ?a=indexnow sends the new URLs)
  // Yandex Webmaster's verification file (the home page also carries its meta tag)
  // Bing Webmaster Tools checks this file to verify the site
  if (site.bingSiteAuth) fs.writeFileSync(path.join(OUT, "BingSiteAuth.xml"), `<?xml version="1.0"?>\n<users>\n\t<user>${site.bingSiteAuth}</user>\n</users>\n`);
  if (site.yandexVerification) fs.writeFileSync(path.join(OUT, "yandex_" + site.yandexVerification + ".html"), `<html>
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    </head>
    <body>Verification: ${site.yandexVerification}</body>
</html>
`);
  if (site.indexnowKey) fs.writeFileSync(path.join(OUT, site.indexnowKey + ".txt"), site.indexnowKey);
  const line = (a, z) => { const d = dist(a, z); return `- ${Q.zone(P, a).name.en} → ${Q.zone(P, z).name.en}: ${P.cars.map(c => `${c.name.en} €${Q.base(P, a, z, c.id)}`).join(", ")}${d ? ` (${d[0]} km, about ${d[1]} min)` : ""}. ${URL_}${routePath("en", a, z)}`; };
  fs.writeFileSync(path.join(OUT, "llms.txt"), `# ${site.brand}

> ${site.brand} (Istanbul Taxi Booking) is a transfer company serving Istanbul only: fixed-price private cars with a driver from Istanbul Airport (IST) and Sabiha Gökçen Airport (SAW) to hotels and districts in Istanbul. Booked in advance, paid in cash to the driver (EUR, USD or TRY). Not a metered street taxi.

## Key facts
- Prices are per car, not per person, and fixed at booking. Tolls and parking are included.
- Cars: ${P.cars.map(c => `${c.name.en} (up to ${c.seats} passengers, ${c.bags} suitcases)`).join("; ")}.
- ${["IST", "SAW"].filter(peakOf).map(a => `Pickups at ${a} ${peakOf(a).from}–${peakOf(a).to} cost ${peakOf(a).pct}% more. `).join("")}Return transfers are ${P.rules.returnDiscountPct}% off. Child seats €${P.rules.childSeat} each.
- The driver waits with a name sign; flights are tracked and the first ${P.rules.freeWaitMin} minutes after landing are free.
- Booking flow: the customer sends a request, gets a "request received" e-mail, then a confirmation e-mail once the office confirms.
- Free cancellation up to 24 hours before pickup.
- Founded on 15 October 2026 in Istanbul; run by ${site.company}. About us: ${URL_}${AB.en.path}
- Pickups 24 hours a day, 7 days a week. Prices from €${minPrice} to €${maxPrice()} per car, one way.
- Areas: Istanbul only. Istanbul Airport (IST), Sabiha Gökçen (SAW), Galataport cruise port and the central districts on both sides of the Bosphorus.
- Contact: WhatsApp ${site.phone}, ${site.email}. TÜRSAB licence ${site.tursab}.

## Prices
${ROUTES.map(([a, z]) => line(a, z)).join("\n")}

## Guides
${GUIDES.map(g => `- ${g.nav}: ${URL_}${g.path}`).join("\n")}
- Istanbul Airport taxi prices: ${URL_}${I.en.paths.IST}
- Sabiha Gökçen taxi prices: ${URL_}${I.en.paths.SAW}

## Pages
- Book: ${URL_}/book
- All prices: ${URL_}/prices
- Istanbul transfer map (both airports, cruise port and districts with road distances, drive times and prices): ${URL_}${MAP.T.path}
${POI.CATS.map(c => `- ${c.h1}: ${URL_}${POI.path(c.slug)}`).join("\n")}
- Frequently asked questions (booking, payment, airport pickup, cars and luggage, cancellation): ${URL_}${FQ.en.path}
- Other languages: ${LANGS.filter(l => l !== "en").map(l => `${LANG_NAME[l]} ${URL_}${I[l].paths.home}`).join(", ")}
`);
}

// The panel's Blog page: every post with its date, whether it is live or scheduled and its address in each language,
// and the content calendar (data/blog-plan.json) of posts not written yet
function blogFeed() {
  return {
    today: TODAY,
    posts: ALL_POSTS.map(p => ({ id: p.id, date: p.date, live: p.date <= TODAY, title: (p.tr || p.en).title, langs: LANGS.filter(l => p[l]).map(l => ({ l, url: postPath(l, p) })) })),
    plan: JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "blog-plan.json"), "utf8"))
  };
}

// The office panel, the partners' booking page and the page where a customer answers a change the office sent.
// They talk to api/ (admin.js, b2b.js, respond.js) and are copied as they are, with their fonts.
function admin() {
  const put = (src, dest) => { fs.mkdirSync(path.dirname(path.join(OUT, dest)), { recursive: true }); fs.copyFileSync(path.join(__dirname, src), path.join(OUT, dest)); };
  put("admin.html", "admin/index.html");
  fs.writeFileSync(path.join(OUT, "admin", "blog.json"), JSON.stringify(blogFeed()));
  put("pages/b2b.html", "b2b/index.html");
  put("pages/booking-change.html", "booking-change.html");
  fs.readdirSync(path.join(__dirname, "static", "fonts")).forEach(f => put("static/fonts/" + f, "fonts/" + f));
}

LANGS.forEach(l => { home(l); AIRPORTS.forEach(a => hub(l, a.id)); portHub(l); aboutPage(l); howPage(l); fleetPage(l); faqPage(l); CO.ORDER.forEach(k => companyPage(l, k)); ROUTES.forEach(([a, z]) => route(l, a, z)); PL.L.forEach(x => place(l, x)); SV.S.forEach(x => service(l, x)); prices(l); book(l); legalPages(l); blogIndex(l); POSTS.forEach(x => x[l] && blogPost(l, x)); });
GUIDES.forEach(g => LANGS.forEach(l => guide(g, l)));
mapPage();
POI.CATS.forEach(mapCategory);
notFound();
admin();
extras();
const AU = require("./audit")(OUT, { site, URL: URL_, pages, posts: ALL_POSTS, today: TODAY });
console.log("built " + pages.length + " pages into public/");
