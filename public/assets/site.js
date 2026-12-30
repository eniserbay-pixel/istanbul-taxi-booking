// Search box on every page, and the three-step booking on /book (/ru/bronirovanie).
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var fill = function (t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); };
  var params = new URLSearchParams(location.search);

  // Phone menu: the button opens the titles in a side panel; the ×, the dark background, Esc or a link closes it
  var menuBtn = $("[data-menu]");
  function menu(open) {
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () { menu(!document.body.classList.contains("menu-open")); });
    $$("[data-menu-close], #nav-links a").forEach(function (el) { el.addEventListener("click", function () { menu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });
  }

  // Today in Istanbul (UTC+3), as YYYY-MM-DD
  function today(plus) {
    return new Date(Date.now() + 3 * 3600e3 + (plus || 0) * 864e5).toISOString().slice(0, 10);
  }

  // ---- Search box ----
  $$("[data-search]").forEach(function (f) {
    var ret = $("[data-ret]", f), box = $(".ret", f), diff = $("[data-rdiff]", f), route = $(".rroute", f);
    ["date", "rdate"].forEach(function (n) { f.elements[n].min = today(); });
    // Prefill from the address on the booking page; elsewhere tomorrow at 12:00
    ["from", "to", "date", "time", "pax", "rdate", "rtime", "rfrom", "rto"].forEach(function (n) {
      var v = params.get(n);
      if (v && f.elements[n] && (n !== "from" && n !== "to" || !f.elements[n].value || window.BOOK)) f.elements[n].value = v;
    });
    // A car picked on the fleet page rides along with the search, so the booking page can mark it
    var car = params.get("car");
    if (car && /^[a-z]+$/.test(car) && !f.elements.car) { var h = document.createElement("input"); h.type = "hidden"; h.name = "car"; h.value = car; f.appendChild(h); }
    if (!f.elements.date.value) f.elements.date.value = today(1);
    if (!f.elements.time.value) f.elements.time.value = "12:00";
    if (params.get("ret") === "1") ret.checked = true;
    if (params.get("rdiff") === "1") diff.checked = true;
    function sync() {
      box.hidden = diff.parentNode.hidden = !ret.checked;
      f.elements.rdate.required = f.elements.rtime.required = ret.checked;
      if (ret.checked && !f.elements.rdate.value) f.elements.rdate.value = f.elements.date.value;
      // Different return route: its own pickup and drop-off, starting as the way back
      var own = ret.checked && diff.checked;
      route.hidden = !own;
      f.elements.rfrom.required = f.elements.rto.required = own;
      if (own && !f.elements.rfrom.value && !f.elements.rto.value) { f.elements.rfrom.value = f.elements.to.value; f.elements.rto.value = f.elements.from.value; }
    }
    ret.addEventListener("change", sync);
    diff.addEventListener("change", sync);
    sync();
    $("[data-swap]", f).addEventListener("click", function () {
      var a = f.elements.from.value;
      f.elements.from.value = f.elements.to.value;
      f.elements.to.value = a;
    });
    f.addEventListener("submit", function (e) {
      if (f.elements.from.value && f.elements.from.value === f.elements.to.value) { e.preventDefault(); f.elements.to.focus(); return; }
      var own = ret.checked && diff.checked;
      if (own && f.elements.rfrom.value && f.elements.rfrom.value === f.elements.rto.value) { e.preventDefault(); f.elements.rto.focus(); return; }
      if (!ret.checked) { f.elements.rdate.disabled = f.elements.rtime.disabled = true; }
      if (!own) { f.elements.rdiff.disabled = f.elements.rfrom.disabled = f.elements.rto.disabled = true; }
    });
  });

  // Language menu closes on a click outside it
  document.addEventListener("click", function (e) {
    $$("details.langs[open]").forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
  });
  // The language link keeps the chosen route and time on the booking page
  if (location.search) $$("a.lang").forEach(function (a) { a.href = a.getAttribute("href") + location.search; });

  // ---- Visit counter (panel: Site Analitiği, api/_lib/stats.js): one cookieless request per page view ----
  // The first page of the tab and where the visitor came from are kept for the tab and sent with a booking (Kaynak).
  var origin = null;
  (function () {
    if (navigator.webdriver || /localhost|127\.0\.0\.1/.test(location.host)) return;
    var qp = function (n) { var m = location.search.match(new RegExp("[?&]" + n + "=([^&]*)")); try { return m ? decodeURIComponent(m[1].replace(/\+/g, " ")).slice(0, 60) : ""; } catch (e) { return ""; } };
    var rh = "";
    try { rh = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) { /* no referrer */ }
    var own = rh && rh.replace(/^www\./, "") === location.hostname.replace(/^www\./, "");
    var utm = qp("utm_source");
    try {
      var b = JSON.stringify({ t: "v", p: location.pathname, r: own ? "" : rh, u: utm, l: document.documentElement.lang.slice(0, 5).toLowerCase() });
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/hit", b))) fetch("/api/hit", { method: "POST", body: b, keepalive: true });
    } catch (e) { /* counting is best effort */ }
    try {
      var ck = qp("gclid") || qp("gbraid") || qp("wbraid") ? "g" : qp("msclkid") ? "b" : qp("ttclid") ? "t" : qp("fbclid") ? "f" : "";
      if (!sessionStorage.getItem("itb-src") || utm || ck || rh && !own) sessionStorage.setItem("itb-src", JSON.stringify({ r: own ? "" : rh, u: utm, p: location.pathname, k: ck, m: qp("utm_medium"), c: qp("utm_campaign") }));
      origin = JSON.parse(sessionStorage.getItem("itb-src"));
    } catch (e) { /* storage off */ }
  })();

  // ---- City tour page: the route planner sends the picked places and details to WhatsApp (build/tour.js) ----
  $$("[data-tour]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var L = JSON.parse(f.getAttribute("data-text")), lines = [window.SITE.hi, L.intro].filter(Boolean), el = f.elements;
      var stops = $$("input[name=stop]:checked", f).map(function (c) { return c.value; });
      if (stops.length) lines.push(L.stops + ": " + stops.join(", "));
      [["other", L.other], ["dur", L.dur], ["car", L.car], ["date", L.date], ["pax", L.pax], ["pick", L.pick]].forEach(function (k) {
        var v = el[k[0]].value.trim();
        if (v) lines.push(k[1] + ": " + v);
      });
      if (window.gtag) window.gtag("event", "tour_plan_sent", { stops: stops.length });
      window.location.href = "https://wa.me/" + f.getAttribute("data-wa") + "?text=" + encodeURIComponent(lines.join("\n"));
    });
  });

  // ---- Company pages: application forms (api/apply.js, panel: Başvurular) ----
  $$("[data-apply]").forEach(function (f) {
    var msg = $("[data-msg]", f);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var miss = $$("[required]", f).filter(function (el) { return !el.value.trim(); });
      if (miss.length) { msg.innerHTML = '<p class="alert">' + esc(f.getAttribute("data-req")) + "</p>"; miss[0].focus(); return; }
      var data = {};
      $$("input, select, textarea", f).forEach(function (el) {
        if (!el.name || el.name === "hp") return;
        if (el.type === "checkbox") { if (el.checked) (data[el.name] = data[el.name] || []).push(el.value); }
        else if (el.value.trim()) data[el.name] = el.value.trim();
      });
      var btn = $("button[type=submit]", f);
      btn.disabled = true;
      fetch("/api/apply", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: f.getAttribute("data-apply"), lang: document.documentElement.lang, data: data, hp: f.elements.hp.value }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function () {
          f.innerHTML = '<div class="done full"><div class="tick">✓</div><p>' + esc(f.getAttribute("data-ok")) + "</p></div>";
          if (window.gtag) window.gtag("event", "application_sent", { form: f.getAttribute("data-apply") });
        })
        .catch(function () {
          btn.disabled = false;
          msg.innerHTML = '<p class="alert">' + esc(f.getAttribute("data-err")) + ' <a href="https://wa.me/' + window.SITE.wa + '?text=' + encodeURIComponent(window.SITE.hi || "") + '">WhatsApp</a></p>';
        });
    });
  });

  // ---- FAQ page: the search box hides the questions (and topics) that do not contain every typed word ----
  var fq = $("[data-faq-q]"), fqBox = $("[data-faq]");
  if (fq && fqBox) {
    var norm = function (s) { return s.toLocaleLowerCase(document.documentElement.lang || undefined); };
    fq.addEventListener("input", function () {
      var words = norm(fq.value).split(/\s+/).filter(Boolean), any = false;
      $$(".fq-cat", fqBox).forEach(function (c) {
        var shown = 0;
        $$("details", c).forEach(function (d) {
          var hit = words.every(function (w) { return norm(d.textContent).indexOf(w) >= 0; });
          d.hidden = !hit;
          d.open = hit && words.length > 0;
          if (hit) shown++;
        });
        c.hidden = !shown;
        if (shown) any = true;
      });
      $("[data-faq-none]", fqBox).hidden = any;
    });
  }

  // ---- Booking ----
  var root = $("[data-book]");
  if (!root || !window.BOOK) return;
  var B = window.BOOK, T = B.T, P = B.P, L = B.lang;
  var view = $("[data-view]", root);
  var zoneName = function (id) { var z = Quote.zone(P, id); return z ? z.name[L] : ""; };
  // From → to, pointing the reading direction (← on the Arabic pages)
  var ARROW = document.documentElement.dir === "rtl" ? " ← " : " → ";
  var isAirport = function (id) { var z = Quote.zone(P, id); return z && z.type === "airport"; };
  // 2026-10-28 → "28 Oct 2026" / "28 окт. 2026 г."
  var day = function (d) {
    var t = new Date(d + "T12:00:00Z");
    return isNaN(t) ? d : t.toLocaleDateString({ en: "en-GB", tr: "tr-TR", ru: "ru-RU", de: "de-DE", fr: "fr-FR", it: "it-IT", nl: "nl-NL", ar: "ar-EG-u-nu-latn" }[L] || "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  };
  var s = {
    from: params.get("from") || "", to: params.get("to") || "", date: params.get("date") || "", time: params.get("time") || "",
    pax: Math.max(1, Math.min(16, +params.get("pax") || 2)),
    ret: params.get("ret") === "1" && params.get("rdate") ? { date: params.get("rdate"), time: params.get("rtime") || "" } : null,
    car: "", bags: 0, childSeats: 0, name: "", email: "", phone: "", flight: "", pickup: (params.get("pickup") || "").slice(0, 120), dropoff: (params.get("dropoff") || "").slice(0, 120), note: "",
    retFlight: "", retPickup: "", retDropoff: "", step: 0, max: 0
  };
  // The return's route: its own one when "different return route" was ticked, otherwise the way back
  if (s.ret) {
    var own = params.get("rdiff") === "1" && params.get("rfrom") && params.get("rto") && params.get("rfrom") !== params.get("rto");
    s.ret.from = own ? params.get("rfrom") : s.to;
    s.ret.to = own ? params.get("rto") : s.from;
    s.ret.own = !!own && (s.ret.from !== s.to || s.ret.to !== s.from);
  }
  // Prices saved in the panel since the site was built; the car list is drawn again when they arrive
  fetch("/api/pricing").then(function (r) { return r.ok ? r.json() : null; }).then(function (cfg) {
    P = Quote.live(P, cfg);
    if (s.step === 0) stepCar();
  }).catch(function () { /* the built prices stay */ });
  try { var saved = JSON.parse(sessionStorage.getItem("bk:who") || "null"); if (saved) ["name", "email", "phone"].forEach(function (k) { s[k] = saved[k] || ""; }); } catch (e) { /* storage off */ }

  function q() {
    return Quote.quote(P, { from: s.from, to: s.to, car: s.car, time: s.time, ret: s.ret, childSeats: s.childSeats });
  }
  // Step tabs: every step already reached can be opened again, back or forward; nothing once the booking is sent
  function steps() {
    $$("[data-step-i]", root).forEach(function (li, i) {
      var open = s.step < 3 && i !== s.step && i <= s.max;
      li.className = (i === s.step ? "on" : i < s.step || i <= s.max && s.step < 3 ? "done" : "") + (open ? " link" : "");
      if (open) { li.setAttribute("role", "button"); li.tabIndex = 0; } else { li.removeAttribute("role"); li.removeAttribute("tabindex"); }
      if (i === s.step) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
  }
  function jump(n) {
    if (s.step >= 3 || n === s.step || n > s.max) return;
    if (s.step === 1) {
      read();
      if (n > 1 && !check()) return;
    }
    go(n);
  }
  $$("[data-step-i]", root).forEach(function (li, i) {
    li.addEventListener("click", function () { jump(i); });
    li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(i); } });
  });
  function summary() {
    return '<div class="summary"><span><b>' + esc(zoneName(s.from)) + ARROW + esc(zoneName(s.to)) + "</b></span><span>" + esc(day(s.date)) + " " + esc(s.time) +
      "</span><span>👤 " + s.pax + "</span>" + (s.ret ? "<span>↩ " + (s.ret.own ? "<b>" + esc(zoneName(s.ret.from)) + ARROW + esc(zoneName(s.ret.to)) + "</b> " : "") + esc(day(s.ret.date)) + " " + esc(s.ret.time) + "</span>" : "") + "</div>";
  }
  function wa(text) { return "https://wa.me/" + window.SITE.wa + "?text=" + encodeURIComponent(window.SITE.hi ? window.SITE.hi + "\n" + text : text); }

  function stepCar() {
    if (!s.from || !s.to || s.from === s.to || !s.date || !s.time) { view.innerHTML = '<p class="sub">' + esc(T.noRoute) + "</p>"; return; }
    if (!Quote.base(P, s.from, s.to, "sedan") || s.ret && !Quote.base(P, s.ret.from, s.ret.to, "sedan")) {
      view.innerHTML = summary() + '<p>' + esc(T.noPrice) + '</p><a class="btn btn-y" href="' + wa(zoneName(s.from) + ARROW + zoneName(s.to) + " " + s.date + " " + s.time +
        (s.ret ? " / ↩ " + zoneName(s.ret.from) + ARROW + zoneName(s.ret.to) + " " + s.ret.date + " " + s.ret.time : "")) + '">' + esc(T.whatsapp) + "</a>";
      return;
    }
    var peak = Quote.peakPct(P, s.from, s.time);
    view.innerHTML = summary() + '<div class="pick">' + B.cars.map(function (c) {
      var r = Quote.quote(P, { from: s.from, to: s.to, car: c.id, time: s.time, ret: s.ret, childSeats: 0 });
      if (!r) return "";
      var ok = Quote.fits(c, s.pax, 0);
      return '<div class="opt' + (c.popular ? " pop" : "") + (c.id === s.car ? " sel" : (!s.car && c.id === params.get("car") ? " pref" : "")) + '" aria-disabled="' + !ok + '"><img src="' + c.img + '" alt="" width="140" height="70">' +
        "<div><h3>" + esc(c.name[L]) + '</h3><p class="models small">' + esc(c.models[L]) + '</p><p class="cap small"><span>👤 ' + c.seats + "</span><span>🧳 " + c.bags + "</span></p>" +
        (ok ? "" : '<p class="small" style="color:var(--err)">' + esc(T.tooMany) + "</p>") + "</div>" +
        '<div class="price"><div><strong>€' + r.total + "</strong><small>" + esc(s.ret ? T.withReturn : T.oneWay) + (peak ? " · " + esc(T.peak) : "") + "</small></div>" +
        '<button class="btn btn-y btn-sm" type="button" data-car="' + c.id + '"' + (ok ? "" : " disabled") + ">" + esc(T.choose) + "</button></div></div>";
    }).join("") + "</div>" +
      // Back here after choosing: go on with the same car and the details already typed
      (s.car && s.max > 0 ? '<div class="actions"><span></span><button class="btn btn-y" type="button" data-next>' + esc(T.next) + "</button></div>" : "");
    $$("[data-car]", view).forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.getAttribute("data-car");
        // Another car may take fewer bags: the review needs the details checked again
        if (c !== s.car && s.max > 1) s.max = 1;
        s.car = c;
        go(1);
      });
    });
    var nx = $("[data-next]", view);
    if (nx) nx.addEventListener("click", function () { go(1); });
  }

  function field(name, label, type, opts) {
    opts = opts || {};
    var v = s[name];
    var input = type === "textarea" ? '<textarea name="' + name + '" rows="3">' + esc(v) + "</textarea>"
      : type === "select" ? '<select name="' + name + '">' + opts.options.map(function (o) { return "<option" + (+v === o ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select>"
      : '<input name="' + name + '" type="' + type + '" value="' + esc(v) + '"' + (opts.auto ? ' autocomplete="' + opts.auto + '"' : "") + (opts.req ? " required" : "") + (opts.mode ? ' inputmode="' + opts.mode + '"' : "") + ">";
    return '<label class="' + (opts.full ? "full" : "") + '">' + esc(label) + (opts.help ? ' <span class="help">' + esc(opts.help) + "</span>" : "") + input + '<span class="err" data-err="' + name + '"></span></label>';
  }

  function stepDetails() {
    var car = B.cars.filter(function (c) { return c.id === s.car; })[0];
    var range = function (n) { var a = []; for (var i = 0; i <= n; i++) a.push(i); return a; };
    view.innerHTML = summary() + '<form class="form" novalidate>' +
      field("name", T.name, "text", { req: 1, auto: "name" }) + field("phone", T.phone, "tel", { req: 1, auto: "tel", mode: "tel" }) +
      field("email", T.email, "email", { req: 1, auto: "email", full: 1 }) +
      (isAirport(s.from) ? field("flight", T.flight, "text", { help: T.flightHelp, req: 1 }) : field("pickup", T.pickup, "text", { req: 1 })) +
      (isAirport(s.to) ? "" : field("dropoff", T.dropoff, "text", { req: 1 })) +
      field("bags", T.bags, "select", { options: range(car.bags) }) +
      field("childSeats", fill(T.seats, { seat: P.rules.childSeat }), "select", { options: range(4) }) +
      (s.ret ? '<fieldset><legend>↩ ' + (s.ret.own ? esc(zoneName(s.ret.from)) + ARROW + esc(zoneName(s.ret.to)) + " · " : "") + esc(day(s.ret.date)) + " " + esc(s.ret.time) + "</legend>" +
        (isAirport(s.ret.from) ? field("retFlight", T.retFlight, "text") : field("retPickup", T.retPickup, "text", { req: 1, full: 1 })) +
        // On its own route the return needs its own drop-off; on the way back it ends at the outbound pickup
        (s.ret.own && !isAirport(s.ret.to) ? field("retDropoff", T.retDropoff, "text", { req: 1, full: 1 }) : "") + "</fieldset>" : "") +
      field("note", T.note, "textarea", { full: 1 }) +
      '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '</form><div class="actions"><button class="btn btn-o" type="button" data-back>' + esc(T.back) + '</button><button class="btn btn-y" type="button" data-next>' + esc(T.next) + "</button></div>";
    if (s.bags > car.bags) s.bags = car.bags;
    if (!s.dropoff && !isAirport(s.to)) s.dropoff = "";
    $("[data-back]", view).addEventListener("click", function () { read(); go(0); });
    $("[data-next]", view).addEventListener("click", function () { read(); if (check()) go(2); });
  }
  function read() {
    var f = $("form", view);
    if (!f) return;
    ["name", "phone", "email", "flight", "pickup", "dropoff", "note", "retFlight", "retPickup", "retDropoff", "website"].forEach(function (k) { if (f.elements[k]) s[k] = f.elements[k].value.trim(); });
    ["bags", "childSeats"].forEach(function (k) { if (f.elements[k]) s[k] = +f.elements[k].value; });
  }
  function check() {
    var f = $("form", view), first = null;
    $$("[data-err]", f).forEach(function (e) { e.textContent = ""; });
    $$(".bad", f).forEach(function (e) { e.classList.remove("bad"); });
    function bad(name, msg) {
      var el = f.elements[name];
      el.classList.add("bad");
      $('[data-err="' + name + '"]', f).textContent = msg;
      first = first || el;
    }
    $$("[required]", f).forEach(function (el) { if (!el.value.trim()) bad(el.name, T.required); });
    if (s.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email)) bad("email", T.invalidEmail);
    if (s.phone && !/^\+?[0-9 ()-]{7,20}$/.test(s.phone)) bad("phone", T.invalidPhone);
    if (first) first.focus();
    return !first;
  }

  function stepReview() {
    var r = q(), fee = P.rules.cardFeePct || 0, car = B.cars.filter(function (c) { return c.id === s.car; })[0];
    var rows = [
      [zoneName(s.from) + ARROW + zoneName(s.to), day(s.date) + " " + s.time + (s.flight ? " · " + s.flight : "") + (s.pickup ? " · " + s.pickup : "")],
      s.dropoff ? [T.dropoff, s.dropoff] : null,
      s.ret ? ["↩ " + zoneName(s.ret.from) + ARROW + zoneName(s.ret.to), day(s.ret.date) + " " + s.ret.time + (s.retFlight ? " · " + s.retFlight : "") + (s.retPickup ? " · " + s.retPickup : "")] : null,
      s.ret && s.ret.own && s.retDropoff ? [T.retDropoff, s.retDropoff] : null,
      [car.name[L], "👤 " + s.pax + " · 🧳 " + s.bags],
      s.childSeats ? [T.seatsLine, s.childSeats + " × €" + P.rules.childSeat + (s.ret ? " × 2" : "")] : null,
      [T.name, s.name + " · " + s.phone + " · " + s.email],
      s.note ? [T.note, s.note] : null
    ].filter(Boolean);
    view.innerHTML = "<h2>" + esc(T.review) + '</h2><table class="review">' + rows.map(function (x) { return "<tr><td>" + esc(x[0]) + "</td><td>" + esc(x[1]) + "</td></tr>"; }).join("") +
      '<tr class="total"><td data-tl>' + esc(T.total) + "</td><td data-tv>€" + r.total + "</td></tr></table>" +
      '<fieldset class="paym"><legend>' + esc(T.payH) + "</legend>" +
      '<label class="payo"><input type="radio" name="payment" value="nakit"' + (s.payment !== "kart" ? " checked" : "") + "><span><strong>" + esc(T.cash) + "</strong><small>" + esc(T.cashP) + "</small></span></label>" +
      '<label class="payo"><input type="radio" name="payment" value="kart"' + (s.payment === "kart" ? " checked" : "") + "><span><strong>" + esc(fill(T.card, { fee: fee })) + "</strong><small>" + esc(fill(T.cardP, { fee: fee })) + "</small></span></label></fieldset>" +
      '<label class="check"><input type="checkbox" data-terms> <span>' + B.terms + "</span></label>" +
      '<div data-msg></div><div class="actions"><button class="btn btn-o" type="button" data-back>' + esc(T.back) + '</button><button class="btn btn-y" type="button" data-send>' + esc(T.send) + "</button></div>";
    // The card adds its fee to the total shown; the server adds the same fee
    function total() {
      var card = s.payment === "kart";
      $("[data-tl]", view).textContent = card ? fill(T.cardTotal, { fee: fee }) : T.total;
      $("[data-tv]", view).textContent = "€" + (card ? Quote.withCard(P, r.total).toFixed(2) : r.total);
    }
    $$('input[name="payment"]', view).forEach(function (el) { el.addEventListener("change", function () { s.payment = el.value; total(); }); });
    total();
    $("[data-back]", view).addEventListener("click", function () { go(1); });
    $("[data-send]", view).addEventListener("click", sendIt);
  }

  function ref() {
    var c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = "";
    var rnd = new Uint32Array(4);
    (window.crypto || window.msCrypto).getRandomValues(rnd);
    for (var i = 0; i < 4; i++) out += c[rnd[i] % c.length];
    return "IAT-" + today().replace(/-/g, "").slice(2) + "-" + out;
  }

  function sendIt() {
    var btn = $("[data-send]", view), msg = $("[data-msg]", view);
    msg.innerHTML = "";
    if (!$("[data-terms]", view).checked) { msg.innerHTML = '<p class="alert">' + esc(T.accept) + "</p>"; return; }
    s.ref = s.ref || ref();
    btn.disabled = true;
    var payload = {
      ref: s.ref, lang: L, from: s.from, to: s.to, car: s.car, date: s.date, time: s.time, flight: s.flight, pickup: s.pickup, dropoff: s.dropoff,
      pax: s.pax, bags: s.bags, childSeats: s.childSeats, name: s.name, phone: s.phone, email: s.email, note: s.note, website: s.website, payment: s.payment === "kart" ? "kart" : "nakit",
      ret: s.ret ? { date: s.ret.date, time: s.ret.time, flight: s.retFlight, pickup: s.retPickup,
        from: s.ret.from, to: s.ret.to, dropoff: s.ret.own ? s.retDropoff : "" } : null, origin: origin
    };
    fetch("/api/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok || !x.j.ok) throw new Error(x.j && x.j.error);
        try { sessionStorage.setItem("bk:who", JSON.stringify({ name: s.name, email: s.email, phone: s.phone })); } catch (e) { /* storage off */ }
        if (window.gtag) window.gtag("event", "booking_complete", { value: s.payment === "kart" ? Quote.withCard(P, q().total) : q().total, currency: P.currency });
        s.step = 3;
        steps();
        view.innerHTML = '<div class="done"><div class="tick">✓</div><h2>' + esc(T.doneH) + "</h2><p>" + fill(T.doneP, { ref: esc(s.ref), email: esc(s.email) }) + (s.payment === "kart" ? esc(T.cardDone) : "") + "</p></div>";
        root.scrollIntoView({ behavior: "smooth" });
      })
      .catch(function () {
        btn.disabled = false;
        msg.innerHTML = '<p class="alert">' + esc(T.error) + ' <a href="' + wa(s.ref + " " + zoneName(s.from) + ARROW + zoneName(s.to) + " " + s.date + " " + s.time) + '">' + esc(T.whatsapp) + "</a></p>";
      });
  }

  // Each step is an entry in the browser history, so the phone's back and forward buttons move between steps
  function go(n, fromHistory) {
    if (n > 0 && !s.car) n = 0;
    s.step = n;
    s.max = Math.max(s.max, n);
    steps();
    [stepCar, stepDetails, stepReview][n]();
    if (fromHistory !== true) {
      try { history[fromHistory === "first" ? "replaceState" : "pushState"]({ bk: n }, ""); } catch (e) { /* history off */ }
    }
    if (fromHistory !== "first") root.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  window.addEventListener("popstate", function (e) {
    var n = e.state && typeof e.state.bk === "number" ? e.state.bk : 0;
    if (s.step >= 3) return;
    if (s.step === 1) {
      read();
      // Forward past details that were changed to something invalid: stay and show what to fix
      if (n === 2 && !check()) { try { history.replaceState({ bk: 1 }, ""); } catch (x) { /* history off */ } return; }
    }
    go(Math.min(n, s.max), true);
  });
  go(0, "first");
})();
