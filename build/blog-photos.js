// Header photo of each blog post, by post id: public/img/blog/<id>-960.webp and -480.webp (3:2, WebP).
// All from Pexels (free to use under the Pexels licence, https://www.pexels.com/license/); px is the photo's id,
// its page is https://www.pexels.com/photo/<px>/ and the credit under the photo links there.
// alt: what the photo shows, per language (English is used where a language is missing).
// A post without an entry here gets no photo, so a new post shows as before until it gets one.
// body: more photos inside the text, each right under the post's h2 number `at` (counted from 0, the same in every
// language), in public/img/blog/<id>-<n>-960.webp and -480.webp (n from 1). own: a photo of our own cars, no credit.
const A = (en, tr, ru, de, fr, it, nl, ar) => ({ en, tr, ru, de, fr, it, nl, ar });
const A4 = (en, ru, de, ar) => ({ en, ru, de, ar });
const BODY = {
  "transfer-companies": [
    { at: 2, own: true, alt: A4("Our Mercedes V-Class for groups and luggage", "Наш Mercedes V-Class для групп и багажа", "Unser Mercedes V-Klasse für Gruppen und Gepäck", "سيارتنا مرسيدس V-Class للمجموعات والأمتعة") },
    { at: 4, px: 15535499, alt: A4("Driver lifting a suitcase into the car", "Водитель ставит чемодан в машину", "Fahrer hebt einen Koffer ins Auto", "السائق يضع الحقيبة في السيارة") }],
  "istanbul-winter": [
    { at: 1, px: 28431073, alt: A4("Ferry at the Kadıköy pier on the Asian side of Istanbul", "Паром у причала Кадыкёй на азиатской стороне Стамбула", "Fähre am Anleger Kadıköy auf der asiatischen Seite Istanbuls", "عبّارة عند رصيف قاضي كوي في الجانب الآسيوي من إسطنبول") },
    { at: 3, px: 8654406, alt: A4("Plane taking off into the night sky", "Самолёт взлетает в ночное небо", "Flugzeug startet in den Nachthimmel", "طائرة تقلع في سماء الليل") }],
  "saw-taxi-prices": [
    { at: 1, px: 28431073, alt: A4("Ferry at the Kadıköy pier on the Asian side of Istanbul", "Паром у причала Кадыкёй на азиатской стороне Стамбула", "Fähre am Anleger Kadıköy auf der asiatischen Seite Istanbuls", "عبّارة عند رصيف قاضي كوي في الجانب الآسيوي من إسطنبول") },
    { at: 4, px: 19260522, alt: A4("Yellow taxi on a street in Istanbul", "Жёлтое такси на улице Стамбула", "Gelbes Taxi in einer Straße in Istanbul", "سيارة أجرة صفراء في أحد شوارع إسطنبول") }],
  "new-year-transport": [
    { at: 2, px: 18908945, alt: A4("New Year light show over the Bosphorus at the Maiden's Tower", "Новогоднее световое шоу над Босфором у Девичьей башни", "Neujahrs-Lichtshow über dem Bosporus am Leanderturm", "عرض أضواء رأس السنة فوق البوسفور عند برج الفتاة") },
    { at: 4, px: 8654406, alt: A4("Plane taking off into the night sky", "Самолёт взлетает в ночное небо", "Flugzeug startet in den Nachthimmel", "طائرة تقلع في سماء الليل") }],
  "ist-taxi-prices": [
    { at: 1, px: 15535499, alt: A4("Driver lifting a suitcase into the car", "Водитель ставит чемодан в машину", "Fahrer hebt einen Koffer ins Auto", "السائق يضع الحقيبة في السيارة") },
    { at: 3, px: 30911274, alt: A4("Taxis in rainy night traffic in Istanbul", "Такси в дождливом ночном потоке Стамбула", "Taxis im regnerischen Nachtverkehr in Istanbul", "سيارات أجرة في زحام ليلي ممطر في إسطنبول") }],
  "ist-night-arrival": [
    { at: 2, px: 7310015, alt: A4("Passport and boarding passes ready for arrival", "Паспорт и посадочные талоны перед прилётом", "Reisepass und Bordkarten für die Ankunft", "جواز السفر وبطاقات الصعود جاهزة للوصول") },
    { at: 4, px: 16583864, alt: A4("The Bosphorus and its bridge at night", "Босфор и мост ночью", "Der Bosporus und seine Brücke bei Nacht", "البوسفور وجسره ليلاً") }],
  "ist-to-sultanahmet": [
    { at: 1, px: 24729071, alt: A4("Train arriving at an Istanbul metro platform", "Поезд прибывает на платформу метро Стамбула", "Zug fährt in einen Bahnsteig der Istanbuler Metro ein", "قطار يصل إلى رصيف مترو إسطنبول") },
    { at: 7, px: 27634399, alt: A4("The Blue Mosque in Sultanahmet behind the fountain", "Голубая мечеть в Султанахмете за фонтаном", "Die Blaue Moschee in Sultanahmet hinter dem Brunnen", "الجامع الأزرق في السلطان أحمد خلف النافورة") }],
  "uber-taxi-transfer": [
    { at: 1, px: 14109385, alt: A4("Yellow taxi on a street in Istanbul at dusk", "Жёлтое такси на улице Стамбула в сумерках", "Gelbes Taxi in einer Istanbuler Straße in der Dämmerung", "سيارة أجرة صفراء في شارع بإسطنبول عند الغسق") },
    { at: 2, px: 8425056, alt: A4("Chauffeur opening the door of a black car", "Водитель открывает дверь чёрного автомобиля", "Chauffeur öffnet die Tür eines schwarzen Wagens", "سائق يفتح باب سيارة سوداء") }],
  "ist-arrival": [
    { at: 0, px: 4922080, alt: A("Passport and boarding pass in hand", "Elde pasaport ve biniş kartı", "Паспорт и посадочный талон в руке", "Reisepass und Bordkarte in der Hand", "Passeport et carte d'embarquement en main", "Passaporto e carta d'imbarco in mano", "Paspoort en instapkaart in de hand", "جواز السفر وبطاقة الصعود في اليد") },
    { at: 3, px: 20670468, alt: A("Passenger at Taksim metro station", "Taksim metro istasyonunda bir yolcu", "Пассажир на станции метро Таксим", "Fahrgast in der Metrostation Taksim", "Passager à la station de métro Taksim", "Passeggero alla stazione della metro Taksim", "Reiziger in metrostation Taksim", "راكب في محطة مترو تقسيم") }],
  "saw-arrival": [
    { at: 1, px: 4173229, alt: A("Traveller with a suitcase in an airport corridor", "Havalimanı koridorunda bavullu yolcu", "Путешественница с чемоданом в коридоре аэропорта", "Reisende mit Koffer in einem Flughafengang", "Voyageuse avec sa valise dans un couloir d'aéroport", "Viaggiatrice con valigia in un corridoio dell'aeroporto", "Reiziger met koffer in een gang van de luchthaven", "مسافرة مع حقيبتها في ممر المطار") },
    { at: 3, px: 22670164, alt: A("Ortaköy Mosque and the Bosphorus Bridge", "Ortaköy Camii ve Boğaz Köprüsü", "Мечеть Ортакёй и Босфорский мост", "Ortaköy-Moschee und Bosporusbrücke", "La mosquée d'Ortaköy et le pont du Bosphore", "La moschea di Ortaköy e il ponte sul Bosforo", "De Ortaköy-moskee en de Bosporusbrug", "جامع أورتاكوي وجسر البوسفور") }],
  "taxi-scams": [
    { at: 2, px: 29769669, alt: A("Euro and dollar banknotes", "Euro ve dolar banknotlar", "Купюры евро и долларов", "Euro- und Dollarscheine", "Billets en euros et en dollars", "Banconote in euro e dollari", "Euro- en dollarbiljetten", "أوراق نقدية باليورو والدولار") },
    { at: 5, px: 36377043, alt: A("Chauffeur loading a suitcase into a sedan", "Sedan araca bavul yerleştiren şoför", "Водитель грузит чемодан в седан", "Chauffeur lädt einen Koffer in eine Limousine", "Chauffeur chargeant une valise dans une berline", "Autista che carica una valigia in una berlina", "Chauffeur laadt een koffer in een sedan", "سائق يضع حقيبة في سيارة سيدان") }],
  "where-to-stay": [
    { at: 0, px: 15418709, alt: A("Hagia Sophia in Sultanahmet", "Sultanahmet'te Ayasofya", "Собор Святой Софии в Султанахмете", "Die Hagia Sophia in Sultanahmet", "Sainte-Sophie à Sultanahmet", "Santa Sofia a Sultanahmet", "De Hagia Sophia in Sultanahmet", "آيا صوفيا في السلطان أحمد") },
    { at: 1, px: 21849949, alt: A("The red nostalgic tram on İstiklal Avenue", "İstiklal Caddesi'nde kırmızı nostaljik tramvay", "Красный ностальгический трамвай на проспекте Истикляль", "Die rote Nostalgie-Straßenbahn auf der İstiklal-Straße", "Le tramway rouge nostalgique de l'avenue İstiklal", "Il tram rosso storico di viale İstiklal", "De rode nostalgische tram op de İstiklal-straat", "الترام الأحمر التاريخي في شارع الاستقلال") },
    { at: 3, px: 18626897, alt: A("Ortaköy Mosque on the Bosphorus at sunset", "Gün batımında Boğaz kıyısında Ortaköy Camii", "Мечеть Ортакёй на Босфоре на закате", "Die Ortaköy-Moschee am Bosporus bei Sonnenuntergang", "La mosquée d'Ortaköy sur le Bosphore au coucher du soleil", "La moschea di Ortaköy sul Bosforo al tramonto", "De Ortaköy-moskee aan de Bosporus bij zonsondergang", "جامع أورتاكوي على البوسفور عند الغروب") },
    { at: 5, px: 32296875, alt: A("Nostalgic tram in Kadıköy and Moda", "Kadıköy-Moda nostaljik tramvayı", "Ностальгический трамвай в Кадыкёе и Моде", "Nostalgie-Straßenbahn in Kadıköy und Moda", "Tramway nostalgique à Kadıköy et Moda", "Tram storico a Kadıköy e Moda", "Nostalgische tram in Kadıköy en Moda", "ترام تاريخي في قاضي كوي وموضة") }],
  "galataport": [
    { at: 1, px: 20545175, alt: A("Traffic on an Istanbul motorway from above", "Yukarıdan bir İstanbul otoyolunda trafik", "Движение на автомагистрали Стамбула сверху", "Verkehr auf einer Istanbuler Autobahn von oben", "Circulation sur une autoroute d'Istanbul vue d'en haut", "Traffico su un'autostrada di Istanbul dall'alto", "Verkeer op een snelweg in Istanbul van bovenaf", "حركة المرور على طريق سريع في إسطنبول من الأعلى") },
    { at: 3, px: 14464211, alt: A("The red Taksim–Tünel tram", "Kırmızı Taksim–Tünel tramvayı", "Красный трамвай Таксим–Тюнель", "Die rote Straßenbahn Taksim–Tünel", "Le tramway rouge Taksim–Tünel", "Il tram rosso Taksim–Tünel", "De rode tram Taksim–Tünel", "ترام تقسيم–تونيل الأحمر") },
    { at: 4, px: 30255455, alt: A("The historic peninsula with Topkapı Palace seen from the sea", "Denizden Topkapı Sarayı ve Tarihi Yarımada", "Исторический полуостров и дворец Топкапы с моря", "Die historische Halbinsel mit dem Topkapı-Palast vom Wasser aus", "La péninsule historique et le palais de Topkapı vus de la mer", "La penisola storica con il Palazzo Topkapı vista dal mare", "Het historische schiereiland met het Topkapı-paleis vanaf het water", "شبه الجزيرة التاريخية وقصر طوب قابي من البحر") }],
  "taxi-shortage": [
    { at: 2, px: 11134194, alt: A("Heavy evening traffic on an Istanbul road", "Akşam saatlerinde yoğun İstanbul trafiği", "Плотное вечернее движение на дороге Стамбула", "Dichter Abendverkehr auf einer Straße in Istanbul", "Circulation dense le soir sur une route d'Istanbul", "Traffico intenso la sera su una strada di Istanbul", "Druk avondverkeer op een weg in Istanbul", "زحام مروري مسائي على طريق في إسطنبول") }],
  "taxi-vs-transfer": [
    { at: 2, own: true, alt: A("Our Mercedes V-Class for groups and luggage", "Gruplar ve bagaj için Mercedes V-Class aracımız", "Наш Mercedes V-Class для групп и багажа", "Unser Mercedes V-Class für Gruppen und Gepäck", "Notre Mercedes Classe V pour les groupes et les bagages", "La nostra Mercedes Classe V per gruppi e bagagli", "Onze Mercedes V-Klasse voor groepen en bagage", "مرسيدس V-Class لدينا للمجموعات والأمتعة") }],
  "how-to-book": [
    { at: 1, own: true, alt: A("Inside our Mercedes V-Class VIP", "Mercedes V-Class VIP aracımızın içi", "Салон нашего Mercedes V-Class VIP", "Innenraum unseres Mercedes V-Class VIP", "L'intérieur de notre Mercedes Classe V VIP", "L'interno della nostra Mercedes Classe V VIP", "Interieur van onze Mercedes V-Klasse VIP", "داخل سيارتنا مرسيدس V-Class VIP") },
    { at: 4, px: 20777847, alt: A("Airport signs seen through the car windscreen", "Araç ön camından havalimanı tabelaları", "Указатели аэропорта через лобовое стекло", "Flughafenschilder durch die Windschutzscheibe", "Panneaux de l'aéroport vus à travers le pare-brise", "Cartelli dell'aeroporto visti dal parabrezza", "Luchthavenborden gezien door de voorruit", "لافتات المطار من خلف زجاج السيارة") }]
};
module.exports = {
  "transfer-companies": { px: 8425056, alt: {
    en: "Chauffeur opening the door of a black car", ru: "Водитель открывает дверь чёрного автомобиля", de: "Chauffeur öffnet die Tür eines schwarzen Wagens", ar: "سائق يفتح باب سيارة سوداء" } },
  "istanbul-winter": { px: 30911274, alt: {
    en: "Taxis in rainy night traffic in Istanbul", ru: "Такси в дождливом ночном потоке Стамбула", de: "Taxis im regnerischen Nachtverkehr in Istanbul", ar: "سيارات أجرة في زحام ليلي ممطر في إسطنبول" } },
  "saw-taxi-prices": { px: 11384934, alt: {
    en: "Taxis waiting at an Istanbul airport arrivals kerb at night", tr: "Gece İstanbul'da havalimanı geliş katında bekleyen taksiler", ru: "Такси ждут у выхода прилёта в аэропорту Стамбула ночью", de: "Taxis warten nachts vor der Ankunftshalle eines Istanbuler Flughafens", fr: "Taxis attendant de nuit devant les arrivées d'un aéroport d'Istanbul", it: "Taxi in attesa di notte agli arrivi di un aeroporto di Istanbul", nl: "Taxi's wachten 's nachts bij de aankomsthal van een luchthaven in Istanbul", ar: "سيارات أجرة تنتظر ليلاً عند صالة الوصول في أحد مطارات إسطنبول" } },
  "new-year-transport": { px: 11929367, alt: {
    en: "The Bosphorus Bridge lit up at night over Istanbul", tr: "Gece ışıklandırılmış Boğaz Köprüsü ve İstanbul", ru: "Босфорский мост ночью в огнях Стамбула", de: "Die beleuchtete Bosporusbrücke bei Nacht in Istanbul", fr: "Le pont du Bosphore illuminé la nuit à Istanbul", it: "Il ponte sul Bosforo illuminato di notte a Istanbul", nl: "De verlichte Bosporusbrug 's nachts in Istanbul", ar: "جسر البوسفور مضاءً ليلاً في إسطنبول" } },
  "ist-taxi-prices": { px: 34405177, alt: {
    en: "Taxi line at the Istanbul Airport arrivals level", tr: "İstanbul Havalimanı geliş katında taksi sırası", ru: "Очередь такси на уровне прилёта в аэропорту Стамбула", de: "Taxireihe an der Ankunftsebene des Flughafens Istanbul", fr: "File de taxis au niveau des arrivées de l'aéroport d'Istanbul", it: "Fila di taxi al livello arrivi dell'aeroporto di Istanbul", nl: "Rij taxi's bij de aankomstverdieping van Istanbul Airport", ar: "طابور سيارات الأجرة في طابق الوصول بمطار إسطنبول" } },
  "ist-night-arrival": { px: 34380493, alt: {
    en: "Istanbul Airport terminal lit up at night", tr: "Gece ışıklar içindeki İstanbul Havalimanı terminali", ru: "Терминал аэропорта Стамбула ночью", de: "Das beleuchtete Terminal des Flughafens Istanbul bei Nacht", fr: "Le terminal de l'aéroport d'Istanbul éclairé la nuit", it: "Il terminal dell'aeroporto di Istanbul illuminato di notte", nl: "De verlichte terminal van Istanbul Airport 's nachts", ar: "مبنى مطار إسطنبول مضاءً ليلاً" } },
  "ist-to-sultanahmet": { px: 10748171, alt: {
    en: "Hagia Sophia in Sultanahmet under a blue sky", tr: "Sultanahmet'te mavi gökyüzü altında Ayasofya", ru: "Собор Святой Софии в Султанахмете", de: "Die Hagia Sophia in Sultanahmet unter blauem Himmel", fr: "Sainte-Sophie à Sultanahmet sous un ciel bleu", it: "Santa Sofia a Sultanahmet sotto il cielo azzurro", nl: "De Hagia Sophia in Sultanahmet onder een blauwe lucht", ar: "آيا صوفيا في السلطان أحمد تحت سماء زرقاء" } },
  "uber-taxi-transfer": { px: 5835455, alt: {
    en: "Passenger checking a smartphone in the back of a taxi", tr: "Taksinin arka koltuğunda telefonuna bakan yolcu", ru: "Пассажир со смартфоном на заднем сиденье такси", de: "Fahrgast mit Smartphone auf dem Rücksitz eines Taxis", fr: "Passager consultant son smartphone à l'arrière d'un taxi", it: "Passeggero con lo smartphone sul sedile posteriore di un taxi", nl: "Passagier met smartphone achterin een taxi", ar: "راكب يتفقد هاتفه في المقعد الخلفي لسيارة أجرة" } },
  "ist-arrival": { px: 7427427, alt: {
    en: "Flight information board inside Istanbul Airport", tr: "İstanbul Havalimanı'nda uçuş bilgi ekranı", ru: "Табло вылетов и прилётов в аэропорту Стамбула", de: "Fluginformationstafel im Flughafen Istanbul", fr: "Panneau d'information des vols à l'aéroport d'Istanbul", it: "Tabellone dei voli nell'aeroporto di Istanbul", nl: "Vluchtinformatiebord in Istanbul Airport", ar: "لوحة معلومات الرحلات داخل مطار إسطنبول" } },
  "saw-arrival": { px: 8250524, alt: {
    en: "Passenger plane parked on the apron of an Istanbul airport", tr: "İstanbul'da bir havalimanında apronda bekleyen yolcu uçağı", ru: "Пассажирский самолёт на перроне аэропорта Стамбула", de: "Passagierflugzeug auf dem Vorfeld eines Istanbuler Flughafens", fr: "Avion de ligne sur le tarmac d'un aéroport d'Istanbul", it: "Aereo di linea sul piazzale di un aeroporto di Istanbul", nl: "Passagiersvliegtuig op het platform van een luchthaven in Istanbul", ar: "طائرة ركاب على مدرج أحد مطارات إسطنبول" } },
  "taxi-scams": { px: 20496232, alt: {
    en: "Yellow Istanbul taxi parked at a taxi stand", tr: "Taksi durağında bekleyen sarı İstanbul taksisi", ru: "Жёлтое стамбульское такси на стоянке", de: "Gelbes Istanbuler Taxi an einem Taxistand", fr: "Taxi jaune d'Istanbul à une station de taxis", it: "Taxi giallo di Istanbul a un posteggio", nl: "Gele Istanbulse taxi bij een taxistandplaats", ar: "سيارة أجرة صفراء في موقف سيارات الأجرة بإسطنبول" } },
  "where-to-stay": { px: 40998416, alt: {
    en: "Galata Tower above the rooftops of Beyoğlu at sunset", tr: "Gün batımında Beyoğlu çatıları üzerinde Galata Kulesi", ru: "Галатская башня над крышами Бейоглу на закате", de: "Der Galataturm über den Dächern von Beyoğlu bei Sonnenuntergang", fr: "La tour de Galata au-dessus des toits de Beyoğlu au coucher du soleil", it: "La Torre di Galata sopra i tetti di Beyoğlu al tramonto", nl: "De Galatatoren boven de daken van Beyoğlu bij zonsondergang", ar: "برج غلطة فوق أسطح بك أوغلو عند الغروب" } },
  "galataport": { px: 18649418, alt: {
    en: "Galata Tower seen from the Karaköy waterfront near Galataport", tr: "Galataport yakınında Karaköy'den Galata Kulesi", ru: "Галатская башня со стороны Каракёя у Галатапорта", de: "Der Galataturm vom Ufer in Karaköy nahe Galataport", fr: "La tour de Galata vue de Karaköy, près de Galataport", it: "La Torre di Galata vista da Karaköy, vicino a Galataport", nl: "De Galatatoren gezien vanuit Karaköy bij Galataport", ar: "برج غلطة من كاراكوي قرب غلطة بورت" } },
  "taxi-shortage": { px: 19984094, alt: {
    en: "Yellow taxi on a wet Istanbul street", tr: "Islak bir İstanbul caddesinde sarı taksi", ru: "Жёлтое такси на мокрой улице Стамбула", de: "Gelbes Taxi auf einer nassen Straße in Istanbul", fr: "Taxi jaune sur une rue mouillée d'Istanbul", it: "Taxi giallo su una strada bagnata di Istanbul", nl: "Gele taxi op een natte straat in Istanbul", ar: "سيارة أجرة صفراء في شارع مبلل بإسطنبول" } },
  "taxi-vs-transfer": { px: 8425027, alt: {
    en: "Chauffeur opening the car door for a passenger", tr: "Yolcu için aracın kapısını açan şoför", ru: "Водитель открывает дверь автомобиля для пассажира", de: "Chauffeur öffnet einem Fahrgast die Autotür", fr: "Chauffeur ouvrant la portière à une passagère", it: "Autista che apre la portiera a una passeggera", nl: "Chauffeur opent het portier voor een passagier", ar: "سائق يفتح باب السيارة لراكبة" } },
  "how-to-book": { px: 3885587, alt: {
    en: "Traveller with a suitcase booking on her phone", tr: "Bavuluyla telefondan rezervasyon yapan yolcu", ru: "Путешественница с чемоданом бронирует трансфер в телефоне", de: "Reisende mit Koffer bucht auf dem Handy", fr: "Voyageuse avec sa valise réservant sur son téléphone", it: "Viaggiatrice con valigia che prenota dal telefono", nl: "Reiziger met koffer boekt op haar telefoon", ar: "مسافرة مع حقيبتها تحجز عبر هاتفها" } }
};
Object.keys(module.exports).forEach(id => { module.exports[id].body = BODY[id] || []; });
