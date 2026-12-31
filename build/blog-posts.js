// Blog posts from November 2026 on: written in English, German, Russian and Arabic only (the owner's choice).
// A post shows in a language only when it has that language; the language menu sends the other languages to their blog page.
// Prices and distances come from data/pricing.json (one way, per car), links from the same path functions build/build.js uses.
const P = require("../data/pricing.json");
const Q = require("../public/assets/quote.js");
const site = require("../data/site.json");
const I = require("./i18n");
const LANGS = ["en", "de", "ru", "ar"];
const paths = l => I[l] ? I[l].paths : require("./lang/" + l).ui.paths;
const pr = (a, z, c) => Q.base(P, a, z, c || "sedan");
const km = (a, z) => (P.dist[a] && P.dist[a][z]) || (P.dist[z] && P.dist[z][a]);
const slug = z => Q.zone(P, z).slug;
const L = Object.fromEntries(LANGS.map(l => {
  const p = paths(l), r = (a, z) => p.route(a, slug(z));
  return [l, { ist: p.IST, saw: p.SAW, prices: p.prices, book: p.book, sult: r("IST", "sultanahmet"), taksim: r("IST", "taksim"), kadikoy: r("SAW", "kadikoy") }];
}));
const E = {
  sult: pr("IST", "sultanahmet"), taksim: pr("IST", "taksim"), kadikoy: pr("SAW", "kadikoy"),
  sultVan: pr("IST", "sultanahmet", "minivan"), sultVip: pr("IST", "sultanahmet", "vclass"), sultBus: pr("IST", "sultanahmet", "minibus"),
  wait: P.rules.freeWaitMin, seat: P.rules.childSeat
};
const MEET = site.meet.IST;
const K = { sult: km("IST", "sultanahmet"), taksim: km("IST", "taksim") };

// Price table from Istanbul Airport to every district: one row per zone, cheapest first, built from the same prices as the site.
const ZAR = { IST: "مطار إسطنبول", SAW: "مطار صبيحة كوكجن", taksim: "تقسيم", sultanahmet: "السلطان أحمد", karakoy: "كاراكوي", galataport: "ميناء غلطة بورت", besiktas: "بشيكتاش", sisli: "شيشلي", sariyer: "ساريير", bakirkoy: "باكركوي", beylikduzu: "بيليكدوزو", kadikoy: "قاضي كوي", uskudar: "أسكدار", atasehir: "أتاشهير" };
const ISTZ = Object.keys(P.dist.IST || {}).filter(z => pr("IST", z));
const zName = (l, z) => l === "ar" ? (ZAR[z] || z) : (Q.zone(P, z).short || {})[l] || (Q.zone(P, z).short || {}).en || z;
const eur = v => v ? "€" + v : "–";
// airTable: the same table for either airport; the other airport's row links to the airport-to-airport page.
const AIRZ = a => [...Object.keys(P.dist[a] || {}), ...Object.keys(P.dist).filter(b => b !== a && P.dist[b][a])].filter((z, i, x) => x.indexOf(z) === i && pr(a, z));
const airTable = (a, l, H) => `<table><thead><tr><th>${H[0]}</th><th>km</th><th>${H[1]}</th><th>${H[2]}</th><th>${H[3]}</th><th>${H[4]}</th></tr></thead><tbody>
${AIRZ(a).sort((x, y) => pr(a, x) - pr(a, y) || km(a, x)[0] - km(a, y)[0]).map(z => `<tr><td><a href="${z === "SAW" || z === "IST" ? paths(l).airportPair : paths(l).route(a, slug(z))}">${zName(l, z)}</a></td><td>${km(a, z)[0]}</td><td>${km(a, z)[1]}</td><td>${eur(pr(a, z))}</td><td>${eur(pr(a, z, "minivan"))}</td><td>${eur(pr(a, z, "vclass"))}</td></tr>`).join("\n")}
</tbody></table>`;
const istTable = (l, H) => airTable("IST", l, H);
const lo = Math.min(...ISTZ.map(z => pr("IST", z))), hi = Math.max(...ISTZ.filter(z => z !== "SAW").map(z => pr("IST", z)));
const PK = (P.rules.peak && P.rules.peak.IST && P.rules.peak.IST.pct > 0) ? P.rules.peak.IST : null;
// Sabiha Gökçen prices post
const SAWZ = AIRZ("SAW").filter(z => z !== "IST");
const slo = Math.min(...SAWZ.map(z => pr("SAW", z))), shi = Math.max(...SAWZ.map(z => pr("SAW", z)));
const SPK = (P.rules.peak && P.rules.peak.SAW && P.rules.peak.SAW.pct > 0) ? P.rules.peak.SAW : null;
const SMEET = { en: site.meet.SAW.en, de: site.meet.SAW.de, ru: site.meet.SAW.ru, ar: "ينتظرك السائق أمام مخرج صالة الوصول في المبنى الدولي ومعه لوحة باسمك." };
// New Year post: the hourly chauffeur page (no Arabic version) and the Beşiktaş route
const HR = (() => { const h = (require("./services").S || require("./services")).find(x => x.id === "hourly"); return Object.fromEntries(["en", "de", "ru"].map(l => [l, h[l].path])); })();
const BES = Object.fromEntries(LANGS.map(l => [l, paths(l).route("IST", slug("besiktas"))]));
E.besiktas = pr("IST", "besiktas"); E.taksimVan = pr("IST", "taksim", "minivan"); E.karakoy = pr("IST", "karakoy");

module.exports = [
  {
    id: "transfer-companies",
    date: "2027-01-05",
    en: {
      slug: "best-istanbul-airport-transfer-companies-compared",
      title: "Best Istanbul Airport Transfer Companies Compared",
      desc: `How to compare Istanbul airport transfer companies: local firms, booking platforms, hotel cars and taxis side by side, with a checklist and fixed prices from €${E.taksim}.`,
      lead: "Search for an Istanbul airport transfer and you get dozens of companies, platforms and hotel offers, all promising a driver with a name sign. They are not all the same kind of service. Here is how the options differ and what to check before you pay anyone.",
      body: `<h2>The short answer</h2>
<p>The best choice for most travellers is a <strong>licensed local transfer company</strong> that shows a fixed price per car, includes tolls, tracks your flight and meets you inside the terminal. Booking platforms can be fine too, but they usually pass your booking to a local company, so you are one step away from the people who drive you. Whatever you book, check the five points in the checklist below.</p>
<h2>The five kinds of airport transfer in Istanbul</h2>
<ul>
<li><strong>Local transfer company:</strong> owns or runs its own cars and drivers, sets its own prices and answers your messages directly. Look for a TÜRSAB (Association of Turkish Travel Agencies) licence number on the website.</li>
<li><strong>Booking platform:</strong> a website or app that sells transfers in many cities and hands each booking to a local partner. Easy to compare, but changes and problems go through a middleman.</li>
<li><strong>Hotel transfer:</strong> arranged by your hotel, usually with a partner company. Convenient, but often priced higher and only to that hotel.</li>
<li><strong>Taxi rank or taxi app:</strong> a metered yellow, turquoise or black taxi. No booking needed, but the price depends on traffic, and there can be a queue after a wave of flights.</li>
<li><strong>Havaist bus or metro:</strong> the cheapest way, good with light luggage, but with changes and a walk to your hotel.</li>
</ul>
{widget}
<h2>Side by side</h2>
<table>
<thead><tr><th></th><th>Local transfer company</th><th>Booking platform</th><th>Taxi</th></tr></thead>
<tbody>
<tr><td>Price</td><td>Fixed per car, known in advance</td><td>Fixed, includes the platform's margin</td><td>Meter, changes with traffic</td></tr>
<tr><td>Who you talk to</td><td>The company that drives you</td><td>The platform, then a partner</td><td>The driver</td></tr>
<tr><td>Meeting point</td><td>Inside the arrivals hall with a name sign</td><td>Depends on the partner</td><td>Taxi rank outside</td></tr>
<tr><td>Flight delays</td><td>Tracked, waiting time included</td><td>Usually tracked</td><td>Not relevant, you queue when you land</td></tr>
<tr><td>Big groups and luggage</td><td>Minivan, V-Class or minibus</td><td>Depends on the partner</td><td>Often two taxis</td></tr>
</tbody>
</table>
<h2>Checklist: five things to check before you book</h2>
<ol>
<li><strong>A licence you can check.</strong> A real Istanbul transfer company shows its TÜRSAB licence number and a company name, not only a phone number.</li>
<li><strong>A fixed price per car, with tolls.</strong> The price should be for the car, not per person, and include bridge and motorway tolls and airport parking.</li>
<li><strong>Meeting inside the terminal and free waiting.</strong> Ask where the driver waits and how long waiting is free if your flight is late.</li>
<li><strong>The right car for your group.</strong> Three people with large suitcases already fill a sedan. Check the seats and the number of suitcases for each car.</li>
<li><strong>Clear cancellation and payment terms.</strong> Free cancellation should be stated in hours, and you should know before you travel whether you pay in cash or by card and in which currency.</li>
</ol>
<h2>Red flags</h2>
<ul>
<li>A price far below everyone else, with "extras" added later for luggage, night time or waiting.</li>
<li>No company name, no licence and no address, only a WhatsApp number.</li>
<li>A driver who meets you outside the terminal or asks you to walk to a car park.</li>
<li>A request to pay the full price in advance to a personal account.</li>
</ul>
<h2>How {brand} compares</h2>
<p>{brand} is a TÜRSAB-licensed Istanbul transfer company. You see the fixed price per car before you book: from <a href="${L.en.ist}">Istanbul Airport</a> to <a href="${L.en.taksim}">Taksim €${E.taksim}</a> or <a href="${L.en.sult}">Sultanahmet €${E.sult}</a>, and from <a href="${L.en.saw}">Sabiha Gökçen</a> to <a href="${L.en.kadikoy}">Kadıköy €${E.kadikoy}</a> in a sedan for up to 3 people. A minivan for up to 6 costs €${E.taksimVan} to Taksim. Tolls are included, your driver tracks your flight and waits in the arrivals hall with your name, and the first ${E.wait} minutes after landing are free. Cancellation is free up to 24 hours before pickup.</p>
<p>Booking takes about a minute and needs no deposit. You pay the driver in cash (EUR, USD or TRY), or choose card: we send you a payment link after confirming, charged in Turkish lira with a 5% card fee.</p>
{widget}`
    },
    de: {
      slug: "beste-istanbul-flughafentransfer-anbieter-im-vergleich",
      title: "Die besten Flughafentransfer-Anbieter in Istanbul im Vergleich",
      desc: `Flughafentransfer in Istanbul vergleichen: lokale Firmen, Buchungsportale, Hoteltransfers und Taxis im Überblick, mit Checkliste und Festpreisen ab ${E.taksim} €.`,
      lead: "Wer einen Flughafentransfer in Istanbul sucht, findet Dutzende Firmen, Portale und Hotelangebote, die alle einen Fahrer mit Namensschild versprechen. Es ist aber nicht überall dieselbe Art von Service. So unterscheiden sich die Angebote, und das sollten Sie prüfen, bevor Sie bezahlen.",
      body: `<h2>Die kurze Antwort</h2>
<p>Für die meisten Reisenden ist ein <strong>lizenziertes lokales Transferunternehmen</strong> die beste Wahl: mit Festpreis pro Fahrzeug, inklusive Maut, Flugverfolgung und Abholung im Terminal. Buchungsportale können auch passen, geben Ihre Buchung aber meist an eine lokale Firma weiter. Sie sind dann einen Schritt von den Menschen entfernt, die Sie fahren. Prüfen Sie in jedem Fall die fünf Punkte der Checkliste unten.</p>
<h2>Die fünf Arten von Flughafentransfer in Istanbul</h2>
<ul>
<li><strong>Lokales Transferunternehmen:</strong> hat eigene Fahrzeuge und Fahrer, legt die Preise selbst fest und antwortet Ihnen direkt. Achten Sie auf eine TÜRSAB-Lizenznummer (Verband türkischer Reisebüros) auf der Website.</li>
<li><strong>Buchungsportal:</strong> verkauft Transfers in vielen Städten und gibt jede Buchung an einen lokalen Partner weiter. Bequem zum Vergleichen, aber Änderungen und Probleme laufen über einen Vermittler.</li>
<li><strong>Hoteltransfer:</strong> vom Hotel organisiert, meist mit einer Partnerfirma. Bequem, aber oft teurer und nur zu diesem Hotel.</li>
<li><strong>Taxistand oder Taxi-App:</strong> ein gelbes, türkisfarbenes oder schwarzes Taxi mit Taxameter. Keine Buchung nötig, aber der Preis hängt vom Verkehr ab, und nach vielen Landungen gibt es oft eine Schlange.</li>
<li><strong>Havaist-Bus oder Metro:</strong> am günstigsten und gut mit wenig Gepäck, aber mit Umstiegen und einem Fußweg zum Hotel.</li>
</ul>
{widget}
<h2>Im direkten Vergleich</h2>
<table>
<thead><tr><th></th><th>Lokales Transferunternehmen</th><th>Buchungsportal</th><th>Taxi</th></tr></thead>
<tbody>
<tr><td>Preis</td><td>Fest pro Fahrzeug, vorab bekannt</td><td>Fest, inklusive Marge des Portals</td><td>Taxameter, abhängig vom Verkehr</td></tr>
<tr><td>Ansprechpartner</td><td>Die Firma, die Sie fährt</td><td>Das Portal, dann ein Partner</td><td>Der Fahrer</td></tr>
<tr><td>Treffpunkt</td><td>In der Ankunftshalle mit Namensschild</td><td>Je nach Partner</td><td>Taxistand draußen</td></tr>
<tr><td>Flugverspätung</td><td>Wird verfolgt, Wartezeit inklusive</td><td>Meist verfolgt</td><td>Egal, Sie stehen nach der Landung an</td></tr>
<tr><td>Gruppen und Gepäck</td><td>Minivan, V-Klasse oder Kleinbus</td><td>Je nach Partner</td><td>Oft zwei Taxis</td></tr>
</tbody>
</table>
<h2>Checkliste: fünf Punkte vor der Buchung</h2>
<ol>
<li><strong>Eine prüfbare Lizenz.</strong> Ein echtes Istanbuler Transferunternehmen nennt seine TÜRSAB-Lizenznummer und einen Firmennamen, nicht nur eine Telefonnummer.</li>
<li><strong>Festpreis pro Fahrzeug, mit Maut.</strong> Der Preis gilt für das Auto, nicht pro Person, und enthält Brücken- und Autobahnmaut sowie Parkgebühren am Flughafen.</li>
<li><strong>Treffpunkt im Terminal und kostenlose Wartezeit.</strong> Fragen Sie, wo der Fahrer wartet und wie lange das Warten bei Verspätung kostenlos ist.</li>
<li><strong>Das passende Fahrzeug.</strong> Drei Personen mit großen Koffern füllen schon eine Limousine. Prüfen Sie Sitze und Kofferzahl für jedes Fahrzeug.</li>
<li><strong>Klare Storno- und Zahlungsbedingungen.</strong> Die kostenlose Stornierung sollte in Stunden angegeben sein, und Sie sollten vorher wissen, ob Sie bar oder mit Karte und in welcher Währung zahlen.</li>
</ol>
<h2>Warnsignale</h2>
<ul>
<li>Ein Preis weit unter allen anderen, zu dem später „Extras“ für Gepäck, Nacht oder Wartezeit kommen.</li>
<li>Kein Firmenname, keine Lizenz, keine Adresse, nur eine WhatsApp-Nummer.</li>
<li>Ein Fahrer, der Sie vor dem Terminal trifft oder zu einem Parkplatz schickt.</li>
<li>Die Bitte, den vollen Preis vorab auf ein Privatkonto zu überweisen.</li>
</ul>
<h2>Wie {brand} abschneidet</h2>
<p>{brand} ist ein TÜRSAB-lizenziertes Transferunternehmen in Istanbul. Sie sehen den Festpreis pro Fahrzeug vor der Buchung: vom <a href="${L.de.ist}">Flughafen Istanbul</a> nach <a href="${L.de.taksim}">Taksim ${E.taksim} €</a> oder <a href="${L.de.sult}">Sultanahmet ${E.sult} €</a>, vom <a href="${L.de.saw}">Flughafen Sabiha Gökçen</a> nach <a href="${L.de.kadikoy}">Kadıköy ${E.kadikoy} €</a>, in der Limousine für bis zu 3 Personen. Ein Minivan für bis zu 6 Personen kostet ${E.taksimVan} € nach Taksim. Maut ist inklusive, Ihr Fahrer verfolgt Ihren Flug und wartet mit Namensschild in der Ankunftshalle, und die ersten ${E.wait} Minuten nach der Landung sind kostenlos. Bis 24 Stunden vor der Abholung stornieren Sie kostenlos.</p>
<p>Die Buchung dauert etwa eine Minute, ohne Anzahlung. Sie zahlen bar beim Fahrer (EUR, USD oder TRY) oder wählen Karte: Nach der Bestätigung senden wir einen Zahlungslink, belastet in türkischer Lira mit 5 % Kartengebühr.</p>
{widget}`
    },
    ru: {
      slug: "luchshie-transfernye-kompanii-aeroporta-stambula-sravnenie",
      title: "Лучшие трансферные компании аэропорта Стамбула: сравнение",
      desc: `Как сравнить трансфер из аэропорта Стамбула: местные компании, сайты-агрегаторы, отельные машины и такси, чек-лист и фиксированные цены от ${E.taksim} €.`,
      lead: "Если искать трансфер из аэропорта Стамбула, найдутся десятки компаний, агрегаторов и отельных предложений, и все обещают водителя с табличкой. Но это разные виды услуги. Вот чем они отличаются и что проверить, прежде чем платить.",
      body: `<h2>Коротко</h2>
<p>Для большинства путешественников лучший выбор — <strong>лицензированная местная трансферная компания</strong>: фиксированная цена за машину, платные дороги включены, отслеживание рейса и встреча внутри терминала. Агрегаторы тоже подходят, но обычно передают заказ местной компании, и вы оказываетесь на шаг дальше от тех, кто вас везёт. Что бы вы ни выбрали, проверьте пять пунктов из чек-листа ниже.</p>
<h2>Пять видов трансфера из аэропорта Стамбула</h2>
<ul>
<li><strong>Местная трансферная компания:</strong> свои машины и водители, свои цены, отвечает вам напрямую. Ищите на сайте номер лицензии TÜRSAB (Ассоциация турецких турагентств).</li>
<li><strong>Агрегатор:</strong> сайт или приложение, которое продаёт трансферы во многих городах и передаёт заказ местному партнёру. Удобно сравнивать, но изменения и проблемы идут через посредника.</li>
<li><strong>Трансфер от отеля:</strong> организует отель, обычно через партнёрскую компанию. Удобно, но часто дороже и только до этого отеля.</li>
<li><strong>Стоянка такси или приложение:</strong> жёлтое, бирюзовое или чёрное такси по счётчику. Бронировать не нужно, но цена зависит от пробок, а после волны рейсов бывает очередь.</li>
<li><strong>Автобус Havaist или метро:</strong> самый дешёвый вариант для лёгкого багажа, но с пересадками и пешком до отеля.</li>
</ul>
{widget}
<h2>Сравнение</h2>
<table>
<thead><tr><th></th><th>Местная компания</th><th>Агрегатор</th><th>Такси</th></tr></thead>
<tbody>
<tr><td>Цена</td><td>Фиксированная за машину, известна заранее</td><td>Фиксированная, с наценкой агрегатора</td><td>По счётчику, зависит от пробок</td></tr>
<tr><td>С кем вы общаетесь</td><td>С компанией, которая вас везёт</td><td>С агрегатором, потом с партнёром</td><td>С водителем</td></tr>
<tr><td>Место встречи</td><td>В зале прилёта с табличкой</td><td>Зависит от партнёра</td><td>Стоянка такси снаружи</td></tr>
<tr><td>Задержка рейса</td><td>Отслеживается, ожидание включено</td><td>Обычно отслеживается</td><td>Неважно, вы встаёте в очередь</td></tr>
<tr><td>Группы и багаж</td><td>Минивэн, V-Class или микроавтобус</td><td>Зависит от партнёра</td><td>Часто два такси</td></tr>
</tbody>
</table>
<h2>Чек-лист: пять пунктов перед бронированием</h2>
<ol>
<li><strong>Лицензия, которую можно проверить.</strong> Настоящая стамбульская компания указывает номер лицензии TÜRSAB и название фирмы, а не только телефон.</li>
<li><strong>Фиксированная цена за машину с платными дорогами.</strong> Цена за автомобиль, а не за человека, и включает мосты, платные трассы и парковку в аэропорту.</li>
<li><strong>Встреча в терминале и бесплатное ожидание.</strong> Спросите, где ждёт водитель и сколько ожидание бесплатно при задержке рейса.</li>
<li><strong>Подходящая машина.</strong> Трое с большими чемоданами уже заполняют седан. Проверьте число мест и чемоданов для каждой машины.</li>
<li><strong>Понятные условия отмены и оплаты.</strong> Бесплатная отмена должна быть указана в часах, а заранее должно быть ясно, платите вы наличными или картой и в какой валюте.</li>
</ol>
<h2>Тревожные признаки</h2>
<ul>
<li>Цена намного ниже, чем у всех, а потом «доплаты» за багаж, ночь или ожидание.</li>
<li>Нет названия компании, лицензии и адреса, только номер WhatsApp.</li>
<li>Водитель встречает вас снаружи терминала или просит идти на парковку.</li>
<li>Просьба заранее перевести всю сумму на личный счёт.</li>
</ul>
<h2>Как выглядит {brand} на этом фоне</h2>
<p>{brand} — трансферная компания в Стамбуле с лицензией TÜRSAB. Фиксированную цену за машину вы видите до бронирования: из <a href="${L.ru.ist}">аэропорта Стамбула</a> в <a href="${L.ru.taksim}">Таксим ${E.taksim} €</a> или <a href="${L.ru.sult}">Султанахмет ${E.sult} €</a>, из <a href="${L.ru.saw}">Сабихи Гёкчен</a> в <a href="${L.ru.kadikoy}">Кадыкёй ${E.kadikoy} €</a> на седане до 3 человек. Минивэн до 6 человек до Таксима стоит ${E.taksimVan} €. Платные дороги включены, водитель следит за рейсом и ждёт в зале прилёта с табличкой, первые ${E.wait} минут после посадки бесплатно. Отмена бесплатна до 24 часов до подачи.</p>
<p>Бронирование занимает около минуты, без предоплаты. Вы платите водителю наличными (EUR, USD или TRY) или выбираете карту: после подтверждения мы пришлём ссылку на оплату в турецких лирах с комиссией 5%.</p>
{widget}`
    },
    ar: {
      slug: "afdal-sharikat-alnaql-min-matar-istanbul-muqarana",
      title: "أفضل شركات النقل من مطار إسطنبول: مقارنة",
      desc: `كيف تقارن بين خدمات النقل من مطار إسطنبول: الشركات المحلية ومواقع الحجز وسيارات الفنادق وسيارات الأجرة، مع قائمة تحقق وأسعار ثابتة من ${E.taksim} يورو.`,
      lead: "عندما تبحث عن نقل من مطار إسطنبول تجد عشرات الشركات والمواقع وعروض الفنادق، وكلها تعد بسائق يحمل لافتة باسمك. لكنها ليست الخدمة نفسها. إليك الفرق بينها وما يجب التحقق منه قبل أن تدفع.",
      body: `<h2>الإجابة المختصرة</h2>
<p>الخيار الأفضل لمعظم المسافرين هو <strong>شركة نقل محلية مرخّصة</strong> تعرض سعراً ثابتاً للسيارة يشمل رسوم الطرق، وتتابع رحلتك، وتستقبلك داخل صالة الوصول. مواقع الحجز قد تكون مناسبة أيضاً، لكنها غالباً تحوّل حجزك إلى شركة محلية، فتكون على بُعد خطوة من الأشخاص الذين يقلّونك. أياً كان اختيارك، تحقّق من النقاط الخمس في القائمة أدناه.</p>
<h2>خمسة أنواع من النقل من المطار في إسطنبول</h2>
<ul>
<li><strong>شركة نقل محلية:</strong> لديها سياراتها وسائقوها، وتحدد أسعارها بنفسها وترد عليك مباشرة. ابحث عن رقم ترخيص TÜRSAB (اتحاد وكالات السفر التركية) على موقعها.</li>
<li><strong>موقع حجز:</strong> موقع أو تطبيق يبيع النقل في مدن كثيرة ويحوّل كل حجز إلى شريك محلي. سهل للمقارنة، لكن التعديلات والمشكلات تمر عبر وسيط.</li>
<li><strong>نقل الفندق:</strong> يرتبه فندقك عادة مع شركة شريكة. مريح، لكنه غالباً أغلى وإلى ذلك الفندق فقط.</li>
<li><strong>موقف سيارات الأجرة أو التطبيق:</strong> سيارة أجرة صفراء أو فيروزية أو سوداء بالعداد. لا تحتاج إلى حجز، لكن السعر يتغير مع الزحام، وقد يكون هناك طابور بعد وصول عدة رحلات.</li>
<li><strong>حافلة هافايست أو المترو:</strong> الأرخص ومناسبة للأمتعة الخفيفة، لكن مع تبديل ومشي إلى الفندق.</li>
</ul>
{widget}
<h2>مقارنة جنباً إلى جنب</h2>
<table>
<thead><tr><th></th><th>شركة نقل محلية</th><th>موقع حجز</th><th>سيارة أجرة</th></tr></thead>
<tbody>
<tr><td>السعر</td><td>ثابت للسيارة ومعروف مسبقاً</td><td>ثابت ويشمل هامش الموقع</td><td>بالعداد ويتغير مع الزحام</td></tr>
<tr><td>من تتواصل معه</td><td>الشركة التي تقلّك</td><td>الموقع ثم الشريك</td><td>السائق</td></tr>
<tr><td>مكان اللقاء</td><td>داخل صالة الوصول مع لافتة باسمك</td><td>حسب الشريك</td><td>موقف سيارات الأجرة في الخارج</td></tr>
<tr><td>تأخر الرحلة</td><td>تتم متابعتها والانتظار مشمول</td><td>تتم متابعتها عادة</td><td>لا يهم، تقف في الطابور عند الوصول</td></tr>
<tr><td>المجموعات والأمتعة</td><td>ميني فان أو V-Class أو ميني باص</td><td>حسب الشريك</td><td>غالباً سيارتا أجرة</td></tr>
</tbody>
</table>
<h2>قائمة تحقق: خمس نقاط قبل الحجز</h2>
<ol>
<li><strong>ترخيص يمكن التحقق منه.</strong> شركة النقل الحقيقية في إسطنبول تعرض رقم ترخيص TÜRSAB واسم الشركة، لا رقم هاتف فقط.</li>
<li><strong>سعر ثابت للسيارة يشمل الرسوم.</strong> السعر للسيارة لا للشخص، ويشمل رسوم الجسور والطرق السريعة وموقف المطار.</li>
<li><strong>اللقاء داخل الصالة وانتظار مجاني.</strong> اسأل أين ينتظر السائق وكم دقيقة يكون الانتظار مجانياً إذا تأخرت رحلتك.</li>
<li><strong>السيارة المناسبة لمجموعتك.</strong> ثلاثة أشخاص بحقائب كبيرة يملؤون سيارة سيدان. تحقّق من عدد المقاعد والحقائب لكل سيارة.</li>
<li><strong>شروط واضحة للإلغاء والدفع.</strong> يجب أن يُذكر الإلغاء المجاني بالساعات، وأن تعرف قبل السفر هل تدفع نقداً أم بالبطاقة وبأي عملة.</li>
</ol>
<h2>علامات تحذير</h2>
<ul>
<li>سعر أقل بكثير من الجميع، ثم «إضافات» لاحقاً للأمتعة أو الليل أو الانتظار.</li>
<li>لا اسم شركة ولا ترخيص ولا عنوان، فقط رقم واتساب.</li>
<li>سائق يقابلك خارج المبنى أو يطلب منك المشي إلى موقف سيارات.</li>
<li>طلب دفع المبلغ كاملاً مسبقاً إلى حساب شخصي.</li>
</ul>
<h2>كيف تقارن {brand}</h2>
<p>{brand} شركة نقل في إسطنبول مرخّصة من TÜRSAB. ترى السعر الثابت للسيارة قبل الحجز: من <a href="${L.ar.ist}">مطار إسطنبول</a> إلى <a href="${L.ar.taksim}">تقسيم ${E.taksim} يورو</a> أو <a href="${L.ar.sult}">السلطان أحمد ${E.sult} يورو</a>، ومن <a href="${L.ar.saw}">مطار صبيحة كوكجن</a> إلى <a href="${L.ar.kadikoy}">كاديكوي ${E.kadikoy} يورو</a> بسيارة سيدان حتى 3 أشخاص. الميني فان حتى 6 أشخاص إلى تقسيم بـ ${E.taksimVan} يورو. رسوم الطرق مشمولة، ويتابع سائقك رحلتك وينتظرك في صالة الوصول بلافتة باسمك، وأول ${E.wait} دقيقة بعد الهبوط مجانية. الإلغاء مجاني حتى 24 ساعة قبل موعد الاستقبال.</p>
<p>يستغرق الحجز نحو دقيقة ولا يحتاج إلى عربون. تدفع للسائق نقداً (يورو أو دولار أو ليرة تركية)، أو تختار البطاقة: نرسل لك رابط دفع بعد التأكيد، ويتم الخصم بالليرة التركية مع رسوم بطاقة 5٪.</p>
{widget}`
    }
  },
  {
    id: "istanbul-winter",
    date: "2026-12-29",
    en: {
      slug: "istanbul-in-winter-snow-traffic-and-flight-delays",
      title: "Istanbul in Winter: Snow, Traffic and Flight Delays",
      desc: `Visiting Istanbul in winter? What snow, rain and wind mean for flights, roads and ferries, how much extra time to allow, and fixed airport rides from €${E.taksim}.`,
      lead: `Winter is a quiet, good-value time to see Istanbul: fewer crowds at the sights and lower hotel prices. The weather is usually just cool and wet, but a few days each winter bring snow or storms that slow the whole city down. Here is how to plan your airport rides around them.`,
      body: `<h2>The short answer</h2>
<p>From December to February Istanbul is mostly grey, rainy and around 5 to 10 °C. Snow falls on only a few days in most winters, usually in January or February, but a heavy snowfall can slow traffic for a day or two and lead airlines to cancel or delay flights. <strong>Check your flight on the day, leave earlier for the airport when the weather is bad, and book a ride whose price does not change with traffic.</strong></p>
<h2>What winter weather does to travel</h2>
<ul>
<li><strong>Snow:</strong> on a heavy snow day, roads that normally take an hour can take two or more, and the city sometimes asks drivers to stay off the roads. Most snow melts within a day or two.</li>
<li><strong>Rain:</strong> the most common winter weather. It does not stop anything, but traffic is noticeably slower on rainy evenings.</li>
<li><strong>Strong wind:</strong> storms from the south-west (lodos) or north-east (poyraz) can cancel Bosphorus ferries and some flights. Check before you plan a ferry crossing.</li>
<li><strong>Fog:</strong> early-morning fog can delay arrivals and departures for a few hours.</li>
</ul>
{widget}
<h2>Arriving in winter</h2>
<ul>
<li><strong>Your driver tracks your flight.</strong> If you land late because of the weather, the pickup moves with you, and the first ${E.wait} minutes after landing are free.</li>
<li><strong>If your flight is cancelled,</strong> write to us on WhatsApp as soon as you know the new flight, and we arrange the new pickup with you.</li>
<li><strong>The price is fixed when you book.</strong> Snow, rain or a traffic jam does not change it: from <a href="${L.en.ist}">Istanbul Airport</a>, <a href="${L.en.taksim}">Taksim €${E.taksim}</a> and <a href="${L.en.sult}">Sultanahmet €${E.sult}</a>; from <a href="${L.en.saw}">Sabiha Gökçen</a>, <a href="${L.en.kadikoy}">Kadıköy €${E.kadikoy}</a>, per car.</li>
</ul>
<h2>Flying out in winter</h2>
<p>On a normal winter day, leave the centre for Istanbul Airport about three hours before an international flight. When snow or a storm is forecast, add at least an extra hour, and check your airline's app before you leave: on the worst days airlines cancel flights in advance and rebook passengers. Booking your departure ride the day before means you are not looking for a taxi in the snow.</p>
<h2>A few winter tips</h2>
<ul>
<li>Pack a waterproof jacket and shoes with grip: the old city's hills and cobbled streets get slippery in rain and snow.</li>
<li>Keep the hotel's exact address in your phone; on bad weather days the driver may need to stop a short walk away on steep streets.</li>
<li>Travelling as a family with luggage? A minivan has room for 6 people and their bags, and a child seat costs €${E.seat}.</li>
</ul>
<p>Booking with {brand} takes about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "istanbul-im-winter-schnee-verkehr-und-flugverspaetungen",
      title: "Istanbul im Winter: Schnee, Verkehr und Flugverspätungen",
      desc: `Istanbul im Winter? Was Schnee, Regen und Wind für Flüge, Straßen und Fähren bedeuten, wie viel Zeit Sie einplanen sollten und Festpreise ab €${E.taksim}.`,
      lead: `Der Winter ist eine ruhige und günstige Zeit für Istanbul: weniger Andrang an den Sehenswürdigkeiten und niedrigere Hotelpreise. Meist ist es nur kühl und nass, aber an einigen Tagen bringen Schnee oder Sturm die ganze Stadt aus dem Takt. So planen Sie Ihre Flughafenfahrten.`,
      body: `<h2>Kurz gesagt</h2>
<p>Von Dezember bis Februar ist Istanbul meist grau, regnerisch und etwa 5 bis 10 °C kalt. Schnee fällt in den meisten Wintern nur an wenigen Tagen, meist im Januar oder Februar. Starker Schneefall kann den Verkehr aber für ein bis zwei Tage verlangsamen und zu Flugausfällen oder Verspätungen führen. <strong>Prüfen Sie Ihren Flug am Reisetag, fahren Sie bei schlechtem Wetter früher zum Flughafen und buchen Sie eine Fahrt, deren Preis sich mit dem Verkehr nicht ändert.</strong></p>
<h2>Was das Winterwetter für die Reise bedeutet</h2>
<ul>
<li><strong>Schnee:</strong> an einem starken Schneetag dauert eine Strecke von einer Stunde oft zwei oder mehr, und die Stadt bittet Autofahrer manchmal, zu Hause zu bleiben. Meist taut der Schnee nach ein bis zwei Tagen.</li>
<li><strong>Regen:</strong> das häufigste Winterwetter. Er stoppt nichts, aber an regnerischen Abenden ist der Verkehr deutlich langsamer.</li>
<li><strong>Starker Wind:</strong> Stürme aus Südwest (Lodos) oder Nordost (Poyraz) können Bosporus-Fähren und einzelne Flüge ausfallen lassen. Prüfen Sie das vor einer Fährfahrt.</li>
<li><strong>Nebel:</strong> Morgennebel kann Ankünfte und Abflüge um einige Stunden verzögern.</li>
</ul>
{widget}
<h2>Ankunft im Winter</h2>
<ul>
<li><strong>Ihr Fahrer verfolgt Ihren Flug.</strong> Landen Sie wetterbedingt später, verschiebt sich die Abholung mit, und die ersten ${E.wait} Minuten nach der Landung sind kostenlos.</li>
<li><strong>Wird Ihr Flug gestrichen,</strong> schreiben Sie uns per WhatsApp, sobald Sie den neuen Flug kennen, und wir vereinbaren die neue Abholung mit Ihnen.</li>
<li><strong>Der Preis steht bei der Buchung fest.</strong> Schnee, Regen oder Stau ändern ihn nicht: ab <a href="${L.de.ist}">Flughafen Istanbul</a> <a href="${L.de.taksim}">Taksim €${E.taksim}</a> und <a href="${L.de.sult}">Sultanahmet €${E.sult}</a>, ab <a href="${L.de.saw}">Sabiha Gökçen</a> <a href="${L.de.kadikoy}">Kadıköy €${E.kadikoy}</a>, pro Fahrzeug.</li>
</ul>
<h2>Abflug im Winter</h2>
<p>An einem normalen Wintertag fahren Sie etwa drei Stunden vor einem internationalen Flug im Zentrum los. Sind Schnee oder Sturm angesagt, planen Sie mindestens eine Stunde mehr ein und prüfen Sie vor der Abfahrt die App Ihrer Airline: an den schlimmsten Tagen streichen Airlines Flüge im Voraus und buchen die Passagiere um. Wer die Fahrt zum Flughafen am Vortag bucht, muss nicht im Schnee nach einem Taxi suchen.</p>
<h2>Ein paar Wintertipps</h2>
<ul>
<li>Packen Sie eine wasserdichte Jacke und rutschfeste Schuhe ein: Die Hügel und Pflasterstraßen der Altstadt werden bei Regen und Schnee glatt.</li>
<li>Speichern Sie die genaue Hoteladresse im Handy; bei schlechtem Wetter muss der Fahrer in steilen Gassen manchmal ein paar Schritte entfernt halten.</li>
<li>Als Familie mit Gepäck unterwegs? Ein Minivan bietet Platz für 6 Personen und ihre Koffer, ein Kindersitz kostet €${E.seat}.</li>
</ul>
<p>Die Buchung bei {brand} dauert etwa eine Minute: kein Konto, keine Vorauszahlung. Sie zahlen am Ende der Fahrt bar beim Fahrer.</p>
{widget}`
    },
    ru: {
      slug: "stambul-zimoy-sneg-probki-i-zaderzhki-reysov",
      title: "Стамбул зимой: снег, пробки и задержки рейсов",
      desc: `Едете в Стамбул зимой? Что снег, дождь и ветер значат для рейсов, дорог и паромов, сколько времени закладывать и трансфер по фиксированной цене от €${E.taksim}.`,
      lead: `Зима — спокойное и недорогое время для поездки в Стамбул: меньше людей у достопримечательностей и ниже цены в отелях. Обычно просто прохладно и сыро, но несколько дней за зиму снег или шторм замедляют весь город. Вот как спланировать поездки в аэропорт и из него.`,
      body: `<h2>Коротко</h2>
<p>С декабря по февраль в Стамбуле в основном пасмурно, дождливо и около 5–10 °C. Снег в большинство зим выпадает лишь несколько дней, обычно в январе или феврале, но сильный снегопад может на день-два замедлить движение и привести к отменам и задержкам рейсов. <strong>Проверяйте рейс в день поездки, в плохую погоду выезжайте в аэропорт раньше и заказывайте поездку, цена которой не зависит от пробок.</strong></p>
<h2>Как зимняя погода влияет на поездки</h2>
<ul>
<li><strong>Снег:</strong> в сильный снегопад дорога, которая обычно занимает час, может занять два и больше, а город иногда просит водителей не выезжать без необходимости. Обычно снег тает за день-два.</li>
<li><strong>Дождь:</strong> самая частая зимняя погода. Он ничего не останавливает, но в дождливые вечера движение заметно медленнее.</li>
<li><strong>Сильный ветер:</strong> штормы с юго-запада (лодос) или северо-востока (поираз) могут отменить паромы через Босфор и часть рейсов. Проверяйте расписание перед переправой.</li>
<li><strong>Туман:</strong> утренний туман может задержать прилёты и вылеты на несколько часов.</li>
</ul>
{widget}
<h2>Прилёт зимой</h2>
<ul>
<li><strong>Водитель следит за вашим рейсом.</strong> Если вы прилетаете позже из-за погоды, подача переносится вместе с рейсом, а первые ${E.wait} минут после посадки бесплатны.</li>
<li><strong>Если рейс отменили,</strong> напишите нам в WhatsApp, как только узнаете новый рейс, и мы договоримся о новой подаче.</li>
<li><strong>Цена фиксируется при заказе.</strong> Снег, дождь или пробка её не меняют: из <a href="${L.ru.ist}">аэропорта Стамбула</a> <a href="${L.ru.taksim}">Таксим €${E.taksim}</a> и <a href="${L.ru.sult}">Султанахмет €${E.sult}</a>, из <a href="${L.ru.saw}">Сабиха Гёкчен</a> <a href="${L.ru.kadikoy}">Кадыкёй €${E.kadikoy}</a>, за машину.</li>
</ul>
<h2>Вылет зимой</h2>
<p>В обычный зимний день выезжайте из центра в аэропорт Стамбула примерно за три часа до международного рейса. Если обещают снег или шторм, добавьте как минимум час и проверьте приложение авиакомпании перед выездом: в самые тяжёлые дни авиакомпании отменяют рейсы заранее и пересаживают пассажиров. Если заказать поездку в аэропорт накануне, не придётся искать такси в снегопад.</p>
<h2>Несколько зимних советов</h2>
<ul>
<li>Возьмите непромокаемую куртку и обувь с хорошей подошвой: холмы и брусчатка старого города в дождь и снег становятся скользкими.</li>
<li>Сохраните точный адрес отеля в телефоне; в плохую погоду на крутых улицах водителю иногда приходится остановиться в нескольких шагах от входа.</li>
<li>Едете семьёй с багажом? В минивэн помещаются 6 человек с чемоданами, детское кресло стоит €${E.seat}.</li>
</ul>
<p>Заказ в {brand} занимает около минуты: без регистрации и без предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "istanbul-fi-alshita-althalj-walzahma-wataakhur-alrihlat",
      title: "إسطنبول في الشتاء: الثلج والزحام وتأخر الرحلات",
      desc: `تزور إسطنبول في الشتاء؟ ماذا يعني الثلج والمطر والرياح للرحلات والطرق والعبّارات، وكم من الوقت تضيف، وتوصيل المطار بسعر ثابت من €${E.taksim}.`,
      lead: `الشتاء وقت هادئ ومناسب للميزانية لزيارة إسطنبول: زحام أقل في المعالم وأسعار فنادق أقل. الطقس عادة بارد وممطر فقط، لكن أيامًا قليلة كل شتاء تجلب الثلج أو العواصف فتبطئ المدينة كلها. إليك كيف تخطط لتنقلاتك من المطار وإليه.`,
      body: `<h2>باختصار</h2>
<p>من ديسمبر إلى فبراير تكون إسطنبول غالبًا غائمة وممطرة وبين 5 و10 درجات تقريبًا. لا يتساقط الثلج إلا في أيام قليلة في معظم فصول الشتاء، غالبًا في يناير أو فبراير، لكن الثلج الكثيف قد يبطئ المرور يومًا أو يومين ويدفع شركات الطيران إلى إلغاء الرحلات أو تأخيرها. <strong>تحقق من رحلتك في يوم السفر، وانطلق إلى المطار أبكر في الطقس السيئ، واحجز توصيلًا لا يتغير سعره مع الزحام.</strong></p>
<h2>كيف يؤثر طقس الشتاء على التنقل</h2>
<ul>
<li><strong>الثلج:</strong> في يوم الثلج الكثيف قد يستغرق طريق الساعة الواحدة ساعتين أو أكثر، وقد تطلب البلدية من السائقين عدم الخروج إلا للضرورة. ويذوب الثلج عادة خلال يوم أو يومين.</li>
<li><strong>المطر:</strong> أكثر طقس الشتاء شيوعًا. لا يوقف شيئًا، لكن المرور أبطأ بوضوح في الأمسيات الممطرة.</li>
<li><strong>الرياح القوية:</strong> عواصف الجنوب الغربي (لودوس) أو الشمال الشرقي (بويراز) قد تلغي عبّارات البوسفور وبعض الرحلات الجوية. تحقق قبل التخطيط لعبور بالعبّارة.</li>
<li><strong>الضباب:</strong> ضباب الصباح الباكر قد يؤخر الوصول والإقلاع بضع ساعات.</li>
</ul>
{widget}
<h2>الوصول في الشتاء</h2>
<ul>
<li><strong>يتابع السائق رحلتك.</strong> إذا هبطت متأخرًا بسبب الطقس ينتقل موعد الاستقبال معك، وأول ${E.wait} دقيقة بعد الهبوط مجانية.</li>
<li><strong>إذا أُلغيت رحلتك،</strong> راسلنا على واتساب فور معرفة الرحلة الجديدة، ونتفق معك على موعد الاستقبال الجديد.</li>
<li><strong>السعر ثابت عند الحجز.</strong> الثلج أو المطر أو الزحام لا يغيره: من <a href="${L.ar.ist}">مطار إسطنبول</a> إلى <a href="${L.ar.taksim}">تقسيم €${E.taksim}</a> و<a href="${L.ar.sult}">السلطان أحمد €${E.sult}</a>، ومن <a href="${L.ar.saw}">صبيحة كوكجن</a> إلى <a href="${L.ar.kadikoy}">قاضي كوي €${E.kadikoy}</a>، للسيارة.</li>
</ul>
<h2>السفر في الشتاء</h2>
<p>في يوم شتوي عادي انطلق من وسط المدينة إلى مطار إسطنبول قبل نحو ثلاث ساعات من الرحلة الدولية. وإذا كانت التوقعات تشير إلى ثلج أو عاصفة فأضف ساعة على الأقل، وتحقق من تطبيق شركة الطيران قبل الخروج: في أسوأ الأيام تلغي الشركات الرحلات مسبقًا وتعيد حجز الركاب. وحجز رحلة المطار في اليوم السابق يعني أنك لن تبحث عن تاكسي تحت الثلج.</p>
<h2>نصائح للشتاء</h2>
<ul>
<li>احمل معطفًا مقاومًا للماء وحذاءً لا ينزلق: تلال المدينة القديمة وشوارعها المرصوفة تصبح زلقة في المطر والثلج.</li>
<li>احفظ عنوان الفندق الدقيق في هاتفك؛ ففي الطقس السيئ قد يضطر السائق إلى التوقف على بعد خطوات في الشوارع المنحدرة.</li>
<li>مسافر مع العائلة والأمتعة؟ تتسع الميني فان لـ6 أشخاص مع حقائبهم، ومقعد الطفل بـ€${E.seat}.</li>
</ul>
<p>يستغرق الحجز مع {brand} دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  },
  {
    id: "saw-taxi-prices",
    date: "2026-12-15",
    en: {
      slug: "sabiha-gokcen-airport-taxi-prices",
      title: "Sabiha Gökçen Airport Taxi Prices 2026: Every District",
      desc: `Fixed transfer prices from Sabiha Gökçen Airport (SAW) to every Istanbul district, from €${slo} per car: sedan, minivan and V-Class, with distance and travel time.`,
      lead: `Sabiha Gökçen (SAW) is Istanbul's second airport, on the Asian side of the city. How much is a taxi from there? A yellow taxi runs on the meter; a pre-booked transfer has a fixed price per car. Here are our prices to every district, from €${slo} to €${shi} in a sedan.`,
      body: `<h2>Prices from Sabiha Gökçen Airport</h2>
<p>All prices are one way, per car (not per person), in euros, and include motorway and bridge tolls, luggage and meet and greet. Times are without heavy traffic.</p>
${airTable("SAW", "en", ["District", "min", "Sedan (1–3)", "Minivan (1–6)", "V-Class (1–6)"])}
<p>A minibus for up to 13 people is also available; see the <a href="${L.en.prices}">prices page</a> for every route and vehicle, or the <a href="${L.en.saw}">Sabiha Gökçen transfer page</a>.</p>
{widget}
<h2>Asian side or European side?</h2>
<p>Sabiha Gökçen is on the Asian side, so Ataşehir, Kadıköy and Üsküdar are the shortest rides. Sultanahmet, Taksim, Beşiktaş and the other European districts mean crossing the Bosphorus, which takes longer, especially at rush hour. The bridge or tunnel toll is already in the price.</p>
<h2>What is included</h2>
<ul>
<li><strong>Meet and greet:</strong> ${SMEET.en}</li>
<li><strong>Flight tracking</strong> and the first ${E.wait} minutes of waiting free.</li>
<li><strong>Tolls and luggage</strong> in the price; a child seat is €${E.seat}.</li>
<li><strong>Return trips</strong> are ${P.rules.returnDiscountPct}% cheaper when you book both ways together.</li>
</ul>
${SPK ? `<h2>When does it cost more?</h2>
<p>Pickups at Sabiha Gökçen between ${SPK.from} and ${SPK.to}, the airport's busiest hours, cost ${SPK.pct}% more. The booking form shows the final price before you confirm. At night and in the morning the normal price applies.</p>` : ""}
<h2>And a yellow taxi?</h2>
<p>Istanbul taxis run on the meter, so the fare depends on the taxi class, the traffic and the route, and tolls are usually added on top. There is no price before you get in. A long ride across the Bosphorus at rush hour can cost clearly more than on an empty road. With a transfer you know the price when you book.</p>
<h2>How to book</h2>
<p>Choose your route in the form, see the price for each vehicle and book in about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "sabiha-goekcen-flughafen-taxi-preise",
      title: "Taxipreise vom Flughafen Sabiha Gökçen 2026: alle Stadtteile",
      desc: `Festpreise vom Flughafen Sabiha Gökçen (SAW) in jeden Stadtteil Istanbuls, ab €${slo} pro Fahrzeug: Limousine, Minivan und V-Klasse, mit Entfernung und Fahrzeit.`,
      lead: `Sabiha Gökçen (SAW) ist Istanbuls zweiter Flughafen, auf der asiatischen Seite der Stadt. Was kostet von dort ein Taxi? Das gelbe Taxi fährt nach Taxameter, der vorab gebuchte Transfer hat einen Festpreis pro Fahrzeug. Hier sind unsere Preise in jeden Stadtteil, von €${slo} bis €${shi} in der Limousine.`,
      body: `<h2>Preise ab Flughafen Sabiha Gökçen</h2>
<p>Alle Preise gelten für eine Fahrt, pro Fahrzeug (nicht pro Person), in Euro, inklusive Autobahn- und Brückenmaut, Gepäck und Abholung mit Namensschild. Fahrzeiten ohne dichten Verkehr.</p>
${airTable("SAW", "de", ["Stadtteil", "Min.", "Limousine (1–3)", "Minivan (1–6)", "V-Klasse (1–6)"])}
<p>Ein Kleinbus für bis zu 13 Personen ist ebenfalls verfügbar; alle Strecken und Fahrzeuge finden Sie auf der <a href="${L.de.prices}">Preisseite</a> oder auf der <a href="${L.de.saw}">Seite zum Sabiha-Gökçen-Transfer</a>.</p>
{widget}
<h2>Asiatische oder europäische Seite?</h2>
<p>Sabiha Gökçen liegt auf der asiatischen Seite, deshalb sind Ataşehir, Kadıköy und Üsküdar die kürzesten Fahrten. Nach Sultanahmet, Taksim, Beşiktaş und in die anderen europäischen Stadtteile geht es über den Bosporus, was länger dauert, vor allem im Berufsverkehr. Die Brücken- oder Tunnelmaut ist im Preis enthalten.</p>
<h2>Was inklusive ist</h2>
<ul>
<li><strong>Abholung mit Namensschild:</strong> ${SMEET.de}</li>
<li><strong>Flugverfolgung</strong> und die ersten ${E.wait} Minuten Wartezeit kostenlos.</li>
<li><strong>Maut und Gepäck</strong> im Preis; ein Kindersitz kostet €${E.seat}.</li>
<li><strong>Rückfahrten</strong> sind ${P.rules.returnDiscountPct}% günstiger, wenn Sie Hin- und Rückfahrt zusammen buchen.</li>
</ul>
${SPK ? `<h2>Wann kostet es mehr?</h2>
<p>Abholungen in Sabiha Gökçen zwischen ${SPK.from} und ${SPK.to} Uhr, den verkehrsreichsten Stunden des Flughafens, kosten ${SPK.pct}% mehr. Das Buchungsformular zeigt den Endpreis, bevor Sie bestätigen. Nachts und morgens gilt der normale Preis.</p>` : ""}
<h2>Und das gelbe Taxi?</h2>
<p>Istanbuler Taxis fahren nach Taxameter, der Preis hängt also von der Taxiklasse, dem Verkehr und der Route ab, und Maut kommt meist hinzu. Einen Preis vor der Fahrt gibt es nicht. Eine lange Fahrt über den Bosporus im Berufsverkehr kann deutlich mehr kosten als auf leerer Straße. Beim Transfer kennen Sie den Preis schon bei der Buchung.</p>
<h2>So buchen Sie</h2>
<p>Wählen Sie Ihre Strecke im Formular, sehen Sie den Preis für jedes Fahrzeug und buchen Sie in etwa einer Minute: kein Konto, keine Vorauszahlung. Sie zahlen am Ende der Fahrt bar beim Fahrer.</p>
{widget}`
    },
    ru: {
      slug: "ceny-na-taksi-iz-aeroporta-sabiha-gyokchen",
      title: "Цены на такси из аэропорта Сабиха Гёкчен 2026: все районы",
      desc: `Фиксированные цены на трансфер из аэропорта Сабиха Гёкчен (SAW) во все районы Стамбула, от €${slo} за машину: седан, минивэн и V-Class, расстояние и время в пути.`,
      lead: `Сабиха Гёкчен (SAW) — второй аэропорт Стамбула, на азиатской стороне города. Сколько стоит такси оттуда? Жёлтое такси работает по счётчику, а у заранее заказанного трансфера фиксированная цена за машину. Вот наши цены во все районы: от €${slo} до €${shi} на седане.`,
      body: `<h2>Цены из аэропорта Сабиха Гёкчен</h2>
<p>Все цены указаны в одну сторону, за машину (а не за человека), в евро, и включают платные дороги и мосты, багаж и встречу с табличкой. Время в пути — без сильных пробок.</p>
${airTable("SAW", "ru", ["Район", "мин", "Седан (1–3)", "Минивэн (1–6)", "V-Class (1–6)"])}
<p>Есть и микроавтобус до 13 человек; все маршруты и автомобили — на <a href="${L.ru.prices}">странице цен</a> или на <a href="${L.ru.saw}">странице трансфера из Сабиха Гёкчен</a>.</p>
{widget}
<h2>Азиатская или европейская сторона?</h2>
<p>Сабиха Гёкчен находится на азиатской стороне, поэтому Аташехир, Кадыкёй и Ускюдар — самые короткие поездки. В Султанахмет, Таксим, Бешикташ и другие европейские районы нужно переезжать Босфор, а это дольше, особенно в час пик. Плата за мост или тоннель уже включена в цену.</p>
<h2>Что входит в цену</h2>
<ul>
<li><strong>Встреча с табличкой:</strong> ${SMEET.ru}</li>
<li><strong>Отслеживание рейса</strong> и первые ${E.wait} минут ожидания бесплатно.</li>
<li><strong>Платные дороги и багаж</strong> включены; детское кресло — €${E.seat}.</li>
<li><strong>Обратная поездка</strong> на ${P.rules.returnDiscountPct}% дешевле, если заказать обе поездки вместе.</li>
</ul>
${SPK ? `<h2>Когда дороже?</h2>
<p>Подача в Сабиха Гёкчен с ${SPK.from} до ${SPK.to}, в самые загруженные часы аэропорта, стоит на ${SPK.pct}% дороже. Форма заказа показывает итоговую цену до подтверждения. Ночью и утром действует обычная цена.</p>` : ""}
<h2>А жёлтое такси?</h2>
<p>Такси в Стамбуле работают по счётчику, поэтому цена зависит от класса такси, пробок и маршрута, а платные дороги обычно оплачиваются сверху. Цены до посадки нет. Долгая поездка через Босфор в час пик может стоить заметно дороже, чем по пустой дороге. С трансфером вы знаете цену уже при заказе.</p>
<h2>Как заказать</h2>
<p>Выберите маршрут в форме, посмотрите цену для каждого автомобиля и закажите примерно за минуту: без регистрации и без предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "asaar-taksi-matar-sabiha-gokcen",
      title: "أسعار التاكسي من مطار صبيحة كوكجن 2026: كل المناطق",
      desc: `أسعار ثابتة للتوصيل من مطار صبيحة كوكجن (SAW) إلى كل مناطق إسطنبول، من €${slo} للسيارة: سيدان وميني فان وV-Class، مع المسافة ومدة الرحلة.`,
      lead: `صبيحة كوكجن (SAW) هو المطار الثاني في إسطنبول، ويقع على الجانب الآسيوي من المدينة. كم يكلف التاكسي من هناك؟ التاكسي الأصفر يعمل بالعدّاد، أما التوصيل المحجوز مسبقًا فسعره ثابت للسيارة. هذه أسعارنا إلى كل المناطق، من €${slo} إلى €${shi} بسيارة سيدان.`,
      body: `<h2>الأسعار من مطار صبيحة كوكجن</h2>
<p>كل الأسعار لاتجاه واحد، للسيارة وليس للشخص، باليورو، وتشمل رسوم الطرق والجسور والأمتعة والاستقبال باللوحة. مدة الرحلة بدون زحام شديد.</p>
${airTable("SAW", "ar", ["المنطقة", "دقيقة", "سيدان (1–3)", "ميني فان (1–6)", "V-Class (1–6)"])}
<p>تتوفر أيضًا حافلة صغيرة حتى 13 شخصًا؛ جميع المسارات والسيارات في <a href="${L.ar.prices}">صفحة الأسعار</a> أو في <a href="${L.ar.saw}">صفحة التوصيل من صبيحة كوكجن</a>.</p>
{widget}
<h2>الجانب الآسيوي أم الأوروبي؟</h2>
<p>يقع مطار صبيحة كوكجن على الجانب الآسيوي، لذلك تكون أتاشهير وقاضي كوي وأسكدار أقصر الرحلات. أما السلطان أحمد وتقسيم وبشيكتاش وباقي المناطق الأوروبية فتتطلب عبور البوسفور، وهذا يستغرق وقتًا أطول خاصة في ساعة الذروة. رسوم الجسر أو النفق مشمولة في السعر.</p>
<h2>ماذا يشمل السعر</h2>
<ul>
<li><strong>الاستقبال باللوحة:</strong> ${SMEET.ar}</li>
<li><strong>متابعة الرحلة الجوية</strong> وأول ${E.wait} دقيقة من الانتظار مجانًا.</li>
<li><strong>رسوم الطرق والأمتعة</strong> مشمولة؛ مقعد الأطفال €${E.seat}.</li>
<li><strong>رحلة العودة</strong> أرخص بنسبة ${P.rules.returnDiscountPct}% عند حجز الذهاب والعودة معًا.</li>
</ul>
${SPK ? `<h2>متى يكون السعر أعلى؟</h2>
<p>الاستقبال في مطار صبيحة كوكجن بين ${SPK.from} و${SPK.to}، وهي ساعات الذروة في المطار، أغلى بنسبة ${SPK.pct}%. يعرض نموذج الحجز السعر النهائي قبل التأكيد. في الليل والصباح يُطبق السعر العادي.</p>` : ""}
<h2>وماذا عن التاكسي الأصفر؟</h2>
<p>تعمل سيارات التاكسي في إسطنبول بالعدّاد، فالأجرة تعتمد على فئة التاكسي والزحام والطريق، وغالبًا تُضاف رسوم الطرق فوقها. لا يوجد سعر قبل الركوب. وقد تكلف رحلة طويلة عبر البوسفور في ساعة الذروة أكثر بوضوح من الطريق الفارغ. مع التوصيل تعرف السعر عند الحجز.</p>
<h2>طريقة الحجز</h2>
<p>اختر مسارك في النموذج، وشاهد السعر لكل سيارة، واحجز في دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  },
  {
    id: "new-year-transport",
    date: "2026-12-08",
    en: {
      slug: "new-year-in-istanbul-airport-and-city-transport",
      title: "New Year in Istanbul: Airport and City Transport Guide",
      desc: `Spending New Year's Eve in Istanbul? Busy airports, closed roads, crowded metro and few taxis after midnight. How to plan your rides, from €${E.taksim} per car.`,
      lead: `Istanbul is one of the great places to see in the New Year, from the Bosphorus shore to Taksim and Galata. It is also the one night when getting around is hardest. A little planning for the airport and for the ride back after midnight makes the whole trip easier.`,
      body: `<h2>The short answer</h2>
<p>Late December is one of the busiest weeks of the year at both Istanbul airports. On New Year's Eve itself, central squares fill up, some roads are closed for the celebrations, and after midnight thousands of people look for a taxi at the same time. <strong>Book your airport transfer early</strong>, and decide <strong>before</strong> the evening how you will get back to your hotel.</p>
<h2>Arriving for New Year</h2>
<ul>
<li><strong>Allow more time</strong> at passport control and baggage claim between Christmas and New Year.</li>
<li><strong>Book the transfer before you fly.</strong> Our drivers track your flight, so a delay changes nothing, and the first ${E.wait} minutes of waiting are free.</li>
<li><strong>Prices do not change for the holidays:</strong> from Istanbul Airport, <a href="${L.en.taksim}">Taksim €${E.taksim}</a>, <a href="${L.en.sult}">Sultanahmet €${E.sult}</a>, <a href="${BES.en}">Beşiktaş €${E.besiktas}</a> in a sedan for up to 3 people, per car.</li>
</ul>
{widget}
<h2>New Year's Eve in the city</h2>
<p>The biggest crowds gather around Taksim Square and İstiklal Avenue, along the Bosphorus at Ortaköy and Beşiktaş, and around Galata and Karaköy. Expect police controls, closed streets near the squares and very full metro and tram cars in the evening.</p>
<ul>
<li><strong>Metro and tram:</strong> the easiest way into the centre in the evening. The city often runs extra or later services on New Year's Eve; check the announcement for this year before you rely on it.</li>
<li><strong>Taxis:</strong> very hard to find in the hour after midnight, and drivers may refuse short trips or ask for a fixed price.</li>
<li><strong>Bosphorus restaurants and boat parties:</strong> ask the venue where cars can stop, because the shore roads can be closed.</li>
</ul>
<h2>Getting back after midnight</h2>
<p>This is where most visitors lose time. Three things help:</p>
<ul>
<li><strong>Walk away from the crowd first.</strong> A pickup a few streets from the square is much faster than one in the middle of it.</li>
<li><strong>Agree on a pickup point and time</strong> in advance, not on the phone at 00:15.</li>
${HR.en ? `<li><strong>Book a car with driver by the hour</strong> for the evening: the <a href="${HR.en}">chauffeur service</a> takes you to dinner, waits, and brings you back, so you never stand in a taxi queue.</li>` : ""}
</ul>
<h2>Flying out on 1 January</h2>
<p>New Year's Day is a public holiday in Türkiye. Roads are quiet in the morning, but many people fly home the same day, so the airports are busy. Leave for Istanbul Airport about three hours before an international flight, and book your ride the day before. A return trip booked together with your arrival is ${P.rules.returnDiscountPct}% cheaper.</p>
<p>Booking with {brand} takes about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "silvester-in-istanbul-flughafen-und-stadtverkehr",
      title: "Silvester in Istanbul: Flughafen und Verkehr in der Stadt",
      desc: `Silvester in Istanbul? Volle Flughäfen, gesperrte Straßen, überfüllte Metro und kaum Taxis nach Mitternacht. So planen Sie Ihre Fahrten, ab €${E.taksim} pro Fahrzeug.`,
      lead: `Istanbul ist einer der schönsten Orte für Silvester, vom Bosporus-Ufer bis Taksim und Galata. Es ist aber auch die Nacht, in der man am schwersten vorankommt. Mit etwas Planung für den Flughafen und die Rückfahrt nach Mitternacht wird die Reise viel entspannter.`,
      body: `<h2>Kurz gesagt</h2>
<p>Ende Dezember ist eine der verkehrsreichsten Wochen des Jahres an beiden Istanbuler Flughäfen. An Silvester selbst füllen sich die zentralen Plätze, einige Straßen werden für die Feiern gesperrt, und nach Mitternacht suchen Tausende gleichzeitig ein Taxi. <strong>Buchen Sie Ihren Flughafentransfer früh</strong> und überlegen Sie sich <strong>vor</strong> dem Abend, wie Sie zurück ins Hotel kommen.</p>
<h2>Anreise zu Silvester</h2>
<ul>
<li><strong>Planen Sie mehr Zeit ein</strong> für Passkontrolle und Gepäckausgabe zwischen Weihnachten und Neujahr.</li>
<li><strong>Buchen Sie den Transfer vor dem Abflug.</strong> Unsere Fahrer verfolgen Ihren Flug, eine Verspätung ändert also nichts, und die ersten ${E.wait} Minuten Wartezeit sind kostenlos.</li>
<li><strong>Keine Feiertagszuschläge:</strong> ab Flughafen Istanbul <a href="${L.de.taksim}">Taksim €${E.taksim}</a>, <a href="${L.de.sult}">Sultanahmet €${E.sult}</a>, <a href="${BES.de}">Beşiktaş €${E.besiktas}</a> in der Limousine für bis zu 3 Personen, pro Fahrzeug.</li>
</ul>
{widget}
<h2>Silvesterabend in der Stadt</h2>
<p>Die größten Menschenmengen versammeln sich am Taksim-Platz und auf der İstiklal-Straße, am Bosporus in Ortaköy und Beşiktaş sowie rund um Galata und Karaköy. Rechnen Sie mit Polizeikontrollen, gesperrten Straßen in der Nähe der Plätze und sehr vollen Metro- und Straßenbahnwagen am Abend.</p>
<ul>
<li><strong>Metro und Straßenbahn:</strong> am Abend der einfachste Weg ins Zentrum. Die Stadt bietet an Silvester oft zusätzliche oder spätere Fahrten an; prüfen Sie die Ankündigung für dieses Jahr.</li>
<li><strong>Taxis:</strong> in der Stunde nach Mitternacht sehr schwer zu finden, und Fahrer lehnen kurze Fahrten ab oder verlangen einen Pauschalpreis.</li>
<li><strong>Bosporus-Restaurants und Bootspartys:</strong> fragen Sie, wo Autos halten können, denn die Uferstraßen können gesperrt sein.</li>
</ul>
<h2>Zurück nach Mitternacht</h2>
<p>Hier verlieren die meisten Besucher Zeit. Drei Dinge helfen:</p>
<ul>
<li><strong>Gehen Sie erst aus der Menge heraus.</strong> Eine Abholung ein paar Straßen vom Platz entfernt ist viel schneller als mittendrin.</li>
<li><strong>Vereinbaren Sie Treffpunkt und Uhrzeit</strong> im Voraus, nicht am Telefon um 00:15 Uhr.</li>
${HR.de ? `<li><strong>Buchen Sie ein Auto mit Fahrer stundenweise</strong> für den Abend: der <a href="${HR.de}">Chauffeurservice</a> bringt Sie zum Essen, wartet und fährt Sie zurück, ganz ohne Taxischlange.</li>` : ""}
</ul>
<h2>Abflug am 1. Januar</h2>
<p>Neujahr ist in der Türkei ein Feiertag. Morgens sind die Straßen ruhig, aber viele fliegen am selben Tag nach Hause, daher sind die Flughäfen voll. Fahren Sie etwa drei Stunden vor einem internationalen Flug zum Flughafen Istanbul und buchen Sie die Fahrt am Vortag. Eine Rückfahrt, die Sie zusammen mit der Ankunft buchen, ist ${P.rules.returnDiscountPct}% günstiger.</p>
<p>Die Buchung bei {brand} dauert etwa eine Minute: kein Konto, keine Vorauszahlung. Sie zahlen am Ende der Fahrt bar beim Fahrer.</p>
{widget}`
    },
    ru: {
      slug: "novyy-god-v-stambule-transfer-i-transport",
      title: "Новый год в Стамбуле: аэропорт и транспорт по городу",
      desc: `Встречаете Новый год в Стамбуле? Загруженные аэропорты, перекрытые улицы, полное метро и мало такси после полуночи. Как спланировать поездки, от €${E.taksim} за машину.`,
      lead: `Стамбул — одно из лучших мест для встречи Нового года: от набережной Босфора до Таксима и Галаты. Но это и ночь, когда передвигаться по городу сложнее всего. Немного планирования для аэропорта и для дороги назад после полуночи сделают поездку намного спокойнее.`,
      body: `<h2>Коротко</h2>
<p>Конец декабря — одна из самых загруженных недель года в обоих аэропортах Стамбула. В саму новогоднюю ночь центральные площади заполняются людьми, часть улиц перекрывают для праздника, а после полуночи тысячи людей одновременно ищут такси. <strong>Закажите трансфер из аэропорта заранее</strong> и решите <strong>до</strong> вечера, как вернётесь в отель.</p>
<h2>Прилёт на Новый год</h2>
<ul>
<li><strong>Закладывайте больше времени</strong> на паспортный контроль и получение багажа между Рождеством и Новым годом.</li>
<li><strong>Закажите трансфер до вылета.</strong> Наши водители следят за рейсом, так что задержка ничего не меняет, а первые ${E.wait} минут ожидания бесплатны.</li>
<li><strong>Цены на праздники не растут:</strong> из аэропорта Стамбула <a href="${L.ru.taksim}">Таксим €${E.taksim}</a>, <a href="${L.ru.sult}">Султанахмет €${E.sult}</a>, <a href="${BES.ru}">Бешикташ €${E.besiktas}</a> на седане до 3 человек, за машину.</li>
</ul>
{widget}
<h2>Новогодняя ночь в городе</h2>
<p>Больше всего людей собирается на площади Таксим и проспекте Истикляль, на Босфоре в Ортакёе и Бешикташе, а также в районе Галаты и Каракёя. Будьте готовы к полицейским проверкам, перекрытым улицам у площадей и переполненным вагонам метро и трамвая вечером.</p>
<ul>
<li><strong>Метро и трамвай:</strong> самый простой способ добраться до центра вечером. В новогоднюю ночь город часто запускает дополнительные или более поздние рейсы; проверьте объявление на этот год.</li>
<li><strong>Такси:</strong> в первый час после полуночи их очень трудно найти, а водители могут отказываться от коротких поездок или просить фиксированную цену.</li>
<li><strong>Рестораны на Босфоре и вечеринки на лодках:</strong> уточните, где могут остановиться машины, потому что набережные могут перекрыть.</li>
</ul>
<h2>Как вернуться после полуночи</h2>
<p>Именно здесь большинство туристов теряют время. Помогают три вещи:</p>
<ul>
<li><strong>Сначала отойдите от толпы.</strong> Подача в нескольких улицах от площади гораздо быстрее, чем в самом центре.</li>
<li><strong>Договоритесь о месте и времени встречи</strong> заранее, а не по телефону в 00:15.</li>
${HR.ru ? `<li><strong>Закажите машину с водителем по часам</strong> на вечер: <a href="${HR.ru}">водитель</a> отвезёт вас на ужин, подождёт и привезёт обратно — без очереди за такси.</li>` : ""}
</ul>
<h2>Вылет 1 января</h2>
<p>1 января в Турции — государственный праздник. Утром дороги свободны, но многие улетают домой в тот же день, поэтому в аэропортах людно. Выезжайте в аэропорт Стамбула примерно за три часа до международного рейса и закажите поездку накануне. Обратный трансфер, заказанный вместе с прилётом, на ${P.rules.returnDiscountPct}% дешевле.</p>
<p>Заказ в {brand} занимает около минуты: без регистрации и без предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "ras-alsana-fi-istanbul-almatar-walmuwasalat",
      title: "رأس السنة في إسطنبول: المطار والتنقل في المدينة",
      desc: `تقضي ليلة رأس السنة في إسطنبول؟ مطارات مزدحمة وطرق مغلقة ومترو ممتلئ وقلة التاكسي بعد منتصف الليل. خطط لتنقلاتك، من €${E.taksim} للسيارة.`,
      lead: `إسطنبول من أجمل الأماكن لاستقبال العام الجديد، من ضفاف البوسفور إلى تقسيم وغلطة. لكنها أيضًا الليلة التي يكون فيها التنقل أصعب. قليل من التخطيط للمطار وللعودة بعد منتصف الليل يجعل الرحلة أسهل بكثير.`,
      body: `<h2>باختصار</h2>
<p>نهاية ديسمبر من أكثر أسابيع السنة ازدحامًا في مطاري إسطنبول. وفي ليلة رأس السنة نفسها تمتلئ الساحات الرئيسية، وتُغلق بعض الطرق للاحتفالات، وبعد منتصف الليل يبحث الآلاف عن تاكسي في الوقت نفسه. <strong>احجز توصيل المطار مبكرًا</strong>، وقرر <strong>قبل</strong> المساء كيف ستعود إلى فندقك.</p>
<h2>الوصول في رأس السنة</h2>
<ul>
<li><strong>خصص وقتًا أطول</strong> للجوازات واستلام الأمتعة بين عيد الميلاد ورأس السنة.</li>
<li><strong>احجز التوصيل قبل السفر.</strong> يتابع سائقونا رحلتك، فلا يتغير شيء إذا تأخرت، وأول ${E.wait} دقيقة من الانتظار مجانية.</li>
<li><strong>الأسعار لا ترتفع في العطلات:</strong> من مطار إسطنبول <a href="${L.ar.taksim}">تقسيم €${E.taksim}</a>، و<a href="${L.ar.sult}">السلطان أحمد €${E.sult}</a>، و<a href="${BES.ar}">بشيكتاش €${E.besiktas}</a> بسيارة سيدان حتى 3 أشخاص، للسيارة.</li>
</ul>
{widget}
<h2>ليلة رأس السنة في المدينة</h2>
<p>تتجمع أكبر الحشود حول ساحة تقسيم وشارع الاستقلال، وعلى ضفة البوسفور في أورتاكوي وبشيكتاش، وحول غلطة وكاراكوي. توقع نقاط تفتيش للشرطة وشوارع مغلقة قرب الساحات وعربات مترو وترام ممتلئة جدًا في المساء.</p>
<ul>
<li><strong>المترو والترام:</strong> أسهل طريقة للوصول إلى المركز في المساء. غالبًا ما تضيف البلدية رحلات إضافية أو متأخرة ليلة رأس السنة؛ تأكد من إعلان هذا العام قبل الاعتماد عليه.</li>
<li><strong>التاكسي:</strong> صعب جدًا في الساعة الأولى بعد منتصف الليل، وقد يرفض السائقون المشاوير القصيرة أو يطلبون سعرًا ثابتًا.</li>
<li><strong>مطاعم البوسفور وحفلات القوارب:</strong> اسأل المكان أين يمكن للسيارات التوقف، لأن طرق الساحل قد تُغلق.</li>
</ul>
<h2>العودة بعد منتصف الليل</h2>
<p>هنا يضيع معظم الزوار وقتهم. ثلاثة أشياء تساعد:</p>
<ul>
<li><strong>ابتعد عن الزحام أولًا.</strong> الاستقبال على بعد بضعة شوارع من الساحة أسرع بكثير من وسطها.</li>
<li><strong>اتفق على مكان ووقت اللقاء</strong> مسبقًا، وليس على الهاتف في الساعة 00:15.</li>
<li><strong>احجز سيارة مع سائق بالساعة</strong> للسهرة: يوصلك السائق إلى العشاء وينتظرك ويعيدك، فلا تقف في طابور التاكسي.</li>
</ul>
<h2>السفر في 1 يناير</h2>
<p>يوم رأس السنة عطلة رسمية في تركيا. تكون الطرق هادئة في الصباح، لكن كثيرين يعودون إلى بلادهم في اليوم نفسه، فتكون المطارات مزدحمة. انطلق إلى مطار إسطنبول قبل حوالي ثلاث ساعات من الرحلة الدولية، واحجز رحلتك في اليوم السابق. رحلة العودة المحجوزة مع رحلة الوصول أرخص بنسبة ${P.rules.returnDiscountPct}%.</p>
<p>يستغرق الحجز مع {brand} دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  },
  {
    id: "ist-taxi-prices",
    date: "2026-12-01",
    en: {
      slug: "istanbul-airport-taxi-prices-every-district",
      title: "Istanbul Airport Taxi Prices 2026: Every District",
      desc: `Fixed transfer prices from Istanbul Airport to every Istanbul district, from €${lo} per car: sedan, minivan and V-Class, with distance and travel time.`,
      lead: `How much is a taxi from Istanbul Airport? The honest answer for a yellow taxi is "it depends on the meter and the traffic". For a pre-booked transfer it is a fixed number per car. Here are our prices to every district of Istanbul, from €${lo} to €${hi} in a sedan.`,
      body: `<h2>Prices from Istanbul Airport</h2>
<p>All prices are one way, per car (not per person), in euros, and include motorway tolls, luggage and meet and greet in arrivals. Times are without heavy traffic.</p>
${istTable("en", ["District", "min", "Sedan (1–3)", "Minivan (1–6)", "V-Class (1–6)"])}
<p>A minibus for up to 13 people is also available; see the <a href="${L.en.prices}">prices page</a> for every route and vehicle.</p>
{widget}
<h2>What is included</h2>
<ul>
<li><strong>Meet and greet:</strong> ${MEET.en}</li>
<li><strong>Flight tracking</strong> and the first ${E.wait} minutes of waiting free.</li>
<li><strong>Tolls and luggage</strong> in the price; a child seat is €${E.seat}.</li>
<li><strong>Return trips</strong> are ${P.rules.returnDiscountPct}% cheaper when you book both ways together.</li>
</ul>
${PK ? `<h2>When does it cost more?</h2>
<p>Pickups at Istanbul Airport between ${PK.from} and ${PK.to}, the airport's busiest hours, cost ${PK.pct}% more. The booking form shows the final price before you confirm. At night and in the morning the normal price applies.</p>` : ""}
<h2>And a yellow taxi?</h2>
<p>Istanbul taxis run on the meter, so the fare depends on the taxi class, the traffic and the route, and tolls are usually added on top. There is no price before you get in. For the same reason a taxi can be cheaper on an empty road and clearly more expensive at rush hour. With a transfer you know the price when you book.</p>
<h2>How to book</h2>
<p>Choose your route in the form, see the price for each vehicle and book in about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "flughafen-istanbul-taxi-preise-alle-stadtteile",
      title: "Taxipreise vom Flughafen Istanbul 2026: alle Stadtteile",
      desc: `Festpreise vom Flughafen Istanbul in jeden Stadtteil, ab €${lo} pro Fahrzeug: Limousine, Minivan und V-Klasse, mit Entfernung und Fahrzeit.`,
      lead: `Was kostet ein Taxi vom Flughafen Istanbul? Beim gelben Taxi lautet die ehrliche Antwort: "je nach Taxameter und Verkehr". Beim vorab gebuchten Transfer ist es ein fester Preis pro Fahrzeug. Hier sind unsere Preise in jeden Stadtteil Istanbuls, von €${lo} bis €${hi} in der Limousine.`,
      body: `<h2>Preise ab Flughafen Istanbul</h2>
<p>Alle Preise gelten für eine Fahrt, pro Fahrzeug (nicht pro Person), in Euro, inklusive Maut, Gepäck und Abholung in der Ankunftshalle. Fahrzeiten ohne dichten Verkehr.</p>
${istTable("de", ["Stadtteil", "Min.", "Limousine (1–3)", "Minivan (1–6)", "V-Klasse (1–6)"])}
<p>Ein Kleinbus für bis zu 13 Personen ist ebenfalls verfügbar; alle Strecken und Fahrzeuge finden Sie auf der <a href="${L.de.prices}">Preisseite</a>.</p>
{widget}
<h2>Was inklusive ist</h2>
<ul>
<li><strong>Abholung mit Namensschild:</strong> ${MEET.de}</li>
<li><strong>Flugverfolgung</strong> und die ersten ${E.wait} Minuten Wartezeit kostenlos.</li>
<li><strong>Maut und Gepäck</strong> im Preis; ein Kindersitz kostet €${E.seat}.</li>
<li><strong>Rückfahrten</strong> sind ${P.rules.returnDiscountPct}% günstiger, wenn Sie Hin- und Rückfahrt zusammen buchen.</li>
</ul>
${PK ? `<h2>Wann kostet es mehr?</h2>
<p>Abholungen am Flughafen Istanbul zwischen ${PK.from} und ${PK.to} Uhr, den verkehrsreichsten Stunden des Flughafens, kosten ${PK.pct}% mehr. Das Buchungsformular zeigt den Endpreis, bevor Sie bestätigen. Nachts und morgens gilt der normale Preis.</p>` : ""}
<h2>Und das gelbe Taxi?</h2>
<p>Istanbuler Taxis fahren nach Taxameter, der Preis hängt also von der Taxiklasse, dem Verkehr und der Route ab, und Maut kommt meist hinzu. Einen Preis vor der Fahrt gibt es nicht. Darum kann ein Taxi auf leerer Straße günstiger und im Berufsverkehr deutlich teurer sein. Beim Transfer kennen Sie den Preis schon bei der Buchung.</p>
<h2>So buchen Sie</h2>
<p>Wählen Sie Ihre Strecke im Formular, sehen Sie den Preis für jedes Fahrzeug und buchen Sie in etwa einer Minute: kein Konto, keine Vorauszahlung. Sie zahlen am Ende der Fahrt bar beim Fahrer.</p>
{widget}`
    },
    ru: {
      slug: "ceny-na-taksi-iz-aeroporta-stambula-vse-rayony",
      title: "Цены на такси из аэропорта Стамбула 2026: все районы",
      desc: `Фиксированные цены на трансфер из аэропорта Стамбула во все районы города, от €${lo} за машину: седан, минивэн и V-Class, расстояние и время в пути.`,
      lead: `Сколько стоит такси из аэропорта Стамбула? Для жёлтого такси честный ответ — «зависит от счётчика и пробок». Для заранее заказанного трансфера это фиксированная цена за машину. Вот наши цены во все районы Стамбула: от €${lo} до €${hi} на седане.`,
      body: `<h2>Цены из аэропорта Стамбула</h2>
<p>Все цены указаны в одну сторону, за машину (а не за человека), в евро, и включают платные дороги, багаж и встречу в зале прилёта. Время в пути — без сильных пробок.</p>
${istTable("ru", ["Район", "мин", "Седан (1–3)", "Минивэн (1–6)", "V-Class (1–6)"])}
<p>Есть и микроавтобус до 13 человек; все маршруты и автомобили — на <a href="${L.ru.prices}">странице цен</a>.</p>
{widget}
<h2>Что входит в цену</h2>
<ul>
<li><strong>Встреча с табличкой:</strong> ${MEET.ru}</li>
<li><strong>Отслеживание рейса</strong> и первые ${E.wait} минут ожидания бесплатно.</li>
<li><strong>Платные дороги и багаж</strong> включены; детское кресло — €${E.seat}.</li>
<li><strong>Обратная поездка</strong> на ${P.rules.returnDiscountPct}% дешевле, если заказать обе поездки вместе.</li>
</ul>
${PK ? `<h2>Когда дороже?</h2>
<p>Подача в аэропорту Стамбула с ${PK.from} до ${PK.to}, в самые загруженные часы аэропорта, стоит на ${PK.pct}% дороже. Форма заказа показывает итоговую цену до подтверждения. Ночью и утром действует обычная цена.</p>` : ""}
<h2>А жёлтое такси?</h2>
<p>Такси в Стамбуле работают по счётчику, поэтому цена зависит от класса такси, пробок и маршрута, а платные дороги обычно оплачиваются сверху. Цены до посадки нет. Поэтому на пустой дороге такси может выйти дешевле, а в час пик — заметно дороже. С трансфером вы знаете цену уже при заказе.</p>
<h2>Как заказать</h2>
<p>Выберите маршрут в форме, посмотрите цену для каждого автомобиля и закажите примерно за минуту: без регистрации и без предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "asaar-taksi-matar-istanbul-kull-almanatiq",
      title: "أسعار التاكسي من مطار إسطنبول 2026: كل المناطق",
      desc: `أسعار ثابتة للتوصيل من مطار إسطنبول إلى كل مناطق المدينة، من €${lo} للسيارة: سيدان وميني فان وV-Class، مع المسافة ومدة الرحلة.`,
      lead: `كم يكلف التاكسي من مطار إسطنبول؟ مع التاكسي الأصفر الجواب الصادق هو "حسب العدّاد والزحام". أما التوصيل المحجوز مسبقًا فسعره ثابت للسيارة. هذه أسعارنا إلى كل مناطق إسطنبول، من €${lo} إلى €${hi} بسيارة سيدان.`,
      body: `<h2>الأسعار من مطار إسطنبول</h2>
<p>كل الأسعار لاتجاه واحد، للسيارة وليس للشخص، باليورو، وتشمل رسوم الطرق والأمتعة والاستقبال في صالة الوصول. مدة الرحلة بدون زحام شديد.</p>
${istTable("ar", ["المنطقة", "دقيقة", "سيدان (1–3)", "ميني فان (1–6)", "V-Class (1–6)"])}
<p>تتوفر أيضًا حافلة صغيرة حتى 13 شخصًا؛ جميع المسارات والسيارات في <a href="${L.ar.prices}">صفحة الأسعار</a>.</p>
{widget}
<h2>ماذا يشمل السعر</h2>
<ul>
<li><strong>الاستقبال باللوحة:</strong> ينتظرك السائق في صالة الوصول عند المخرج الذي تحدده عند الحجز (عادة المخرج 13) ومعه لوحة باسمك.</li>
<li><strong>متابعة الرحلة الجوية</strong> وأول ${E.wait} دقيقة من الانتظار مجانًا.</li>
<li><strong>رسوم الطرق والأمتعة</strong> مشمولة؛ مقعد الأطفال €${E.seat}.</li>
<li><strong>رحلة العودة</strong> أرخص بنسبة ${P.rules.returnDiscountPct}% عند حجز الذهاب والعودة معًا.</li>
</ul>
${PK ? `<h2>متى يكون السعر أعلى؟</h2>
<p>الاستقبال في مطار إسطنبول بين ${PK.from} و${PK.to}، وهي ساعات الذروة في المطار، أغلى بنسبة ${PK.pct}%. يعرض نموذج الحجز السعر النهائي قبل التأكيد. في الليل والصباح يُطبق السعر العادي.</p>` : ""}
<h2>وماذا عن التاكسي الأصفر؟</h2>
<p>تعمل سيارات التاكسي في إسطنبول بالعدّاد، فالأجرة تعتمد على فئة التاكسي والزحام والطريق، وغالبًا تُضاف رسوم الطرق فوقها. لا يوجد سعر قبل الركوب. لذلك قد يكون التاكسي أرخص على طريق فارغ وأغلى بوضوح في ساعة الذروة. مع التوصيل تعرف السعر عند الحجز.</p>
<h2>طريقة الحجز</h2>
<p>اختر مسارك في النموذج، وشاهد السعر لكل سيارة، واحجز في دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  },
  {
    id: "ist-night-arrival",
    date: "2026-11-24",
    en: {
      slug: "arriving-at-istanbul-airport-at-night",
      title: "Arriving at Istanbul Airport at Night: A Practical Guide",
      desc: `Landing at Istanbul Airport late at night? Passport control, cash, SIM cards, metro and bus hours, taxis and a fixed-price transfer from €${E.taksim} per car.`,
      lead: `Istanbul Airport is one of the busiest hubs in the world, and many flights land between midnight and dawn. A late arrival is easy if you know what is open, what is not, and how you will get to your hotel before you step off the plane.`,
      body: `<h2>The short answer</h2>
<p>The airport itself never closes: passport control, baggage belts, exchange offices, cash machines and phone shops work through the night. What changes is getting into the city. The metro does not run all night, buses run less often, and the taxi rank can have a queue when several long-haul flights land together. A <strong>pre-booked transfer</strong> is the calmest option at night: your driver waits in arrivals with your name, and the price is fixed before you fly.</p>
<h2>Before you land</h2>
<ul>
<li><strong>Tell your hotel</strong> you will arrive late. Small hotels in Sultanahmet and Taksim often have a night bell or a short reception shift.</li>
<li><strong>Save your hotel address</strong> offline, in Turkish if you can, with the hotel phone number.</li>
<li><strong>Get an eSIM</strong> before the flight, or plan to buy a Turkish SIM at the shops in arrivals.</li>
<li><strong>Book your ride</strong> and note the meeting point.</li>
</ul>
<h2>Passport control and luggage</h2>
<p>At night the queues depend on how many flights land at once. Wide-body arrivals from Asia and the Gulf often come in waves, so allow 30 to 60 minutes from landing to the arrivals hall. If you need an e-Visa, have it printed or saved on your phone.</p>
{widget}
<h2>Money and phone</h2>
<p>Exchange offices and cash machines in the arrivals hall are open around the clock. Rates at the airport are usually weaker than in the city, so change only what you need for the first day. Phone shops for the main Turkish networks are also in arrivals.</p>
<h2>Getting to the city at night</h2>
<ul>
<li><strong>Metro (M11):</strong> the cheapest way, but it does not run through the night and you still need changes to reach the old city. Check the last train before you rely on it.</li>
<li><strong>Havaist bus:</strong> some lines keep running at night with longer gaps between buses, and you walk from the stop to your hotel.</li>
<li><strong>Taxi rank:</strong> available, but the fare runs on the meter and after a wave of landings there can be a queue. Families with several suitcases may need two cars.</li>
<li><strong>Private transfer:</strong> ${MEET.en} The driver follows your flight, so a delay changes nothing, and the first ${E.wait} minutes of waiting are free.</li>
</ul>
<h2>How long is the ride at night?</h2>
<p>Roads are much quieter after midnight. The ${K.sult[0]} km to Sultanahmet, about ${K.sult[1]} minutes in normal traffic, is often clearly faster at night. Taksim is about ${K.taksim[0]} km away.</p>
<h2>What does a night transfer cost?</h2>
<p>With us the price is the same at 3 am as at noon, because it is fixed when you book: <a href="${L.en.sult}">Sultanahmet €${E.sult}</a> and <a href="${L.en.taksim}">Taksim €${E.taksim}</a> in a sedan for up to 3 people, or €${E.sultVan} to Sultanahmet in a minivan for up to 6. The price is per car, not per person, and includes tolls and luggage. A child seat is €${E.seat}. All routes are on our <a href="${L.en.prices}">prices page</a>.</p>
<p>Booking with {brand} takes about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "nachts-am-flughafen-istanbul-ankommen",
      title: "Nachts am Flughafen Istanbul ankommen: der praktische Ratgeber",
      desc: `Späte Landung in Istanbul? Passkontrolle, Bargeld, SIM-Karte, Metro und Bus in der Nacht, Taxi und Transfer zum Festpreis ab €${E.taksim} pro Fahrzeug.`,
      lead: `Der Flughafen Istanbul ist eines der größten Drehkreuze der Welt, und viele Flüge landen zwischen Mitternacht und Morgengrauen. Eine späte Ankunft ist einfach, wenn Sie vorher wissen, was geöffnet ist und wie Sie ins Hotel kommen.`,
      body: `<h2>Kurz gesagt</h2>
<p>Der Flughafen schließt nie: Passkontrolle, Gepäckbänder, Wechselstuben, Geldautomaten und Handyläden sind die ganze Nacht offen. Schwieriger ist der Weg in die Stadt. Die Metro fährt nicht die ganze Nacht, Busse fahren seltener, und am Taxistand kann es eine Schlange geben, wenn mehrere Langstreckenflüge gleichzeitig landen. Am entspanntesten ist nachts ein <strong>vorab gebuchter Transfer</strong>: Ihr Fahrer wartet mit Namensschild in der Ankunftshalle, und der Preis steht vor dem Abflug fest.</p>
<h2>Vor der Landung</h2>
<ul>
<li><strong>Sagen Sie dem Hotel Bescheid</strong>, dass Sie spät ankommen. Kleine Hotels in Sultanahmet und Taksim haben nachts oft nur eine Klingel oder eine kurze Rezeptionsschicht.</li>
<li><strong>Speichern Sie die Hoteladresse</strong> offline, am besten auf Türkisch, mit der Telefonnummer des Hotels.</li>
<li><strong>Holen Sie sich eine eSIM</strong> vor dem Flug oder kaufen Sie eine türkische SIM-Karte in der Ankunftshalle.</li>
<li><strong>Buchen Sie Ihre Fahrt</strong> und notieren Sie den Treffpunkt.</li>
</ul>
<h2>Passkontrolle und Gepäck</h2>
<p>Nachts hängen die Wartezeiten davon ab, wie viele Flüge gleichzeitig landen. Großraumflugzeuge aus Asien und vom Golf kommen oft in Wellen, rechnen Sie also mit 30 bis 60 Minuten von der Landung bis zur Ankunftshalle. Falls Sie ein E-Visum brauchen, halten Sie es ausgedruckt oder auf dem Handy bereit.</p>
{widget}
<h2>Geld und Handy</h2>
<p>Wechselstuben und Geldautomaten in der Ankunftshalle sind rund um die Uhr geöffnet. Die Kurse am Flughafen sind meist schlechter als in der Stadt, tauschen Sie also nur, was Sie am ersten Tag brauchen. Läden der großen türkischen Mobilfunkanbieter finden Sie ebenfalls in der Ankunftshalle.</p>
<h2>Nachts in die Stadt</h2>
<ul>
<li><strong>Metro (M11):</strong> am günstigsten, fährt aber nicht die ganze Nacht, und bis zur Altstadt müssen Sie umsteigen. Prüfen Sie die letzte Abfahrt.</li>
<li><strong>Havaist-Bus:</strong> einige Linien fahren auch nachts, mit längeren Abständen, und von der Haltestelle gehen Sie zu Fuß zum Hotel.</li>
<li><strong>Taxistand:</strong> verfügbar, aber mit Taxameter, und nach einer Landewelle kann es eine Schlange geben. Familien mit viel Gepäck brauchen eventuell zwei Autos.</li>
<li><strong>Privattransfer:</strong> ${MEET.de} Der Fahrer verfolgt Ihren Flug, eine Verspätung ändert also nichts, und die ersten ${E.wait} Minuten Wartezeit sind kostenlos.</li>
</ul>
<h2>Wie lange dauert die Fahrt nachts?</h2>
<p>Nach Mitternacht sind die Straßen deutlich leerer. Die ${K.sult[0]} km nach Sultanahmet, bei normalem Verkehr etwa ${K.sult[1]} Minuten, gehen nachts oft spürbar schneller. Taksim liegt etwa ${K.taksim[0]} km entfernt.</p>
<h2>Was kostet ein Nachttransfer?</h2>
<p>Bei uns kostet die Fahrt um 3 Uhr nachts genauso viel wie mittags, denn der Preis wird bei der Buchung festgelegt: <a href="${L.de.sult}">Sultanahmet €${E.sult}</a> und <a href="${L.de.taksim}">Taksim €${E.taksim}</a> in der Limousine für bis zu 3 Personen, oder €${E.sultVan} nach Sultanahmet im Minivan für bis zu 6. Der Preis gilt pro Fahrzeug, nicht pro Person, inklusive Maut und Gepäck. Ein Kindersitz kostet €${E.seat}. Alle Strecken finden Sie auf unserer <a href="${L.de.prices}">Preisseite</a>.</p>
<p>Die Buchung bei {brand} dauert etwa eine Minute: kein Konto, keine Vorauszahlung. Sie zahlen am Ende der Fahrt bar beim Fahrer.</p>
{widget}`
    },
    ru: {
      slug: "nochnoy-prilet-v-aeroport-stambula",
      title: "Ночной прилёт в аэропорт Стамбула: практический гид",
      desc: `Прилетаете в Стамбул ночью? Паспортный контроль, деньги, SIM-карта, метро и автобусы ночью, такси и трансфер по фиксированной цене от €${E.taksim} за машину.`,
      lead: `Аэропорт Стамбула — один из крупнейших хабов мира, и много рейсов садится между полуночью и рассветом. Поздний прилёт пройдёт спокойно, если заранее знать, что работает ночью и как вы доберётесь до отеля.`,
      body: `<h2>Коротко</h2>
<p>Аэропорт не закрывается никогда: паспортный контроль, выдача багажа, обменники, банкоматы и салоны связи работают всю ночь. Сложнее добраться до города. Метро ходит не всю ночь, автобусы — реже, а на стоянке такси бывает очередь, когда одновременно садятся несколько дальнемагистральных рейсов. Ночью спокойнее всего <strong>заранее заказанный трансфер</strong>: водитель ждёт в зале прилёта с табличкой, а цена известна ещё до вылета.</p>
<h2>До посадки</h2>
<ul>
<li><strong>Предупредите отель</strong>, что приедете поздно. В небольших отелях Султанахмета и Таксима ночью часто работает только звонок или короткая смена ресепшена.</li>
<li><strong>Сохраните адрес отеля</strong> офлайн, лучше на турецком, вместе с телефоном отеля.</li>
<li><strong>Купите eSIM</strong> до вылета или турецкую SIM-карту в зале прилёта.</li>
<li><strong>Закажите поездку</strong> и запомните место встречи.</li>
</ul>
<h2>Паспортный контроль и багаж</h2>
<p>Ночью очереди зависят от того, сколько рейсов садится одновременно. Широкофюзеляжные самолёты из Азии и стран Залива часто прилетают волнами, поэтому закладывайте 30–60 минут от посадки до зала прилёта. Если нужна электронная виза, держите её распечатанной или в телефоне.</p>
{widget}
<h2>Деньги и связь</h2>
<p>Обменники и банкоматы в зале прилёта работают круглосуточно. Курс в аэропорту обычно хуже, чем в городе, поэтому меняйте только то, что нужно на первый день. Салоны основных турецких операторов тоже находятся в зале прилёта.</p>
<h2>Как добраться до города ночью</h2>
<ul>
<li><strong>Метро (M11):</strong> самый дешёвый вариант, но ходит не всю ночь, а до старого города нужны пересадки. Проверьте время последнего поезда.</li>
<li><strong>Автобус Havaist:</strong> некоторые линии работают и ночью, но с большими интервалами, а от остановки до отеля идти пешком.</li>
<li><strong>Стоянка такси:</strong> такси есть, но оплата по счётчику, а после волны прилётов бывает очередь. Семье с несколькими чемоданами может понадобиться две машины.</li>
<li><strong>Индивидуальный трансфер:</strong> ${MEET.ru} Водитель следит за рейсом, так что задержка ничего не меняет, а первые ${E.wait} минут ожидания бесплатны.</li>
</ul>
<h2>Сколько ехать ночью?</h2>
<p>После полуночи дороги заметно свободнее. ${K.sult[0]} км до Султанахмета, обычно около ${K.sult[1]} минут, ночью часто проезжаются заметно быстрее. До Таксима около ${K.taksim[0]} км.</p>
<h2>Сколько стоит ночной трансфер?</h2>
<p>У нас поездка в 3 часа ночи стоит столько же, сколько днём: цена фиксируется при заказе. <a href="${L.ru.sult}">Султанахмет €${E.sult}</a> и <a href="${L.ru.taksim}">Таксим €${E.taksim}</a> на седане до 3 человек или €${E.sultVan} до Султанахмета на минивэне до 6 человек. Цена за машину, а не за человека, включая платные дороги и багаж. Детское кресло — €${E.seat}. Все маршруты — на <a href="${L.ru.prices}">странице цен</a>.</p>
<p>Заказ в {brand} занимает около минуты: без регистрации и без предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "alwusul-ila-matar-istanbul-laylan",
      title: "الوصول إلى مطار إسطنبول ليلًا: دليل عملي",
      desc: `تصل إلى مطار إسطنبول في الليل؟ الجوازات والنقود وشريحة الهاتف والمترو والحافلات ليلًا والتاكسي، وتوصيل بسعر ثابت من €${E.taksim} للسيارة.`,
      lead: `مطار إسطنبول من أكبر مراكز العبور في العالم، وكثير من الرحلات تهبط بين منتصف الليل والفجر. يصبح الوصول المتأخر سهلًا إذا عرفت مسبقًا ما الذي يعمل في الليل وكيف ستصل إلى فندقك.`,
      body: `<h2>باختصار</h2>
<p>المطار لا يغلق أبدًا: الجوازات وسيور الأمتعة ومكاتب الصرافة وأجهزة الصراف الآلي ومحلات الهواتف تعمل طوال الليل. الصعوبة في الوصول إلى المدينة. المترو لا يعمل طوال الليل، والحافلات أقل تكرارًا، وقد يكون هناك طابور عند موقف التاكسي عندما تهبط عدة رحلات طويلة في الوقت نفسه. في الليل يكون <strong>التوصيل المحجوز مسبقًا</strong> هو الخيار الأكثر راحة: السائق ينتظرك في صالة الوصول ومعه لوحة باسمك، والسعر معروف قبل السفر.</p>
<h2>قبل الهبوط</h2>
<ul>
<li><strong>أخبر الفندق</strong> بأنك ستصل متأخرًا. كثير من الفنادق الصغيرة في السلطان أحمد وتقسيم يكون فيها جرس ليلي أو موظف استقبال لوقت قصير.</li>
<li><strong>احفظ عنوان الفندق</strong> بدون إنترنت، ويفضل بالتركية، مع رقم هاتف الفندق.</li>
<li><strong>احصل على شريحة eSIM</strong> قبل السفر، أو اشترِ شريحة تركية من محلات صالة الوصول.</li>
<li><strong>احجز رحلتك</strong> واحفظ مكان اللقاء.</li>
</ul>
<h2>الجوازات والأمتعة</h2>
<p>في الليل يعتمد الانتظار على عدد الرحلات التي تهبط معًا. الطائرات الكبيرة القادمة من آسيا والخليج تصل غالبًا على دفعات، لذلك احسب 30 إلى 60 دقيقة من الهبوط حتى صالة الوصول. وإذا كنت تحتاج إلى تأشيرة إلكترونية، فاحتفظ بها مطبوعة أو على هاتفك.</p>
{widget}
<h2>النقود والهاتف</h2>
<p>مكاتب الصرافة وأجهزة الصراف الآلي في صالة الوصول تعمل على مدار الساعة. أسعار الصرف في المطار عادة أقل من المدينة، فاصرف فقط ما تحتاجه لليوم الأول. ومحلات شركات الاتصالات التركية الرئيسية موجودة أيضًا في صالة الوصول.</p>
<h2>الوصول إلى المدينة ليلًا</h2>
<ul>
<li><strong>المترو (M11):</strong> الأرخص، لكنه لا يعمل طوال الليل، والوصول إلى المدينة القديمة يحتاج إلى تبديل. تأكد من موعد آخر قطار.</li>
<li><strong>حافلة هافايست:</strong> بعض الخطوط تعمل في الليل بفترات انتظار أطول، ومن المحطة تمشي إلى الفندق.</li>
<li><strong>موقف التاكسي:</strong> متوفر، لكن الأجرة بالعدّاد، وقد يكون هناك طابور بعد هبوط عدة رحلات. العائلة التي معها حقائب كثيرة قد تحتاج إلى سيارتين.</li>
<li><strong>التوصيل الخاص:</strong> ينتظرك السائق في صالة الوصول عند المخرج الذي تحدده عند الحجز (عادة المخرج 13) ومعه لوحة باسمك. يتابع السائق رحلتك، فلا يتغير شيء إذا تأخرت، وأول ${E.wait} دقيقة من الانتظار مجانية.</li>
</ul>
<h2>كم تستغرق الرحلة ليلًا؟</h2>
<p>الطرق بعد منتصف الليل أهدأ بكثير. مسافة ${K.sult[0]} كم إلى السلطان أحمد، التي تستغرق عادة حوالي ${K.sult[1]} دقيقة، تكون غالبًا أسرع بوضوح في الليل. وتقسيم على بعد حوالي ${K.taksim[0]} كم.</p>
<h2>كم يكلف التوصيل ليلًا؟</h2>
<p>عندنا سعر الرحلة في الثالثة فجرًا هو نفسه في الظهر، لأن السعر يُحدد عند الحجز: <a href="${L.ar.sult}">السلطان أحمد €${E.sult}</a> و<a href="${L.ar.taksim}">تقسيم €${E.taksim}</a> بسيارة سيدان حتى 3 أشخاص، أو €${E.sultVan} إلى السلطان أحمد بميني فان حتى 6 أشخاص. السعر للسيارة وليس للشخص، ويشمل رسوم الطرق والأمتعة. مقعد الأطفال €${E.seat}. جميع المسارات في <a href="${L.ar.prices}">صفحة الأسعار</a>.</p>
<p>يستغرق الحجز مع {brand} دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  },
  {
    id: "ist-to-sultanahmet",
    date: "2026-11-17",
    en: {
      slug: "istanbul-airport-to-sultanahmet-every-way-compared",
      title: "Istanbul Airport to Sultanahmet: Every Way Compared",
      desc: `Metro, Havaist bus, taxi or private transfer from Istanbul Airport to Sultanahmet: time, cost, changes and luggage compared. Fixed transfer price €${E.sult} per car.`,
      lead: `Sultanahmet, the old city with the Blue Mosque and Hagia Sophia, is about ${K.sult[0]} km from Istanbul Airport. There are four ways to get there, and the right one depends on your luggage, your arrival time and how many of you are travelling.`,
      body: `<h2>The short answer</h2>
<p>If you travel light and on a budget, the <strong>metro</strong> is the cheapest way, but it takes several changes. The <strong>Havaist bus</strong> is a simple middle option. A <strong>taxi</strong> needs no booking but runs on the meter. A <strong>private transfer</strong> takes you from the arrivals hall to your hotel door for a fixed price: with us €${E.sult} per car in a sedan.</p>
<h2>1. Metro</h2>
<p>The M11 metro starts under the airport terminal. To reach Sultanahmet you change at least twice, for example to the M2 at Gayrettepe and then to the Marmaray or the T1 tram near the old city. You pay with an Istanbulkart, which you can buy and top up at the machines in the airport station.</p>
<ul>
<li><strong>Good:</strong> the cheapest option, and no traffic.</li>
<li><strong>Less good:</strong> changes, stairs and crowded trains with suitcases; the last part to your hotel is on foot over cobblestones.</li>
</ul>
<h2>2. Havaist bus</h2>
<p>Havaist is the official airport bus. It leaves from the bus area below the arrivals hall and has a line towards the old city. It costs more than the metro but far less than a car.</p>
<ul>
<li><strong>Good:</strong> one seat, luggage in the hold, no changes.</li>
<li><strong>Less good:</strong> it is stuck in the same traffic as cars, runs on a timetable, and you still walk from the stop to your hotel.</li>
</ul>
{widget}
<h2>3. Taxi from the rank</h2>
<p>Taxis wait outside arrivals. You need no booking, but the fare runs on the meter, so traffic on the motorway or in the old city adds to the price. After a wave of landings there can be a queue, and a family with several suitcases may not fit in one car. Sultanahmet's narrow streets also mean some drivers stop short of the hotel.</p>
<h2>4. Private transfer</h2>
<p>${MEET.en} Your driver tracks your flight, so a delay changes nothing, and the first ${E.wait} minutes of waiting are free. The price is fixed per car, not per person, and includes traffic, motorway tolls and luggage. The ride takes about ${K.sult[1]} minutes without heavy traffic.</p>
<h2>Side by side</h2>
<table><thead><tr><th></th><th>Metro</th><th>Havaist</th><th>Taxi</th><th>Transfer</th></tr></thead><tbody>
<tr><td>Price</td><td>Lowest</td><td>Low</td><td>Meter</td><td>Fixed, from €${E.sult} per car</td></tr>
<tr><td>Changes</td><td>2 or more</td><td>None</td><td>None</td><td>None</td></tr>
<tr><td>To the hotel door</td><td>No</td><td>No</td><td>Usually</td><td>Yes</td></tr>
<tr><td>Luggage</td><td>Carry it yourself</td><td>In the hold</td><td>Limited space</td><td>Car chosen for your bags</td></tr>
<tr><td>Late at night</td><td>Limited</td><td>Limited</td><td>Yes</td><td>Yes, 24/7</td></tr>
</tbody></table>
<h2>What does a transfer cost?</h2>
<p>From Istanbul Airport to <a href="${L.en.sult}">Sultanahmet</a>: €${E.sult} in a sedan (up to 3 people), €${E.sultVan} in a minivan (up to 6), €${E.sultVip} in a Mercedes V-Class and €${E.sultBus} in a minibus for up to 13. A child seat is €${E.seat}. All routes are on our <a href="${L.en.prices}">prices page</a>.</p>
<h2>Which one should you choose?</h2>
<ul>
<li><strong>Metro or Havaist</strong> if you travel alone or as a couple with small bags, during the day.</li>
<li><strong>A private transfer</strong> after a long flight, at night, with children, with a group or with a lot of luggage.</li>
</ul>
<p>Booking with {brand} takes about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "flughafen-istanbul-nach-sultanahmet-alle-wege",
      title: "Vom Flughafen Istanbul nach Sultanahmet: alle Wege im Vergleich",
      desc: `Metro, Havaist, Taxi oder Privattransfer vom Flughafen Istanbul nach Sultanahmet: Zeit, Kosten und Gepäck im Vergleich. Festpreis €${E.sult} pro Fahrzeug.`,
      lead: `Sultanahmet, die Altstadt mit Blauer Moschee und Hagia Sophia, liegt etwa ${K.sult[0]} km vom Flughafen Istanbul entfernt. Es gibt vier Wege dorthin, und welcher passt, hängt von Gepäck, Ankunftszeit und Gruppengröße ab.`,
      body: `<h2>Kurz gesagt</h2>
<p>Mit wenig Gepäck und kleinem Budget ist die <strong>Metro</strong> am günstigsten, aber mit mehrmaligem Umsteigen. Der <strong>Havaist-Bus</strong> ist ein einfacher Mittelweg. Ein <strong>Taxi</strong> braucht keine Buchung, fährt aber nach Taxameter. Ein <strong>Privattransfer</strong> bringt Sie zum Festpreis von der Ankunftshalle bis vor die Hoteltür: bei uns €${E.sult} pro Fahrzeug in der Limousine.</p>
<h2>1. Metro</h2>
<p>Die Metro M11 fährt direkt unter dem Terminal ab. Nach Sultanahmet steigen Sie mindestens zweimal um, zum Beispiel in Gayrettepe in die M2 und dann in den Marmaray oder die Straßenbahn T1 nahe der Altstadt. Bezahlt wird mit der Istanbulkart, die Sie an den Automaten im Flughafenbahnhof kaufen und aufladen.</p>
<ul>
<li><strong>Vorteil:</strong> am günstigsten und kein Stau.</li>
<li><strong>Nachteil:</strong> Umsteigen, Treppen und volle Züge mit Koffern; das letzte Stück zum Hotel geht zu Fuß über Kopfsteinpflaster.</li>
</ul>
<h2>2. Havaist-Bus</h2>
<p>Havaist ist der offizielle Flughafenbus. Er fährt im Busbereich unter der Ankunftshalle ab und hat eine Linie Richtung Altstadt. Er kostet mehr als die Metro, aber viel weniger als ein Auto.</p>
<ul>
<li><strong>Vorteil:</strong> ein Sitzplatz, Gepäck im Laderaum, kein Umsteigen.</li>
<li><strong>Nachteil:</strong> steht im selben Stau wie Autos, fährt nach Fahrplan, und von der Haltestelle zum Hotel gehen Sie zu Fuß.</li>
</ul>
{widget}
<h2>3. Taxi vom Taxistand</h2>
<p>Taxis warten vor der Ankunftshalle. Sie brauchen keine Buchung, aber es wird nach Taxameter abgerechnet, Stau auf der Autobahn oder in der Altstadt erhöht also den Preis. Nach einer Welle von Landungen gibt es oft eine Schlange, und eine Familie mit mehreren Koffern passt nicht immer in ein Auto. In den engen Gassen von Sultanahmet halten manche Fahrer auch vor dem Hotel an.</p>
<h2>4. Privattransfer</h2>
<p>${MEET.de} Ihr Fahrer verfolgt Ihren Flug, eine Verspätung ändert also nichts, und die ersten ${E.wait} Minuten Wartezeit sind kostenlos. Der Preis gilt pro Fahrzeug, nicht pro Person, und schließt Stau, Autobahngebühren und Gepäck ein. Die Fahrt dauert ohne starken Verkehr etwa ${K.sult[1]} Minuten.</p>
<h2>Im Vergleich</h2>
<table><thead><tr><th></th><th>Metro</th><th>Havaist</th><th>Taxi</th><th>Transfer</th></tr></thead><tbody>
<tr><td>Preis</td><td>Am niedrigsten</td><td>Niedrig</td><td>Taxameter</td><td>Festpreis, ab €${E.sult} pro Fahrzeug</td></tr>
<tr><td>Umsteigen</td><td>2 oder mehr</td><td>Keins</td><td>Keins</td><td>Keins</td></tr>
<tr><td>Bis zur Hoteltür</td><td>Nein</td><td>Nein</td><td>Meist</td><td>Ja</td></tr>
<tr><td>Gepäck</td><td>Selbst tragen</td><td>Im Laderaum</td><td>Wenig Platz</td><td>Fahrzeug passend zum Gepäck</td></tr>
<tr><td>Spät nachts</td><td>Eingeschränkt</td><td>Eingeschränkt</td><td>Ja</td><td>Ja, rund um die Uhr</td></tr>
</tbody></table>
<h2>Was kostet ein Transfer?</h2>
<p>Vom Flughafen Istanbul nach <a href="${L.de.sult}">Sultanahmet</a>: €${E.sult} in der Limousine (bis 3 Personen), €${E.sultVan} im Minivan (bis 6), €${E.sultVip} in der Mercedes V-Klasse und €${E.sultBus} im Kleinbus für bis zu 13. Ein Kindersitz kostet €${E.seat}. Alle Strecken finden Sie auf unserer <a href="${L.de.prices}">Preisseite</a>.</p>
<h2>Was sollten Sie wählen?</h2>
<ul>
<li><strong>Metro oder Havaist</strong>, wenn Sie allein oder zu zweit mit kleinem Gepäck tagsüber reisen.</li>
<li><strong>Einen Privattransfer</strong> nach einem langen Flug, nachts, mit Kindern, als Gruppe oder mit viel Gepäck.</li>
</ul>
<p>Die Buchung bei {brand} dauert etwa eine Minute: ohne Konto und ohne Vorauszahlung. Sie bezahlen den Fahrer am Ende der Fahrt in bar.</p>
{widget}`
    },
    ru: {
      slug: "iz-aeroporta-stambula-v-sultanahmet-vse-sposoby",
      title: "Из аэропорта Стамбула в Султанахмет: все способы",
      desc: `Метро, автобус Havaist, такси или трансфер из аэропорта Стамбула в Султанахмет: время, цена, пересадки и багаж. Трансфер по фиксированной цене €${E.sult} за машину.`,
      lead: `Султанахмет, старый город с Голубой мечетью и Святой Софией, находится примерно в ${K.sult[0]} км от аэропорта Стамбула. Добраться туда можно четырьмя способами, и выбор зависит от багажа, времени прилёта и количества человек.`,
      body: `<h2>Коротко</h2>
<p>Если у вас мало вещей и небольшой бюджет, дешевле всего <strong>метро</strong>, но с несколькими пересадками. <strong>Автобус Havaist</strong> — простой средний вариант. <strong>Такси</strong> не нужно бронировать, но оплата по счётчику. <strong>Индивидуальный трансфер</strong> довезёт вас из зала прилёта до дверей отеля по фиксированной цене: у нас €${E.sult} за машину на седане.</p>
<h2>1. Метро</h2>
<p>Линия метро M11 начинается прямо под терминалом. До Султанахмета нужно минимум две пересадки, например на M2 в Гайреттепе, а затем на Мармарай или трамвай T1 рядом со старым городом. Оплата картой Istanbulkart, её можно купить и пополнить в автоматах на станции аэропорта.</p>
<ul>
<li><strong>Плюсы:</strong> самый дешёвый вариант, без пробок.</li>
<li><strong>Минусы:</strong> пересадки, лестницы и переполненные вагоны с чемоданами; последний отрезок до отеля пешком по брусчатке.</li>
</ul>
<h2>2. Автобус Havaist</h2>
<p>Havaist — официальный автобус аэропорта. Он отправляется из автобусной зоны под залом прилёта, есть линия в сторону старого города. Дороже метро, но намного дешевле машины.</p>
<ul>
<li><strong>Плюсы:</strong> одно место, багаж в багажном отделении, без пересадок.</li>
<li><strong>Минусы:</strong> стоит в тех же пробках, что и машины, ходит по расписанию, а от остановки до отеля всё равно идти пешком.</li>
</ul>
{widget}
<h2>3. Такси со стоянки</h2>
<p>Такси ждут у выхода из зала прилёта. Бронировать не нужно, но оплата по счётчику, поэтому пробки на трассе или в старом городе увеличивают цену. После волны прилётов бывает очередь, а семья с несколькими чемоданами может не поместиться в одну машину. На узких улицах Султанахмета некоторые водители высаживают, не доезжая до отеля.</p>
<h2>4. Индивидуальный трансфер</h2>
<p>${MEET.ru} Водитель следит за рейсом, поэтому задержка ничего не меняет, а первые ${E.wait} минут ожидания бесплатны. Цена указана за машину, а не за человека, и включает пробки, платные дороги и багаж. Дорога занимает около ${K.sult[1]} минут без сильных пробок.</p>
<h2>Сравнение</h2>
<table><thead><tr><th></th><th>Метро</th><th>Havaist</th><th>Такси</th><th>Трансфер</th></tr></thead><tbody>
<tr><td>Цена</td><td>Самая низкая</td><td>Низкая</td><td>Счётчик</td><td>Фиксированная, от €${E.sult} за машину</td></tr>
<tr><td>Пересадки</td><td>2 и больше</td><td>Нет</td><td>Нет</td><td>Нет</td></tr>
<tr><td>До дверей отеля</td><td>Нет</td><td>Нет</td><td>Обычно</td><td>Да</td></tr>
<tr><td>Багаж</td><td>Несёте сами</td><td>В багажном отделении</td><td>Мало места</td><td>Машина под ваш багаж</td></tr>
<tr><td>Поздно ночью</td><td>Ограниченно</td><td>Ограниченно</td><td>Да</td><td>Да, круглосуточно</td></tr>
</tbody></table>
<h2>Сколько стоит трансфер?</h2>
<p>Из аэропорта Стамбула в <a href="${L.ru.sult}">Султанахмет</a>: €${E.sult} на седане (до 3 человек), €${E.sultVan} на минивэне (до 6), €${E.sultVip} на Mercedes V-Class и €${E.sultBus} на микроавтобусе до 13 человек. Детское кресло — €${E.seat}. Все маршруты — на <a href="${L.ru.prices}">странице цен</a>.</p>
<h2>Что выбрать?</h2>
<ul>
<li><strong>Метро или Havaist</strong>, если вы едете один или вдвоём с небольшим багажом днём.</li>
<li><strong>Индивидуальный трансфер</strong> после долгого перелёта, ночью, с детьми, компанией или с большим багажом.</li>
</ul>
<p>Заказ в {brand} занимает около минуты: без регистрации и предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "min-matar-istanbul-ila-alsultan-ahmad-kull-alturuq",
      title: "من مطار إسطنبول إلى السلطان أحمد: مقارنة بين كل الطرق",
      desc: `المترو أو حافلة هافايست أو التاكسي أو التوصيل الخاص من مطار إسطنبول إلى السلطان أحمد: الوقت والتكلفة والتبديل والأمتعة. توصيل بسعر ثابت €${E.sult} للسيارة.`,
      lead: `تقع منطقة السلطان أحمد، المدينة القديمة التي تضم المسجد الأزرق وآيا صوفيا، على بعد حوالي ${K.sult[0]} كم من مطار إسطنبول. هناك أربع طرق للوصول إليها، والخيار المناسب يعتمد على أمتعتك ووقت وصولك وعدد المسافرين.`,
      body: `<h2>باختصار</h2>
<p>إذا كانت أمتعتك قليلة وميزانيتك محدودة، فإن <strong>المترو</strong> هو الأرخص لكنه يتطلب عدة تبديلات. <strong>حافلة هافايست</strong> خيار وسط بسيط. <strong>التاكسي</strong> لا يحتاج إلى حجز لكن الأجرة بالعدّاد. أما <strong>التوصيل الخاص</strong> فيأخذك من صالة الوصول إلى باب الفندق بسعر ثابت: عندنا €${E.sult} للسيارة السيدان.</p>
<h2>1. المترو</h2>
<p>يبدأ خط المترو M11 تحت مبنى المطار مباشرة. للوصول إلى السلطان أحمد تحتاج إلى تبديلين على الأقل، مثلًا إلى خط M2 في محطة غيرتبه، ثم إلى قطار مرمراي أو ترام T1 قرب المدينة القديمة. تدفع ببطاقة إسطنبول كارت التي يمكنك شراؤها وشحنها من أجهزة محطة المطار.</p>
<ul>
<li><strong>الإيجابيات:</strong> الأرخص وبدون زحام.</li>
<li><strong>السلبيات:</strong> تبديلات وسلالم وقطارات مزدحمة مع الحقائب، والجزء الأخير إلى الفندق سيرًا على الأقدام فوق الحجارة.</li>
</ul>
<h2>2. حافلة هافايست</h2>
<p>هافايست هي حافلة المطار الرسمية. تنطلق من منطقة الحافلات أسفل صالة الوصول، ولها خط باتجاه المدينة القديمة. سعرها أعلى من المترو لكنه أقل بكثير من السيارة.</p>
<ul>
<li><strong>الإيجابيات:</strong> مقعد واحد، والأمتعة في صندوق الحافلة، وبدون تبديل.</li>
<li><strong>السلبيات:</strong> تقف في الزحام نفسه مثل السيارات، وتعمل حسب جدول مواعيد، وتمشي من المحطة إلى الفندق.</li>
</ul>
{widget}
<h2>3. التاكسي من الموقف</h2>
<p>تنتظر سيارات التاكسي أمام صالة الوصول. لا تحتاج إلى حجز، لكن الأجرة بالعدّاد، لذلك يرفع الزحام على الطريق السريع أو في المدينة القديمة السعر. بعد وصول عدة رحلات قد يكون هناك طابور، وقد لا تتسع سيارة واحدة لعائلة معها عدة حقائب. وفي شوارع السلطان أحمد الضيقة يتوقف بعض السائقين قبل الفندق.</p>
<h2>4. التوصيل الخاص</h2>
<p>ينتظرك السائق في صالة الوصول عند المخرج المحدد في الحجز (عادة المخرج 13) حاملًا لوحة باسمك. يتابع السائق رحلتك الجوية، فلا يغيّر التأخير شيئًا، وأول ${E.wait} دقيقة من الانتظار مجانية. السعر للسيارة وليس للشخص، ويشمل الزحام ورسوم الطرق والأمتعة. تستغرق الرحلة حوالي ${K.sult[1]} دقيقة بدون زحام شديد.</p>
<h2>مقارنة سريعة</h2>
<table><thead><tr><th></th><th>المترو</th><th>هافايست</th><th>التاكسي</th><th>التوصيل</th></tr></thead><tbody>
<tr><td>السعر</td><td>الأقل</td><td>منخفض</td><td>بالعدّاد</td><td>ثابت، من €${E.sult} للسيارة</td></tr>
<tr><td>التبديل</td><td>مرتان أو أكثر</td><td>لا</td><td>لا</td><td>لا</td></tr>
<tr><td>حتى باب الفندق</td><td>لا</td><td>لا</td><td>غالبًا</td><td>نعم</td></tr>
<tr><td>الأمتعة</td><td>تحملها بنفسك</td><td>في صندوق الحافلة</td><td>مساحة محدودة</td><td>سيارة تناسب أمتعتك</td></tr>
<tr><td>في وقت متأخر من الليل</td><td>محدود</td><td>محدود</td><td>نعم</td><td>نعم، على مدار الساعة</td></tr>
</tbody></table>
<h2>كم يكلف التوصيل؟</h2>
<p>من مطار إسطنبول إلى <a href="${L.ar.sult}">السلطان أحمد</a>: €${E.sult} بسيارة سيدان (حتى 3 أشخاص)، و€${E.sultVan} بميني فان (حتى 6)، و€${E.sultVip} بمرسيدس V-Class، و€${E.sultBus} بميني باص حتى 13 شخصًا. مقعد الأطفال €${E.seat}. جميع المسارات في <a href="${L.ar.prices}">صفحة الأسعار</a>.</p>
<h2>ماذا تختار؟</h2>
<ul>
<li><strong>المترو أو هافايست</strong> إذا كنت مسافرًا وحدك أو مع شخص آخر بأمتعة صغيرة في النهار.</li>
<li><strong>التوصيل الخاص</strong> بعد رحلة طويلة، أو في الليل، أو مع الأطفال، أو مع مجموعة، أو مع أمتعة كثيرة.</li>
</ul>
<p>يستغرق الحجز مع {brand} دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  },
  {
    id: "uber-taxi-transfer",
    date: "2026-11-10",
    en: {
      slug: "uber-taxi-or-private-transfer-in-istanbul",
      title: "Uber, Taxi or Private Transfer in Istanbul: Which Is Best?",
      desc: `Does Uber work in Istanbul? How Uber, street taxis and private transfers compare on price, waiting, luggage and safety, with fixed transfer prices from €${E.taksim} per car.`,
      lead: "Many visitors open the Uber app when they land in Istanbul and are surprised by what they get. Here is how Uber actually works in Istanbul, how it compares with a street taxi and a pre-booked transfer, and which one fits your trip.",
      body: `<h2>Does Uber work in Istanbul?</h2>
<p>Yes, but not the way it does in most cities. In Istanbul, Uber does not use private drivers in their own cars. The app books a <strong>licensed city taxi</strong>: a yellow taxi, a turquoise taxi (a slightly higher tariff) or a black taxi (the most expensive). The fare is calculated by the <strong>taxi meter</strong>, so the price in the app is only an estimate. Local apps such as BiTaksi work the same way.</p>
<p>In practice that means Uber in Istanbul is a way to call a taxi, not a different kind of service. Traffic, detours and waiting time still go on the meter.</p>
<h2>Street taxi from the rank</h2>
<p>At Istanbul Airport and Sabiha Gökçen there are taxi ranks outside arrivals. You do not need a booking, but after a busy wave of flights there is often a queue, and a family with four suitcases may not fit in one yellow car. The fare is metered, and some drivers prefer long rides or cash only. For trips in the city, finding a free taxi at rush hour or in the rain can take a long time.</p>
{widget}
<h2>Private transfer</h2>
<p>With a pre-booked transfer you know the price before you travel, and it does not change in traffic. Your driver tracks your flight, waits in the arrivals hall with your name on a sign and helps with your luggage. You choose the car for your group: a sedan for up to 3 people, a minivan or Mercedes V-Class for up to 6 and a minibus for up to 13.</p>
<h2>Side by side</h2>
<table><thead><tr><th></th><th>Uber</th><th>Street taxi</th><th>Private transfer</th></tr></thead><tbody>
<tr><td>Price</td><td>Meter, estimate in the app</td><td>Meter</td><td>Fixed, known in advance</td></tr>
<tr><td>Traffic</td><td>You pay for it</td><td>You pay for it</td><td>Included</td></tr>
<tr><td>Meeting point</td><td>Kerb, you find the car</td><td>Taxi rank queue</td><td>Arrivals hall, name sign</td></tr>
<tr><td>Flight delay</td><td>You rebook</td><td>No booking</td><td>${E.wait} min free waiting, flight tracked</td></tr>
<tr><td>Groups and luggage</td><td>Usually a standard car</td><td>Usually a standard car</td><td>Car chosen for your group</td></tr>
<tr><td>Child seat</td><td>Rarely</td><td>Rarely</td><td>On request (€${E.seat})</td></tr>
</tbody></table>
<h2>What does it cost from the airport?</h2>
<p>From Istanbul Airport to Sultanahmet is about ${K.sult[0]} km, and to Taksim about ${K.taksim[0]} km. With us the price is per car, not per person: <a href="${L.en.sult}">Sultanahmet €${E.sult}</a>, <a href="${L.en.taksim}">Taksim €${E.taksim}</a> in a sedan, or €${E.sultVan} to Sultanahmet in a minivan for up to 6. From Sabiha Gökçen, <a href="${L.en.kadikoy}">Kadıköy is €${E.kadikoy}</a>. With a taxi or Uber the final price depends on the meter and the traffic on the day. All fixed prices are on our <a href="${L.en.prices}">prices page</a>.</p>
<h2>Which one should you choose?</h2>
<ul>
<li><strong>Uber or a taxi</strong> is fine for a short ride in the city during the day, when you travel light and know where you are going.</li>
<li><strong>A private transfer</strong> is the better choice after a long flight, at night, with children or a group, with a lot of luggage, or when you want to know the price before you go.</li>
</ul>
<p>Booking a transfer with {brand} takes about a minute: no account and no payment up front. You pay the driver in cash at the end of the ride.</p>
{widget}`
    },
    de: {
      slug: "uber-taxi-oder-privattransfer-in-istanbul",
      title: "Uber, Taxi oder Privattransfer in Istanbul: Was ist besser?",
      desc: `Gibt es Uber in Istanbul? Uber, Taxi und Privattransfer im Vergleich: Preis, Wartezeit, Gepäck und Sicherheit. Transfer zum Festpreis ab €${E.taksim} pro Fahrzeug.`,
      lead: "Viele Reisende öffnen nach der Landung in Istanbul die Uber-App und sind überrascht. So funktioniert Uber in Istanbul wirklich, so schneidet es gegen Taxi und vorgebuchten Transfer ab, und das passt zu Ihrer Reise.",
      body: `<h2>Gibt es Uber in Istanbul?</h2>
<p>Ja, aber anders als in den meisten Städten. In Istanbul fahren über Uber keine Privatfahrer mit eigenem Auto. Die App bestellt ein <strong>lizenziertes Stadttaxi</strong>: ein gelbes Taxi, ein türkisfarbenes Taxi (etwas höherer Tarif) oder ein schwarzes Taxi (am teuersten). Der Fahrpreis wird über das <strong>Taxameter</strong> berechnet, der Preis in der App ist also nur eine Schätzung. Lokale Apps wie BiTaksi funktionieren genauso.</p>
<p>Uber ist in Istanbul also nur ein Weg, ein Taxi zu rufen, kein anderer Service. Stau, Umwege und Wartezeit laufen weiter über das Taxameter.</p>
<h2>Taxi vom Taxistand</h2>
<p>Am Flughafen Istanbul und in Sabiha Gökçen gibt es Taxistände vor der Ankunftshalle. Sie brauchen keine Buchung, aber nach einer Welle von Landungen gibt es oft eine Schlange, und eine Familie mit vier Koffern passt nicht immer in ein gelbes Taxi. Gefahren wird nach Taxameter, und manche Fahrer bevorzugen lange Fahrten oder nur Bargeld. In der Stadt kann es zur Rushhour oder bei Regen lange dauern, ein freies Taxi zu finden.</p>
{widget}
<h2>Privattransfer</h2>
<p>Bei einem vorgebuchten Transfer kennen Sie den Preis vor der Fahrt, und er ändert sich im Stau nicht. Ihr Fahrer verfolgt Ihren Flug, wartet mit einem Namensschild in der Ankunftshalle und hilft mit dem Gepäck. Sie wählen das Fahrzeug für Ihre Gruppe: Limousine für bis zu 3 Personen, Minivan oder Mercedes V-Klasse für bis zu 6 und Kleinbus für bis zu 13.</p>
<h2>Im Vergleich</h2>
<table><thead><tr><th></th><th>Uber</th><th>Taxi</th><th>Privattransfer</th></tr></thead><tbody>
<tr><td>Preis</td><td>Taxameter, Schätzung in der App</td><td>Taxameter</td><td>Festpreis, vorher bekannt</td></tr>
<tr><td>Stau</td><td>Zahlen Sie mit</td><td>Zahlen Sie mit</td><td>Inklusive</td></tr>
<tr><td>Treffpunkt</td><td>Bordstein, Sie suchen das Auto</td><td>Schlange am Taxistand</td><td>Ankunftshalle, Namensschild</td></tr>
<tr><td>Flugverspätung</td><td>Neu bestellen</td><td>Keine Buchung</td><td>${E.wait} Min. kostenlose Wartezeit, Flug wird verfolgt</td></tr>
<tr><td>Gruppen und Gepäck</td><td>Meist ein normales Auto</td><td>Meist ein normales Auto</td><td>Fahrzeug passend zur Gruppe</td></tr>
<tr><td>Kindersitz</td><td>Selten</td><td>Selten</td><td>Auf Anfrage (€${E.seat})</td></tr>
</tbody></table>
<h2>Was kostet die Fahrt vom Flughafen?</h2>
<p>Vom Flughafen Istanbul nach Sultanahmet sind es etwa ${K.sult[0]} km, nach Taksim etwa ${K.taksim[0]} km. Bei uns gilt der Preis pro Fahrzeug, nicht pro Person: <a href="${L.de.sult}">Sultanahmet €${E.sult}</a>, <a href="${L.de.taksim}">Taksim €${E.taksim}</a> in der Limousine oder €${E.sultVan} nach Sultanahmet im Minivan für bis zu 6 Personen. Von Sabiha Gökçen kostet <a href="${L.de.kadikoy}">Kadıköy €${E.kadikoy}</a>. Mit Taxi oder Uber hängt der Endpreis vom Taxameter und vom Verkehr ab. Alle Festpreise finden Sie auf unserer <a href="${L.de.prices}">Preisseite</a>.</p>
<h2>Was sollten Sie wählen?</h2>
<ul>
<li><strong>Uber oder Taxi</strong> passt für kurze Fahrten in der Stadt tagsüber, mit wenig Gepäck und bekanntem Ziel.</li>
<li><strong>Ein Privattransfer</strong> ist besser nach einem langen Flug, nachts, mit Kindern oder einer Gruppe, mit viel Gepäck oder wenn Sie den Preis vorher kennen möchten.</li>
</ul>
<p>Die Buchung bei {brand} dauert etwa eine Minute: ohne Konto und ohne Vorauszahlung. Sie bezahlen den Fahrer am Ende der Fahrt in bar.</p>
{widget}`
    },
    ru: {
      slug: "uber-taksi-ili-transfer-v-stambule",
      title: "Uber, такси или трансфер в Стамбуле: что выбрать?",
      desc: `Работает ли Uber в Стамбуле? Сравниваем Uber, такси и индивидуальный трансфер: цена, ожидание, багаж и безопасность. Трансфер по фиксированной цене от €${E.taksim} за машину.`,
      lead: "Многие туристы после посадки в Стамбуле открывают Uber и удивляются результату. Рассказываем, как на самом деле работает Uber в Стамбуле, чем он отличается от обычного такси и заказанного трансфера и что подойдёт именно вам.",
      body: `<h2>Работает ли Uber в Стамбуле?</h2>
<p>Да, но не так, как в большинстве городов. В Стамбуле через Uber не ездят частные водители на своих машинах. Приложение вызывает <strong>лицензированное городское такси</strong>: жёлтое, бирюзовое (тариф чуть выше) или чёрное (самое дорогое). Стоимость считает <strong>счётчик</strong>, поэтому цена в приложении только примерная. Местные приложения, например BiTaksi, работают так же.</p>
<p>То есть Uber в Стамбуле — это просто способ вызвать такси, а не другой сервис. Пробки, объезды и ожидание по-прежнему идут по счётчику.</p>
<h2>Такси со стоянки</h2>
<p>В аэропорту Стамбула и в Сабихе Гёкчен у выхода из зала прилёта есть стоянки такси. Бронировать ничего не нужно, но после волны прилётов там часто очередь, а семья с четырьмя чемоданами может не поместиться в одну жёлтую машину. Оплата по счётчику, и некоторые водители предпочитают дальние поездки или только наличные. В городе в час пик или в дождь поймать свободное такси бывает очень долго.</p>
{widget}
<h2>Индивидуальный трансфер</h2>
<p>При заранее заказанном трансфере вы знаете цену до поездки, и она не меняется в пробке. Водитель следит за рейсом, ждёт в зале прилёта с табличкой с вашим именем и помогает с багажом. Машину вы выбираете под свою компанию: седан до 3 человек, минивэн или Mercedes V-Class до 6 и микроавтобус до 13.</p>
<h2>Сравнение</h2>
<table><thead><tr><th></th><th>Uber</th><th>Такси</th><th>Трансфер</th></tr></thead><tbody>
<tr><td>Цена</td><td>Счётчик, примерная цена в приложении</td><td>Счётчик</td><td>Фиксированная, известна заранее</td></tr>
<tr><td>Пробки</td><td>Платите вы</td><td>Платите вы</td><td>Включены</td></tr>
<tr><td>Место встречи</td><td>У обочины, ищете машину сами</td><td>Очередь на стоянке</td><td>Зал прилёта, табличка с именем</td></tr>
<tr><td>Задержка рейса</td><td>Вызываете заново</td><td>Без брони</td><td>${E.wait} мин бесплатного ожидания, рейс отслеживается</td></tr>
<tr><td>Группа и багаж</td><td>Обычно стандартная машина</td><td>Обычно стандартная машина</td><td>Машина под вашу группу</td></tr>
<tr><td>Детское кресло</td><td>Редко</td><td>Редко</td><td>По запросу (€${E.seat})</td></tr>
</tbody></table>
<h2>Сколько стоит дорога из аэропорта?</h2>
<p>От аэропорта Стамбула до Султанахмета около ${K.sult[0]} км, до Таксима около ${K.taksim[0]} км. У нас цена за машину, а не за человека: <a href="${L.ru.sult}">Султанахмет €${E.sult}</a>, <a href="${L.ru.taksim}">Таксим €${E.taksim}</a> на седане или €${E.sultVan} до Султанахмета на минивэне до 6 человек. Из Сабихи Гёкчен <a href="${L.ru.kadikoy}">до Кадыкёя €${E.kadikoy}</a>. На такси или Uber итоговая цена зависит от счётчика и пробок в этот день. Все фиксированные цены — на <a href="${L.ru.prices}">странице цен</a>.</p>
<h2>Что выбрать?</h2>
<ul>
<li><strong>Uber или такси</strong> подойдут для короткой поездки по городу днём, когда у вас мало вещей и вы знаете, куда едете.</li>
<li><strong>Индивидуальный трансфер</strong> лучше после долгого перелёта, ночью, с детьми или компанией, с большим багажом или когда хочется знать цену заранее.</li>
</ul>
<p>Заказ трансфера в {brand} занимает около минуты: без регистрации и предоплаты. Вы платите водителю наличными в конце поездки.</p>
{widget}`
    },
    ar: {
      slug: "uber-am-taxi-am-tawsil-khas-fi-istanbul",
      title: "أوبر أم تاكسي أم توصيل خاص في إسطنبول: أيها الأفضل؟",
      desc: `هل يعمل أوبر في إسطنبول؟ مقارنة بين أوبر والتاكسي والتوصيل الخاص من حيث السعر والانتظار والأمتعة والأمان، مع توصيل بسعر ثابت من €${E.taksim} للسيارة.`,
      lead: "يفتح كثير من الزوار تطبيق أوبر بعد الهبوط في إسطنبول ويتفاجؤون بما يحصلون عليه. إليك كيف يعمل أوبر فعلًا في إسطنبول، وكيف يقارن بالتاكسي العادي والتوصيل المحجوز مسبقًا، وأيها يناسب رحلتك.",
      body: `<h2>هل يعمل أوبر في إسطنبول؟</h2>
<p>نعم، لكن ليس كما في معظم المدن. في إسطنبول لا يعمل أوبر مع سائقين خاصين بسياراتهم. التطبيق يطلب لك <strong>تاكسي مرخصًا من المدينة</strong>: تاكسي أصفر، أو تاكسي فيروزي (تعرفة أعلى قليلًا)، أو تاكسي أسود (الأغلى). تُحسب الأجرة <strong>بالعدّاد</strong>، لذلك فإن السعر في التطبيق تقديري فقط. التطبيقات المحلية مثل BiTaksi تعمل بالطريقة نفسها.</p>
<p>أي أن أوبر في إسطنبول مجرد وسيلة لطلب تاكسي، وليس خدمة مختلفة. الزحام والطرق الأطول ووقت الانتظار كلها تُحسب على العدّاد.</p>
<h2>التاكسي من الموقف</h2>
<p>في مطار إسطنبول ومطار صبيحة كوكجن توجد مواقف تاكسي أمام صالة الوصول. لا تحتاج إلى حجز، لكن بعد وصول عدة رحلات يكون هناك طابور في الغالب، وقد لا تتسع سيارة صفراء واحدة لعائلة معها أربع حقائب. الأجرة بالعدّاد، وبعض السائقين يفضلون المشاوير الطويلة أو الدفع نقدًا فقط. وفي المدينة قد يستغرق العثور على تاكسي فارغ وقتًا طويلًا في ساعات الذروة أو تحت المطر.</p>
{widget}
<h2>التوصيل الخاص</h2>
<p>مع التوصيل المحجوز مسبقًا تعرف السعر قبل الرحلة، ولا يتغير في الزحام. يتابع السائق رحلتك الجوية، وينتظرك في صالة الوصول حاملًا لوحة باسمك، ويساعدك في الأمتعة. وتختار السيارة المناسبة لمجموعتك: سيدان حتى 3 أشخاص، وميني فان أو مرسيدس V-Class حتى 6، وميني باص حتى 13.</p>
<h2>مقارنة سريعة</h2>
<table><thead><tr><th></th><th>أوبر</th><th>التاكسي</th><th>التوصيل الخاص</th></tr></thead><tbody>
<tr><td>السعر</td><td>بالعدّاد، تقديري في التطبيق</td><td>بالعدّاد</td><td>ثابت ومعروف مسبقًا</td></tr>
<tr><td>الزحام</td><td>تدفع ثمنه</td><td>تدفع ثمنه</td><td>مشمول</td></tr>
<tr><td>مكان اللقاء</td><td>على الرصيف، تبحث عن السيارة</td><td>طابور الموقف</td><td>صالة الوصول، لوحة باسمك</td></tr>
<tr><td>تأخر الرحلة</td><td>تطلب من جديد</td><td>بدون حجز</td><td>${E.wait} دقيقة انتظار مجاني ومتابعة الرحلة</td></tr>
<tr><td>المجموعات والأمتعة</td><td>سيارة عادية غالبًا</td><td>سيارة عادية غالبًا</td><td>سيارة تناسب مجموعتك</td></tr>
<tr><td>مقعد الأطفال</td><td>نادرًا</td><td>نادرًا</td><td>عند الطلب (€${E.seat})</td></tr>
</tbody></table>
<h2>كم تكلف الرحلة من المطار؟</h2>
<p>المسافة من مطار إسطنبول إلى السلطان أحمد حوالي ${K.sult[0]} كم، وإلى تقسيم حوالي ${K.taksim[0]} كم. عندنا السعر للسيارة وليس للشخص: <a href="${L.ar.sult}">السلطان أحمد €${E.sult}</a>، و<a href="${L.ar.taksim}">تقسيم €${E.taksim}</a> بسيارة سيدان، أو €${E.sultVan} إلى السلطان أحمد بميني فان حتى 6 أشخاص. ومن صبيحة كوكجن <a href="${L.ar.kadikoy}">إلى قاضي كوي €${E.kadikoy}</a>. أما مع التاكسي أو أوبر فالسعر النهائي يعتمد على العدّاد وزحام ذلك اليوم. جميع الأسعار الثابتة في <a href="${L.ar.prices}">صفحة الأسعار</a>.</p>
<h2>ماذا تختار؟</h2>
<ul>
<li><strong>أوبر أو التاكسي</strong> مناسبان لمشوار قصير داخل المدينة نهارًا، مع أمتعة قليلة ووجهة معروفة.</li>
<li><strong>التوصيل الخاص</strong> هو الخيار الأفضل بعد رحلة طويلة، أو في الليل، أو مع الأطفال أو مجموعة، أو مع أمتعة كثيرة، أو عندما تريد معرفة السعر مسبقًا.</li>
</ul>
<p>يستغرق حجز التوصيل مع {brand} دقيقة تقريبًا: بدون حساب وبدون دفع مسبق. وتدفع للسائق نقدًا في نهاية الرحلة.</p>
{widget}`
    }
  }
];
