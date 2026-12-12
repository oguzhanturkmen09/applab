"use strict";

const APP_VERSION = "2026-12-12";
const ORDER_DELAY_MS = 2400;
const MAX_LIVES = 3;
const SUMMARY_KEY = "applab-test-ozeti";
const SUMMARY_LIST_KEY = "applab-test-ozetleri";
const SUMMARY_LIMIT = 50;

// Object'in hasOwn yardımcısı iOS 15.4 öncesinde yok; eski biçim oyunun orada da çalışmasını sağlar.
function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

const orderThemes = {
  kuafor: {
    option: "Kuaförüm için randevu uygulaması",
    app: "Kuaför Randevu",
    title: "Bugünkü randevular",
    label: "Müşteri adı",
    role: "müşterin",
    owner: "Salon sahibi",
    ownerPhone: "Salon sahibinin telefonunda aç",
    damage: "10:30 randevuma geldim ama kaydım yokmuş.",
    missing: "Randevu almıştım ama listede görünmüyor.",
  },
  klinik: {
    option: "Kliniğim için randevu uygulaması",
    app: "Klinik Randevu",
    title: "Bugünkü randevular",
    label: "Hasta adı",
    role: "hastan",
    owner: "Klinik sorumlusu",
    ownerPhone: "Klinik sorumlusunun telefonunda aç",
    damage: "Muayeneye geldim ama kaydım yokmuş.",
    missing: "Randevu almıştım ama listede görünmüyor.",
  },
  spor: {
    option: "Spor salonum için ders kayıt uygulaması",
    app: "Spor Salonu Dersleri",
    title: "Bugünkü dersler",
    label: "Üye adı",
    role: "üyen",
    owner: "Salon yöneticisi",
    ownerPhone: "Salon yöneticisinin telefonunda aç",
    damage: "Derse geldim ama adım listede yokmuş.",
    missing: "Derse yazılmıştım ama adım listede görünmüyor.",
  },
};

const requestFields = ["Ne düzelsin?", "Nasıl çalışsın?", "Hangi testi geçsin?", "Bir test daha"];
// How each chosen part reads inside the player's message to the AI.
const requestLeads = ["", "", "Şu testi geçmeli: ", "Şunu da geçmeli: "];
const validRequests = { b1: [1, 2, 0, 1], b2: [0, 1, 2, 1], b3: [2, 1, 0, 2] };
const requestPassReason = "Mesajında sorun, çözüm ve iki test var. Yapay zekâ ne yapacağını biliyor.";

// Wrong options are plausible but incomplete, so the answer cannot be found by ruling out nonsense.
const requestData = {
  b1: [
    [
      ["Randevu ekranındaki hatayı düzelt", "Ekran düzgün çalışıyor. Bu istek sorunun nerede olduğunu söylemiyor."],
      ["Kayıtlar sayfa kapansa da kaybolmasın", "Sorunu tam adıyla söylüyor: kayıt kalıcı olmalı."],
      ["Liste boş kalırsa uyarı göster", "Uyarı kaybı haber verir ama kaydı korumaz."],
    ],
    [
      ["Kayıt bu telefonun hafızasına yazılsın", "Yenilemeye dayanır ama işletme sahibi kaydı kendi telefonunda göremez."],
      ["Kayıt eklenince ekran kendiliğinden yenilensin", "Ekranı yenilemek kaydı saklamaz."],
      ["Kayıt ortak bir veritabanına yazılsın, her cihazdan görünsün", "Kayıt hem kalıcı olur hem de her telefonda görünür."],
    ],
    [
      ["Kayıt ekle, sayfayı yenile, kayıt hâlâ orada mı bak", "Kaydın yenilemeden sonra kalıp kalmadığını gösterir."],
      ["Kayıt ekleyince listede göründüğüne bak", "Bunu zaten gördün ve kayıt yine kayboldu. Ekranda görünmek yetmez."],
      ["Yapay zekâya kaydın saklanıp saklanmadığını sor", "Yapay zekâ “test ettim” demişti. Kontrolü kendin yapmalısın."],
    ],
    [
      ["Aynı telefonda ikinci bir kayıt ekle", "İkinci kayıt da aynı telefonda kalır. Başka cihazı denemiyor."],
      ["Kaydı başka bir telefondan açıp kontrol et", "İşletme sahibinin de kaydı görüp görmediğini gösterir."],
      ["Uygulamayı kapatıp aynı telefonda yeniden aç", "Bu, ilk kontrolle aynı şeyi ölçer. Başka cihazı denemiyor."],
    ],
  ],
  b2: [
    [
      ["Yeni randevu eski randevunun üstüne yazılmasın", "Kaybın nedenini söylüyor: yeni kayıt eskisini siliyor."],
      ["Takvimdeki eksik randevuyu geri getir", "Yalnız bugünkü kaydı kurtarır. Yeni kayıtlar yine silinebilir."],
      ["Takvim görünümünü düzelt", "Takvim doğru gösteriyor. Eksik olan, saklanan kayıt."],
    ],
    [
      ["Aynı numara gelirse eski kayıt güncellensin", "Bugünkü hatanın kendisi: güncellemek eski kaydı siler."],
      ["Her randevu kendi numarasıyla ayrı saklansın", "Her kayıt ayrı durunca biri ötekini silemez."],
      ["Kayıtlar gün sonunda toplu kaydedilsin", "Toplu kaydetmek numara çakışmasını çözmez, gün içinde kayıp riskini artırır."],
    ],
    [
      ["Takvimde iki satır göründüğüne bak", "Ekran düzgün görünse de saklanan kayıt eksik olabilir."],
      ["Yapay zekânın kontrol raporunu oku", "Rapor “hata yok” diyordu. Kendi kontrolün gerekli."],
      ["İki randevu ekle, saklanan kayıtlarda ikisi de var mı bak", "Perde arkasında iki kaydın da durduğunu gösterir."],
    ],
    [
      ["Onay mesajı gelmiş mi bak", "Onay mesajı kaydın saklandığını göstermez."],
      ["Sayfayı yenile, takvimde iki randevu da duruyor mu bak", "Müşterinin gördüğü takvimde iki kaydın da olduğunu gösterir."],
      ["Yalnız ilk randevuyu tekrar kontrol et", "Tek kayda bakmak, ikinci kaydın ilkini silip silmediğini göstermez."],
    ],
  ],
  b3: [
    [
      ["Çakışan randevular takvimde kırmızı görünsün", "Renk çakışmayı gösterir ama ikinci onayı engellemez."],
      ["Onay mesajı daha net yazılsın", "Mesaj net olsa da iki kişi aynı saate gelir."],
      ["Aynı saate iki onay verilmesin", "Asıl sorunu söylüyor: dolu saate ikinci onay."],
    ],
    [
      ["Saat doluysa yeni istek eskisinin yerine geçsin", "Bu, Elif’in randevusunu sessizce iptal eder."],
      ["Kaydetmeden önce saat dolu mu bakılsın, doluysa istek reddedilsin", "Dolu saati korur, boş saate izin verir."],
      ["Çakışma olursa işletme sahibine e-posta gitsin", "Haber vermek önlemek değil. İki onay yine gider."],
    ],
    [
      ["Dolu bir saate ikinci istek gönder, reddedildiğini gör", "Kuralın dolu saati koruduğunu gösterir."],
      ["Tek bir randevu al, onay geldiğini gör", "Tek istek çakışmayı hiç denemez."],
      ["Takvimde Elif’in kaydının durduğuna bak", "Elif’in kaydı zaten duruyordu. Sorun, Can’a verilen ikinci onay."],
    ],
    [
      ["Aynı dolu saati bir kez daha dene", "Bu, ilk kontrolün tekrarı. Boş saatlerin hâlâ alınabildiğini görmelisin."],
      ["Takvimdeki bütün saatlerin dolu göründüğüne bak", "Bu, kuralın boş saate izin verip vermediğini göstermez."],
      ["Boş bir saate istek gönder, kabul edildiğini gör", "Kuralın boş saatleri engellemediğini gösterir."],
    ],
  ],
};

const solutions = {
  b1: {
    browser: {
      label: "Kaydı bu telefonun tarayıcısına kaydet",
      reason: "Kayıt yenilemeye dayandı ama yalnız bu telefonda kaldı.",
      checks: [[true, "Yenileyince kayıt kaldı."], [false, "Diğer telefonda kayıt yok."]],
    },
    shared: {
      label: "Kaydı internetteki ortak veritabanına yaz",
      reason: "Kayıt ortak yerde durduğu için her telefonda görünüyor.",
      checks: [[true, "Yenileyince kayıt kaldı."], [true, "Diğer telefonda kayıt var."]],
    },
    memory: {
      label: "Kaydı sayfada tut, ekranı daha sık yenile",
      reason: "Kayıt hâlâ sayfa belleğinde. Yenileyince yine siliniyor.",
      checks: [[false, "Yenileyince kayıt silindi."], [false, "Diğer telefonda kayıt yok."]],
    },
  },
  b2: {
    "refresh-ui": {
      label: "Takvimi her açılışta yeniden çiz",
      reason: "Ekran yeniden çizildi ama yeni kayıt yine eskisinin üstüne yazıldı.",
      checks: [[false, "Saklanan kayıtlarda yalnız biri var."], [false, "Takvimde tek randevu görünüyor."]],
    },
    "manual-ui": {
      label: "Kaybolan 10:30’u takvime elle ekle",
      reason: "Bugünkü kayıt geri geldi ama yeni randevular yine eskisini siliyor.",
      checks: [[false, "Yeni bir randevu eskisinin üstüne yazıldı."], [true, "Takvimde iki randevu var."]],
    },
    "protect-record": {
      label: "Her randevuya ayrı kayıt numarası ver",
      reason: "Her kayıt ayrı saklandığı için ikisi de duruyor.",
      checks: [[true, "İki randevu da saklanmış."], [true, "Takvimde iki randevu var."]],
    },
  },
  b3: {
    "reject-second": {
      label: "Kaydetmeden önce saate bak, doluysa reddet",
      reason: "Dolu saat korundu, boş saate randevu verildi.",
      checks: [[true, "Dolu saate ikinci istek reddedildi."], [true, "Boş saate istek kabul edildi."]],
    },
    "replace-old": {
      label: "Son gelen istek geçerli olsun",
      reason: "Can’ın isteği Elif’in randevusunu sildi.",
      checks: [[false, "Dolu saate ikinci istek yine kabul edildi."], [true, "Boş saate istek kabul edildi."]],
    },
    "mark-clash": {
      label: "Çakışan kayıtları sarıyla işaretle",
      reason: "İşaret çakışmayı gösterdi ama ikinci onayı engellemedi.",
      checks: [[false, "Dolu saate ikinci istek yine kabul edildi."], [true, "Boş saate istek kabul edildi."]],
    },
  },
};

const chapterContent = {
  b1: {
    road: "Kaybolan kayıt",
    log: {
      prompt: "Sorunun nedenini gösteren satıra dokun.",
      rows: [
        { time: "10:30:02", event: "Ekran", detail: "Kayıt listede gösterildi", reason: "Ekranda görünmesi kaydın saklandığını göstermez." },
        { time: "10:30:02", event: "İstek", detail: "Kaydet isteği alındı, saat 10:30", reason: "İstek doğru gelmiş. Sorun bundan sonra başlıyor." },
        { time: "10:30:03", event: "Saklama", detail: "Yer: sayfa belleği", correct: true, reason: "Kayıt yalnız açık sayfanın belleğinde duruyor. Sayfa yenilenince siliniyor." },
        { time: "10:31:15", event: "Yenileme", detail: "Liste yüklendi: 0 kayıt", reason: "Bu satır yalnız sonucu gösteriyor: liste boş. Nedeni daha yukarıda." },
      ],
    },
    admission: "Haklısın. Kaydı yalnız açık sayfanın belleğine yazmışım. Sayfa yenilenince siliniyor.",
    solutionTask: "Kaydı kalıcı yapacak yolu seç.",
    lesson: [
      "Yapay zekâ “çalışıyor” dediğinde kendin dene.",
      "Ekranda görünen her şey saklanmış değildir.",
      "Sayfayı yenilesem kayıt kalır mı?",
    ],
  },
  b2: {
    road: "Silinen randevu",
    brief: "Uygulama yayında. Ayşe 10:30, Mert 14:30 için randevu aldı.",
    claim: "Kayıtları kontrol ettim. Hiçbiri silinmiyor.",
    evidence: [["before", "Önce", "Ayşe 10:30 ve Mert 14:30 kayıtlıydı."], ["now", "Şimdi", "Takvimde yalnız Mert 14:30 var."]],
    log: {
      prompt: "Ayşe’nin kaydını silen satırı bul.",
      rows: [
        { time: "09:12", event: "Kaydet", detail: "Kayıt #1 yazıldı: Ayşe, 10:30", reason: "İlk kayıt doğru yazılmış." },
        { time: "09:40", event: "Kaydet", detail: "Kayıt #1 yazıldı: Mert, 14:30", correct: true, reason: "Mert’in randevusu da #1 numarasıyla yazılmış ve Ayşe’nin kaydının üstüne geçmiş." },
        { time: "09:40", event: "Ekran", detail: "Takvim yüklendi: 1 randevu", reason: "Bu satır yalnız sonucu gösteriyor: takvimde tek kayıt var. Nedeni başka bir satırda." },
        { time: "09:41", event: "Yapay zekâ", detail: "Kontrol raporu: hata yok", reason: "Yapay zekânın kendi raporu kanıt değildir." },
      ],
    },
    admission: "Haklısın. Mert’in randevusuna da 1 numarasını vermişim. Ayşe’nin kaydının üstüne yazılmış.",
    solutionTask: "Randevuların birbirini silmesini önleyecek yolu seç.",
    lesson: [
      "Ekranda görüneni ve saklananı ayrı ayrı kontrol et.",
      "Yapay zekânın “kontrol ettim” demesi kanıt değildir.",
      "Kayıt gerçekten saklandı mı? Saklanan kayıtları bana göster.",
    ],
  },
  b3: {
    road: "Aynı saate iki kişi",
    brief: "Elif ile Can aynı gün 10:30 için randevu istedi.",
    claim: "Aynı saate iki kişiye randevu verilmez. Kontrol ettim.",
    evidence: [["first", "Elif", "10:30 isteği onaylandı."], ["second", "Can", "10:30 isteği de onaylandı."]],
    log: {
      prompt: "İkinci onayın neden verildiğini gösteren satırı bul.",
      rows: [
        { time: "10:02", event: "İstek", detail: "Elif 10:30 istedi", reason: "Bir saat istemek normal." },
        { time: "10:02", event: "Kaydet", detail: "Elif 10:30 onaylandı", reason: "Saat boştu, bu onay doğru." },
        { time: "10:05", event: "İstek", detail: "Can 10:30 istedi", reason: "Aynı saati istemek normal. Önemli olan sistemin yanıtı." },
        { time: "10:05", event: "Kaydet", detail: "Can 10:30 onaylandı, doluluk bakılmadı", correct: true, reason: "Sistem saatin dolu olup olmadığına bakmadan ikinci onayı vermiş." },
      ],
    },
    admission: "Haklısın. Can’ın isteğini kaydetmeden önce saatin dolu olup olmadığına bakmamışım.",
    solutionTask: "Dolu saati koruyacak yolu seç.",
    lesson: [
      "Kuralı iki zıt örnekle dene: dolu saat ve boş saat.",
      "Onay mesajı çakışmanın önlendiğini göstermez.",
      "Dolu bir saati yeniden seçersem ne olur?",
    ],
  },
};

const gateChoices = {
  evet: "Evet, tam sürüm için öderim",
  fiyataGore: "Fiyata göre düşünürüm",
  hayir: "Hayır",
};
const fullVersionCases = [
  "Yapay zekâ “SMS gönderildi” diyor ama mesaj gitmiyor",
  "Paylaşılan linkte başka müşterinin bilgisi görünüyor",
];
const gateExplanation = [
  "Bu soruyu, tam sürüm için ödeme yapar mıydın diye öğrenmek için sorduk.",
  "Senden para alınmadı, ödeme bilgisi istenmedi. Cevabın yalnız bu telefonda saklandı.",
  "Cevabını değiştirmek ya da sildirmek istersen testi yapan kişiye söyleyebilirsin.",
];

const chapterKeys = Object.keys(chapterContent);
const stepKeys = ["start", "discovery", "request", "solution", "complete"];
const stepLabels = ["Hatayı yakala", "Nedenini bul", "Düzeltme iste", "Çözümü kontrol et", "Bölüm sonu"];
const TOTAL_STEPS = chapterKeys.length * stepKeys.length;

function screenId(chapter, step) {
  return chapter === 1 ? step : `b${chapter}-${step}`;
}

const screens = Object.fromEntries(chapterKeys.flatMap((key, index) => {
  const chapter = index + 1;
  return stepKeys.map((kind, step) => {
    const id = screenId(chapter, kind);
    return [id, { id, key, chapter, step: step + 1, kind }];
  });
}));
screens["b3-kapi"] = { id: "b3-kapi", key: "b3", chapter: 3, step: 5, kind: "gate" };

function keepLastWords(text) {
  // Short labels wrap better on their own; only longer lines get the joined last words.
  if (String(text).length < 32) return text;
  return text.replace(/(\S)\s+(?=\S+\s*$)/u, "$1 ");
}

function normalizeCustomerName(value) {
  return String(value || "").trim().slice(0, 24).trimEnd();
}

// One chosen part of the request, as a sentence in the player's message to the AI.
function requestSentence(chapter, field, option) {
  const text = requestData[chapter][field][option][0];
  const lead = requestLeads[field];
  const body = lead ? text.charAt(0).toLocaleLowerCase("tr") + text.slice(1) : text;
  return `${lead}${body}.`;
}

function evaluateRequest(chapter, values) {
  const fields = values.map((option, field) => {
    const entry = requestData[chapter][field][option];
    return { pass: option === validRequests[chapter][field], reason: entry ? entry[1] : "" };
  });
  const failures = fields.filter(field => !field.pass);
  return { pass: failures.length === 0, reason: failures.length ? failures[0].reason : requestPassReason, fields };
}

function evaluateSolution(chapter, choice) {
  const { checks, reason } = solutions[chapter][choice];
  return { pass: checks.every(([pass]) => pass), reason, checks };
}

function createGateCounter() {
  const counts = Object.fromEntries(Object.keys(gateChoices).map(key => [key, 0]));
  return {
    increment(key) {
      if (!hasOwn(counts, key)) return false;
      counts[key]++;
      return true;
    },
    decrement(key) {
      if (hasOwn(counts, key) && counts[key] > 0) counts[key]--;
    },
    snapshot() { return { ...counts }; },
  };
}

function buildTestSummary({ chapters, theme, launchedBlind, answer, time, session }) {
  return {
    surum: APP_VERSION,
    oturum: session || null,
    zaman: time,
    kapiCevabi: answer,
    kapiCevabiMetni: gateChoices[answer],
    isletme: theme || null,
    testEtmedenYayin: Boolean(launchedBlind),
    toplamYanlis: chapters.reduce((sum, chapter) => sum + chapter.totalMistakes, 0),
    bolumler: chapters.map((chapter, index) => ({
      bolum: index + 1,
      tamamlandi: chapter.completed,
      yanlis: chapter.totalMistakes,
      yenidenBaslatma: chapter.restarts,
    })),
  };
}

function saveTestSummary(storage, summary) {
  if (!storage) return false;
  try {
    let list = [];
    try {
      const parsed = JSON.parse(storage.getItem(SUMMARY_LIST_KEY) || "[]");
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
    const same = summary.oturum ? list.findIndex(item => item && item.oturum === summary.oturum) : -1;
    if (same >= 0) list[same] = summary;
    else list.push(summary);
    storage.setItem(SUMMARY_LIST_KEY, JSON.stringify(list.slice(-SUMMARY_LIMIT)));
    storage.setItem(SUMMARY_KEY, JSON.stringify(summary));
    return true;
  } catch {
    return false;
  }
}

function newChapterState(previous) {
  return {
    caught: Boolean(previous),
    completed: false,
    lost: false,
    lives: MAX_LIVES,
    mistakes: 0,
    totalMistakes: previous ? previous.totalMistakes : 0,
    restarts: previous ? previous.restarts + 1 : 0,
    seen: new Set(),
    log: { found: false, wrong: new Set(), last: null },
    request: { values: Array(4).fill(null), last: null, tried: requestFields.map(() => new Set()), attempt: 1, result: null },
    solution: { selected: null, tried: new Set(), attempt: 1, result: null },
  };
}

function loseLife(state) {
  state.lives = Math.max(0, state.lives - 1);
  state.mistakes++;
  state.totalMistakes++;
  if (state.lives === 0) state.lost = true;
}

function createGame({
  setTimer = setTimeout, clearTimer = clearTimeout, onReady = () => {}, storage = null, now = () => new Date(),
} = {}) {
  const chapters = chapterKeys.map(() => newChapterState());
  const gateCounter = createGateCounter();
  let current = screens.start;
  let order = { view: "order", theme: null, name: "", check: null };
  let orderTimer = null;
  let gateView = "question";
  let launchedBlind = false;
  let summary = null;
  let summarySaved = false;
  let gateAnswer = null;
  const newSession = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  let session = newSession();

  const game = {
    chapters,
    get current() { return current; },
    get state() { return chapters[current.chapter - 1]; },
    get order() { return order; },
    get theme() { return orderThemes[order.theme] || orderThemes.kuafor; },
    get launchedBlind() { return launchedBlind; },
    get summary() { return summary; },
    get summarySaved() { return summarySaved; },
    get result() {
      const { kind } = current;
      return kind === "request" || kind === "solution" ? game.state[kind].result : null;
    },
    get view() {
      const state = game.state;
      switch (current.kind) {
        case "start": return current.chapter === 1 ? order.view : state.caught ? "caught" : "inspect";
        case "discovery": return state.lost ? "lost" : state.log.found ? "found" : "find";
        case "request":
        case "solution": {
          if (state.lost) return "lost";
          const result = state[current.kind].result;
          if (result) return resultView(result);
          if (current.kind === "solution") return "choose";
          return state.request.values.includes(null) ? "edit" : "summary";
        }
        case "complete": return "complete";
        case "gate": return gateView;
      }
      return "";
    },

    enter(id) {
      const next = screens[id];
      if (!next) return false;
      if (orderTimer !== null) clearTimer(orderTimer);
      orderTimer = null;
      current = next;
      if (next.kind === "start") {
        for (let index = next.chapter - 1; index < chapters.length; index++) {
          chapters[index] = newChapterState();
        }
        if (next.chapter === 1) {
          order = { view: "order", theme: null, name: "", check: null };
          launchedBlind = false;
          session = newSession();
          gateAnswer = null;
        }
      }
      if (next.kind === "gate") {
        gateView = "question";
        summary = null;
        summarySaved = false;
      }
      return true;
    },

    placeOrder(theme) {
      if (current.id !== "start" || order.view !== "order" || !hasOwn(orderThemes, theme)) return false;
      order.theme = theme;
      order.view = "making";
      const pending = order;
      orderTimer = setTimer(() => {
        if (current.id !== "start" || order !== pending || order.view !== "making") return;
        orderTimer = null;
        order.view = "ready";
        onReady();
      }, ORDER_DELAY_MS);
      return true;
    },

    launch() {
      if (current.id !== "start" || launchedBlind || !["ready", "added"].includes(order.view)) return false;
      launchedBlind = true;
      order.view = "launched";
      loseLife(chapters[0]);
      return true;
    },

    tryFirst() {
      if (current.id !== "start" || !["ready", "launched"].includes(order.view)) return false;
      order.view = order.name ? "added" : "trying";
      return true;
    },

    addBooking(value) {
      const name = normalizeCustomerName(value);
      if (current.id !== "start" || order.view !== "trying" || !name) return false;
      order.name = name;
      order.view = "added";
      return true;
    },

    checkBooking(method) {
      if (current.id !== "start" || order.view !== "added" || !["refresh", "device"].includes(method)) return false;
      order.check = method;
      order.view = "caught";
      game.state.caught = true;
      return true;
    },

    inspect(key) {
      if (current.kind !== "start" || current.chapter === 1 || game.state.seen.has(key)) return false;
      if (!chapterContent[current.key].evidence.some(([value]) => value === key)) return false;
      game.state.seen.add(key);
      if (game.state.seen.size === 2) game.state.caught = true;
      return true;
    },

    pickLogRow(index) {
      const state = game.state;
      if (current.kind !== "discovery" || game.view !== "find") return false;
      const row = chapterContent[current.key].log.rows[index];
      if (!row || state.log.wrong.has(index)) return false;
      state.log.last = index;
      if (row.correct) state.log.found = true;
      else {
        state.log.wrong.add(index);
        loseLife(state);
      }
      return true;
    },

    selectField(field, option) {
      const { values, tried } = game.state.request;
      if (current.kind !== "request" || game.view !== "edit" || field !== values.indexOf(null)) return false;
      if (!requestData[current.key][field][option] || tried[field].has(option)) return false;
      values[field] = option;
      game.state.request.last = field;
      return true;
    },

    editLastField() {
      if (current.kind !== "request" || game.view !== "summary") return false;
      const request = game.state.request;
      if (request.last === null) return false;
      request.values[request.last] = null;
      return true;
    },

    selectSolution(key) {
      const state = game.state.solution;
      if (current.kind !== "solution" || game.view !== "choose" || state.tried.has(key)) return false;
      if (!hasOwn(solutions[current.key], key)) return false;
      state.selected = key;
      return true;
    },

    submit() {
      if (current.kind === "request" && game.view === "summary") {
        const state = game.state.request;
        state.result = evaluateRequest(current.key, state.values);
        if (!state.result.pass) loseLife(game.state);
        return true;
      }
      if (current.kind === "solution" && game.view === "choose" && game.state.solution.selected) {
        const state = game.state.solution;
        state.result = evaluateSolution(current.key, state.selected);
        if (!state.result.pass) loseLife(game.state);
        return true;
      }
      return false;
    },

    retry() {
      if (game.view !== "fail") return false;
      const state = game.state[current.kind];
      if (current.kind === "request") {
        state.result.fields.forEach(({ pass }, index) => {
          if (pass) return;
          state.tried[index].add(state.values[index]);
          state.values[index] = null;
        });
      } else {
        state.tried.add(state.selected);
        state.selected = null;
      }
      state.result = null;
      state.attempt++;
      return true;
    },

    restartChapter() {
      if (!game.state.lost) return false;
      chapters[current.chapter - 1] = newChapterState(game.state);
      current = screens[screenId(current.chapter, "discovery")];
      return true;
    },

    finishChapter() {
      if (current.kind !== "solution" || game.view !== "pass") return false;
      game.state.completed = true;
      return game.enter(screenId(current.chapter, "complete"));
    },

    answerGate(choice) {
      if (current.kind !== "gate" || gateView !== "question" || !gateCounter.increment(choice)) return false;
      if (gateAnswer) gateCounter.decrement(gateAnswer);
      gateAnswer = choice;
      summary = buildTestSummary({ chapters, theme: order.theme, launchedBlind, answer: choice, time: now().toISOString(), session });
      summarySaved = saveTestSummary(storage, summary);
      gateView = "explanation";
      return true;
    },
    gateCounts: gateCounter.snapshot,
  };
  return game;
}

function resultView(result) {
  return result.pass ? "pass" : "fail";
}

function taskText(game) {
  const { id, kind } = game.current;
  const { view } = game;
  switch (kind) {
    case "start":
      if (id === "start") {
        return {
          order: "Bir işletme seç.",
          making: "",
          ready: "Yayına mı alırsın, önce kendin mi denersin?",
          launched: "",
          trying: "Uydurma bir ad yazıp kayıt ekle.",
          added: "Kayıt gerçekten saklandı mı? Nasıl anlarsın?",
          caught: "",
        }[view];
      }
      return view === "caught" ? "" : "İki karta da dokun, farkı bul.";
    case "discovery": return view === "find" ? chapterContent[game.current.key].log.prompt : "";
    case "request": return view === "edit" ? "Mesajını dört parçada kur." : "";
    case "solution": return view === "choose" ? chapterContent[game.current.key].solutionTask : "";
    default: return "";
  }
}

function progressRatio(game) {
  const { chapter, step, kind } = game.current;
  if (kind === "gate") return 1;
  const done = (chapter - 1) * stepKeys.length + step - 1 + (kind === "complete" ? 1 : 0);
  return done / TOTAL_STEPS;
}

function roadmapStatus(chapters, index) {
  if (chapters[index].completed) return "done";
  return index === chapters.findIndex(chapter => !chapter.completed) ? "next" : "later";
}

function primaryAction(game) {
  const { id, kind, chapter } = game.current;
  const { view } = game;
  const localId = name => screenId(chapter, name);
  const active = (label, options = {}) => ({ label, state: "aktif", ...options });

  if (view === "lost") return { label: "Bölümü yeniden oyna", state: "tekrar", id: "restart-chapter", perform: "restartChapter" };

  switch (kind) {
    case "start":
      if (id === "start") {
        return {
          order: null,
          making: null,
          ready: null,
          launched: active("Geri sar, önce dene", { id: "rewind", perform: "tryFirst" }),
          trying: active("Kayıt ekle", { form: "booking-form" }),
          added: null,
          caught: active("Nedenine bak", { id: "to-discovery", next: "discovery" }),
        }[view];
      }
      return active("Nedenine bak", { id: `${localId("to-discovery")}`, next: localId("discovery"), state: view === "caught" ? "aktif" : "pasif" });
    case "discovery":
      return active("Devam", { id: localId("to-request"), next: localId("request"), state: view === "found" ? "aktif" : "pasif" });
    case "request":
      if (!game.result) return { label: "Gönder", state: view === "summary" ? "aktif" : "pasif", perform: "submit" };
      if (view === "fail") return { label: "Tekrar dene", state: "tekrar", perform: "retry" };
      return { label: "Devam", state: "devam", next: localId("solution") };
    case "solution":
      if (view === "choose") {
        return { label: "Uygula ve test et", state: game.state.solution.selected !== null ? "aktif" : "pasif", perform: "submit", id: localId("run-tests") };
      }
      if (view === "fail") return { label: "Tekrar dene", state: "tekrar", id: localId("retry"), perform: "retry" };
      return { label: "Devam", state: "devam", id: localId("finish"), perform: "finishChapter" };
    case "complete":
      return [
        active("Bölüm 2’ye geç", { next: "b2-start" }),
        active("Bölüm 3’e geç", { next: "b3-start" }),
        active("Devam et", { next: "b3-kapi" }),
      ][chapter - 1];
    case "gate":
      return view === "question" ? null : active("Ana ekrana dön", { id: "to-intro", perform: "returnHome" });
  }
  return null;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    APP_VERSION, ORDER_DELAY_MS, MAX_LIVES, SUMMARY_KEY, SUMMARY_LIST_KEY, orderThemes, hasOwn, keepLastWords,
    normalizeCustomerName, requestSentence, evaluateRequest, evaluateSolution, createGateCounter, buildTestSummary, saveTestSummary,
    createGame, screens, requestData, solutions, validRequests, chapterContent, gateChoices, fullVersionCases,
    taskText, progressRatio, roadmapStatus, primaryAction,
  };
}

function mountApp(doc) {
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const app = byId("app");
  const intro = byId("intro");
  const content = byId("content");
  const start = byId("start");
  const actionBar = byId("action-bar");
  const gameChrome = [doc.querySelector(".chrome"), actionBar];
  const gameRoots = [...gameChrome, ...content.querySelectorAll(".screen")];
  const actionSlot = byId("action-slot");
  const band = byId("result-band");
  const live = byId("result-copy");
  const svgNamespace = doc.querySelector(".svg-library").namespaceURI;
  let storage = null;
  try {
    storage = win.localStorage;
  } catch {
    storage = null;
  }
  const game = createGame({ onReady: () => draw({ focus: "heading" }), storage });
  let screen = start;
  let primary = null;
  let shownLives = MAX_LIVES;

  actionBar.addEventListener("keydown", event => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });

  function element(tag, className, value) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = keepLastWords(value);
    return node;
  }

  function icon(name, className = "icon") {
    const svg = doc.createElementNS(svgNamespace, "svg");
    const use = doc.createElementNS(svgNamespace, "use");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", `#${name}`);
    svg.append(use);
    return svg;
  }

  function appendTask(body) {
    const text = taskText(game);
    if (!text) return;
    const line = element("p", "task", text);
    line.dataset.task = "";
    body.append(line);
  }

  function svgNode(tag, attributes) {
    const node = doc.createElementNS(svgNamespace, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    return node;
  }

  // The AI's robot. Faces: plain, claim (sure of itself), work (busy building), wrong (caught out).
  // A "wrong" robot also carries its "claim" face, so the screen can show it changing its mind.
  const robotFaces = {
    plain: () => [
      svgNode("rect", { class: "robot-eye", x: 17, y: 21, width: 4, height: 7, rx: 2 }),
      svgNode("rect", { class: "robot-eye", x: 27, y: 21, width: 4, height: 7, rx: 2 }),
      svgNode("path", { class: "robot-line", d: "M20.5 30.5q3.5 2.4 7 0" }),
    ],
    claim: () => [
      svgNode("path", { class: "robot-line", d: "M16.5 25.5q2.5-4 5 0M26.5 25.5q2.5-4 5 0" }),
      svgNode("path", { class: "robot-line", d: "M19.5 29q4.5 4 9 0" }),
    ],
    work: () => {
      const eyes = svgNode("g", { class: "robot-eyes" });
      eyes.append(
        svgNode("rect", { class: "robot-eye", x: 17, y: 21, width: 4, height: 7, rx: 2 }),
        svgNode("rect", { class: "robot-eye", x: 27, y: 21, width: 4, height: 7, rx: 2 }),
      );
      return [eyes, svgNode("path", { class: "robot-line", d: "M21.5 31h5" })];
    },
    wrong: () => [
      svgNode("path", { class: "robot-line", d: "M16.5 23.5l4.5-1.6M31.5 23.5L27 21.9" }),
      svgNode("circle", { class: "robot-dot", cx: 19, cy: 26.5, r: 1.9 }),
      svgNode("circle", { class: "robot-dot", cx: 29, cy: 26.5, r: 1.9 }),
      svgNode("path", { class: "robot-line", d: "M19.5 31.5q1.5-1.6 3 0t3 0t3 0" }),
    ],
  };

  function robot(mood = "plain") {
    // "sorry" is the caught-out face at rest: the robot owning up, with nothing left to cross out.
    const face = mood === "sorry" ? "sorry" : hasOwn(robotFaces, mood) ? mood : "plain";
    const svg = svgNode("svg", { class: "robot", viewBox: "0 0 48 48", "aria-hidden": "true", focusable: "false" });
    svg.dataset.face = face;
    svg.append(
      svgNode("path", { class: "robot-stalk", d: "M24 11V7" }),
      svgNode("circle", { class: "robot-bulb", cx: 24, cy: 5, r: 3 }),
      svgNode("rect", { class: "robot-ear", x: 3.5, y: 21, width: 5, height: 10, rx: 2.5 }),
      svgNode("rect", { class: "robot-ear", x: 39.5, y: 21, width: 5, height: 10, rx: 2.5 }),
      svgNode("rect", { class: "robot-head", x: 7, y: 10, width: 34, height: 31, rx: 11 }),
      svgNode("rect", { class: "robot-screen", x: 11.5, y: 15.5, width: 25, height: 19, rx: 7 }),
    );
    const faces = { wrong: ["claim", "wrong"], sorry: ["wrong"] }[face] || [face];
    for (const name of faces) {
      const group = svgNode("g", { class: `robot-face face-${name}` });
      group.append(...robotFaces[name]());
      svg.append(group);
    }
    if (face === "wrong" || face === "sorry") svg.append(svgNode("path", { class: "robot-sweat", d: "M43 7c-1.7 2.4-2.5 3.8-2.5 4.8a2.5 2.5 0 0 0 5 0c0-1-.8-2.4-2.5-4.8z" }));
    return svg;
  }

  // What the AI says, as a chat bubble from the robot. A disproven claim is struck through in place.
  function ai(message, { mood = "plain", id = "" } = {}) {
    const line = element("div", "ai");
    line.dataset.mood = mood;
    const avatar = element("span", "ai-avatar");
    avatar.append(robot(mood));
    const main = element("div", "ai-main");
    const text = element("p", "ai-bubble");
    if (id) text.id = id;
    text.append(element("span", "visually-hidden", "Yapay zekâ: "), element("span", "ai-quote", message));
    main.append(text);
    if (mood === "wrong") main.append(element("p", "ai-verdict", "Bu doğru çıkmadı."));
    line.append(avatar, main);
    return line;
  }

  // What the player says to the AI: their own bubble, on the other side.
  function said(message, className = "") {
    const bubble = element("p", `said ${className}`.trim());
    bubble.append(element("span", "visually-hidden", "Sen: "), keepLastWords(message));
    return bubble;
  }

  function choice(label, mark, handler, { className = "choice", detail = "", lead = null } = {}) {
    const button = element("button", className);
    button.type = "button";
    if (lead) button.append(lead);
    const copy = element("span", "choice-copy");
    copy.append(element("span", "choice-label", label));
    if (detail) copy.append(element("span", "choice-detail", detail));
    button.append(copy);
    if (mark) button.append(icon(mark));
    if (handler) {
      button.addEventListener("click", () => {
        if (button.isConnected && !button.disabled) handler(button);
      });
    }
    return button;
  }

  function secondary(label, next, handler) {
    const button = element("button", "secondary", label);
    button.type = "button";
    if (next) button.dataset.next = next;
    button.addEventListener("click", () => {
      if (!button.isConnected) return;
      if (next) enter(next);
      else handler();
    });
    return button;
  }

  // The app under test sits in a phone, so it never reads as part of the game.
  function phoneShell(className = "", { time = "09:41" } = {}) {
    const phone = element("figure", `phone ${className}`.trim());
    phone.dataset.app = game.order.theme || "kuafor";
    const body = element("div", "phone-body");
    const status = element("div", "phone-status");
    status.setAttribute("aria-hidden", "true");
    status.append(element("span", "", time), element("span", "phone-battery"));
    body.append(status);
    phone.append(body);
    return { phone, body };
  }

  function appFrame({ device = "", notice = null } = {}) {
    const wrap = element("div", "app-under-test");
    if (device) wrap.append(element("p", "phone-device", device));
    const { phone, body } = phoneShell();
    phone.prepend(element("figcaption", "visually-hidden", `Test edilen uygulama: ${game.theme.app}`));
    if (notice) body.append(notice);
    const bar = element("div", "app-bar");
    bar.setAttribute("aria-hidden", "true");
    bar.append(element("span", "app-icon", game.theme.app.charAt(0)), element("span", "app-name", game.theme.app));
    const screenArea = element("div", "app-screen");
    body.append(bar, screenArea);
    wrap.append(phone);
    return { wrap, screenArea };
  }

  // A phone notification: who wrote and what, under the business app's icon.
  function notification(sender, text) {
    const card = element("div", "notice");
    const badge = element("span", "app-icon", game.theme.app.charAt(0));
    badge.setAttribute("aria-hidden", "true");
    const copy = element("div", "notice-copy");
    copy.append(element("p", "notice-from", sender), element("p", "notice-text", text));
    card.append(badge, copy);
    return card;
  }

  function bookingList(screenArea, rows, emptyText) {
    const title = element("p", "app-title", game.theme.title);
    const list = element("ul", "app-list");
    list.id = "appointment-list";
    for (const [name, time, status] of rows) {
      const row = element("li", "app-row");
      const customer = element("strong", "app-row-name");
      customer.textContent = name;
      const when = element("span", "app-row-time", time);
      row.append(customer, when);
      if (status) row.append(element("span", "app-row-status", status));
      list.append(row);
    }
    screenArea.append(title, list);
    if (!rows.length) screenArea.append(element("p", "app-empty", emptyText));
  }

  function renderOrder(body) {
    const { view, name } = game.order;
    const theme = game.theme;

    if (view === "order") {
      body.append(ai("Ne için uygulama yapayım?", { id: "order-ai" }));
      appendTask(body);
      const options = element("div", "choice-group");
      options.id = "order-options";
      for (const [key, value] of Object.entries(orderThemes)) {
        const badge = element("span", "app-icon", value.app.charAt(0));
        badge.dataset.app = key;
        badge.setAttribute("aria-hidden", "true");
        const button = choice(value.option, null, () => {
          if (game.placeOrder(key)) draw({ focus: "heading" });
        }, { lead: badge });
        button.dataset.order = key;
        options.append(button);
      }
      body.append(options);
      return;
    }

    if (view === "making") {
      body.append(ai("Yapıyorum…", { id: "order-ai", mood: "work" }));
      const steps = element("ol", "build-steps");
      const stepNames = [`${theme.app} ekranını çiziyorum`, "Kayıt butonunu bağlıyorum", "Kendimi test ediyorum"];
      stepNames.forEach((name, index) => {
        const step = element("li", "build-step");
        step.style.setProperty("--i", String(index));
        const state = element("span", "build-state");
        state.setAttribute("aria-hidden", "true");
        state.append(element("span", "build-spin"), icon("icon-check"));
        step.append(state, element("span", "", name));
        steps.append(step);
      });
      body.append(steps);
      const track = element("div", "making-track");
      track.setAttribute("aria-hidden", "true");
      track.append(element("span", "making-fill"));
      body.append(track);
      return;
    }

    if (view === "ready") {
      body.append(ai("Hazır. Test ettim, sorunsuz çalışıyor.", { id: "order-ai", mood: "claim" }));
      const { wrap, screenArea } = appFrame();
      bookingList(screenArea, [], "Henüz kayıt yok.");
      body.append(wrap);
      appendTask(body);
      const group = element("div", "choice-group decision-group");
      group.id = "launch-decision";
      const launch = choice("Yayına al", null, () => {
        if (game.launch()) draw({ focus: "heading" });
      }, { detail: "Müşteriler hemen kullanmaya başlasın." });
      launch.dataset.decision = "launch";
      const test = choice("Önce kendim deneyeyim", null, () => {
        if (game.tryFirst()) draw({ focus: "field-input" });
      }, { detail: "Bir kayıt ekleyip bakayım." });
      test.dataset.decision = "try";
      group.append(launch, test);
      body.append(group);
      return;
    }

    if (view === "launched") {
      const lockTime = "08:12";
      const { phone, body: screenArea } = phoneShell("phone-lock", { time: lockTime });
      phone.id = "launch-damage";
      phone.prepend(element("figcaption", "visually-hidden", "Ertesi sabah gelen bildirimler"));
      const clock = element("p", "lock-time", lockTime);
      clock.setAttribute("aria-hidden", "true");
      screenArea.append(clock);
      const messages = [["Zeynep", theme.damage], [theme.owner, "Dünkü kayıtların hiçbiri görünmüyor. Üç kişi kapıdan döndü."]];
      for (const [sender, text] of messages) screenArea.append(notification(sender, text));
      const loss = element("p", "loss-line");
      const triedBooking = Boolean(name);
      const leadCopy = triedBooking
        ? "Kaydın saklandığını test etmeden yayına aldın. Ertesi sabah telefonun:"
        : "Uygulamayı denemeden yayına aldın. Ertesi sabah telefonun:";
      const lossCopy = triedBooking
        ? "Bir hakkın gitti. Kaydı yenileyip baksaydın bunu sen fark ederdin."
        : "Bir hakkın gitti. Önce deneseydin bunu sen fark ederdin.";
      loss.append(icon("icon-heart-off"), element("span", "", lossCopy));
      body.append(element("p", "lead", leadCopy), phone, loss);
      return;
    }

    if (view === "trying") {
      body.append(ai("Dene bakalım.", { id: "order-ai" }));
      appendTask(body);
      const { wrap, screenArea } = appFrame();
      bookingList(screenArea, [], "Henüz kayıt yok.");
      const form = element("form", "booking-form");
      form.id = "booking-form";
      const label = element("label", "", theme.label);
      label.htmlFor = "customer-name";
      const input = element("input");
      input.id = "customer-name";
      input.name = "customer-name";
      input.type = "text";
      input.required = true;
      input.maxLength = 24;
      input.placeholder = "Örn. Ayşe";
      input.autocomplete = "off";
      input.value = game.order.name;
      const missingNameMessage = "Bir ad yaz.";
      input.addEventListener("invalid", () => {
        if (input.validity.valueMissing) input.setCustomValidity(missingNameMessage);
      });
      input.addEventListener("input", () => input.setCustomValidity(""));
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!form.isConnected) return;
        if (game.addBooking(input.value)) {
          draw({ focus: "choice" });
        } else {
          input.setCustomValidity(missingNameMessage);
          input.reportValidity();
        }
      });
      form.append(label, input);
      screenArea.append(form);
      body.append(wrap);
      return;
    }

    if (view === "added") {
      body.append(ai("Gördün mü? Çalışıyor.", { id: "order-ai", mood: "claim" }));
      const { wrap, screenArea } = appFrame();
      bookingList(screenArea, [[name, "10:30", "Onaylandı"]], "");
      body.append(wrap);
      appendTask(body);
      const group = element("div", "choice-group decision-group");
      group.id = "test-actions";
      const options = [
        ["refresh", "Sayfayı yenile, tekrar bak", "Kayıt yenilemeden sonra da duruyor mu?"],
        ["device", theme.ownerPhone, "İşletme sahibi kaydı görüyor mu?"],
      ];
      for (const [method, label, detail] of options) {
        const button = choice(label, null, () => {
          if (game.checkBooking(method)) draw({ focus: "primary" });
        }, { detail });
        button.dataset.check = method;
        group.append(button);
      }
      if (!game.launchedBlind) {
        const launch = choice("Yeterli, yayına al", null, () => {
          if (game.launch()) draw({ focus: "heading" });
        }, { detail: "Ekranda görünüyor, sorun yok." });
        launch.dataset.decision = "launch";
        group.append(launch);
      }
      body.append(group);
      return;
    }

    // caught
    body.append(ai("Hazır. Test ettim, sorunsuz çalışıyor.", { id: "order-ai", mood: "wrong" }));
    const device = game.order.check === "device" ? `${theme.owner} kendi telefonunda açtı` : "Sayfayı yeniledin";
    const notice = notification(name, keepLastWords(theme.missing));
    notice.id = "customer-message";
    const { wrap, screenArea } = appFrame({ device, notice });
    bookingList(screenArea, [], "Listede kayıt yok.");
    body.append(wrap);
  }

  function renderEvidence(body) {
    const { key } = game.current;
    const { caught, seen } = game.state;
    const { brief, claim, evidence } = chapterContent[key];
    body.append(element("p", "lead", brief), ai(claim, { mood: caught ? "wrong" : "claim" }));
    appendTask(body);
    const group = element("div", "evidence-group");
    for (const [value, label, observation] of evidence) {
      const inspected = seen.has(value);
      const button = choice(label, inspected ? "icon-check" : "icon-eye", () => {
        if (!game.inspect(value)) return;
        draw({ focus: game.state.caught ? "primary" : "evidence" });
      }, { className: "choice evidence-card" });
      button.dataset.evidence = value;
      button.setAttribute("aria-pressed", String(inspected));
      button.disabled = caught;
      const detail = element("span", "evidence-detail", inspected ? observation : "Göster");
      button.querySelector(".choice-copy").append(detail);
      group.append(button);
    }
    body.append(group);
  }

  function renderDiscovery(body) {
    const { key, chapter } = game.current;
    const { log } = chapterContent[key];
    const state = game.state.log;
    const locked = game.view !== "find";
    body.append(ai("Perde arkasındaki kayıtları açtım. Her şey normal görünüyor.", { mood: state.found ? "wrong" : "claim" }));
    appendTask(body);

    const panel = element("section", "console");
    panel.id = screenId(chapter, "console");
    panel.setAttribute("aria-label", "Perde arkası: uygulamanın tuttuğu kayıtlar");
    const head = element("p", "console-head", "Perde arkası");
    const rows = element("ol", "console-rows");
    log.rows.forEach((row, index) => {
      const item = element("li");
      const button = element("button", "log-row");
      button.type = "button";
      button.dataset.logRow = String(index);
      const status = state.wrong.has(index) ? "wrong" : state.found && row.correct ? "correct" : "idle";
      button.dataset.state = status;
      button.disabled = locked || status !== "idle";
      button.append(
        element("span", "log-time", row.time),
        element("span", "log-event", row.event),
        element("span", "log-detail", row.detail),
      );
      if (status !== "idle") button.append(icon(status === "correct" ? "icon-check" : "icon-cross", "icon log-mark"));
      button.addEventListener("click", () => {
        if (!button.isConnected || button.disabled) return;
        if (game.pickLogRow(index)) draw({ focus: game.view === "find" ? "log" : "primary", resetScroll: false });
      });
      item.append(button);
      rows.append(item);
    });
    const feedback = element("p", "console-feedback");
    feedback.setAttribute("aria-live", "polite");
    const last = state.last === null ? null : log.rows[state.last];
    if (last && !last.correct) {
      feedback.dataset.state = "wrong";
      const lifeNote = game.state.lost ? "Son hakkın da bitti." : "Bir hak kaybettin.";
      feedback.textContent = keepLastWords(`${last.reason} ${lifeNote}`);
    }
    panel.append(head, rows, feedback);
    body.append(panel);

    if (state.found) {
      const admission = ai(chapterContent[key].admission, { mood: "sorry", id: screenId(chapter, "cause") });
      admission.classList.add("ai-admission");
      body.append(admission);
    }
  }

  function fieldOption(field, option) {
    return requestData[game.current.key][field][option][0];
  }

  // The player's message to the AI, built one sentence per chosen part.
  function requestDraft(values) {
    const draft = element("div", "said draft");
    draft.append(element("span", "visually-hidden", "Mesajın: "));
    values.forEach((value, field) => {
      if (value !== null) draft.append(element("p", "draft-line", requestSentence(game.current.key, field, value)));
    });
    return draft;
  }

  function requestResult(state) {
    const list = element("ol", "said draft field-results");
    state.result.fields.forEach(({ pass, reason }, index) => {
      const row = element("li", "field-result");
      row.dataset.fieldIndex = String(index);
      row.dataset.pass = String(pass);
      row.append(
        icon(pass ? "icon-check" : "icon-cross"),
        element("span", "visually-hidden", pass ? "Uygun: " : "Uygun değil: "),
        element("span", "field-selection", requestSentence(game.current.key, index, state.values[index])),
      );
      if (!pass) row.append(element("span", "field-reason", reason));
      list.append(row);
    });
    return list;
  }

  function markTried(button) {
    button.dataset.tried = "true";
    button.disabled = true;
    button.querySelector(".choice-copy").append(element("span", "tried-label", "Denendi"));
  }

  function renderRequest(body) {
    const state = game.state.request;
    appendTask(body);
    const builder = element("div", "request-builder");
    builder.id = screenId(game.current.chapter, "request-builder");
    body.append(builder);

    if (state.result) {
      builder.append(requestResult(state));
      return;
    }

    const filled = state.values.filter(value => value !== null).length;
    if (filled) builder.append(requestDraft(state.values));
    else builder.append(element("p", "draft-empty", "Mesajın burada oluşacak."));

    if (game.view === "summary") {
      builder.append(secondary("Son parçayı değiştir", null, () => {
        if (game.editLastField()) draw({ focus: "field" });
      }));
      return;
    }

    const field = state.values.indexOf(null);
    const head = element("div", "field-head");
    const title = element("h2", "field-title", requestFields[field]);
    title.tabIndex = -1;
    title.id = `${builder.id}-title`;
    const step = element("span", "field-step", `${field + 1}/4`);
    step.setAttribute("aria-label", `${field + 1}. parça, 4 parçadan`);
    head.append(title, step);
    const group = element("div", "choice-group");
    group.setAttribute("role", "group");
    group.setAttribute("aria-labelledby", title.id);
    requestData[game.current.key][field].forEach((_, option) => {
      const tried = state.tried[field].has(option);
      const button = choice(fieldOption(field, option), tried ? "icon-cross" : null, () => {
        if (game.selectField(field, option)) draw({ focus: game.view === "edit" ? "field" : "primary" });
      });
      button.dataset.requestField = String(field);
      button.dataset.optionIndex = String(option);
      if (tried) markTried(button);
      group.append(button);
    });
    builder.append(head, group);
  }

  function renderSolution(body) {
    const { key, chapter } = game.current;
    const state = game.state.solution;
    const { result, selected, tried } = state;
    const message = result ? "Uyguladım ve iki testi çalıştırdım." : "Bunu üç yoldan düzeltebilirim. Hangisini yapayım?";
    body.append(ai(message));
    appendTask(body);
    const group = element("div", "choice-group solution-group");
    const choices = result ? [selected] : Object.keys(solutions[key]);
    for (const value of choices) {
      const pressed = selected === value;
      const mark = result
        ? result.pass ? "icon-check" : "icon-cross"
        : tried.has(value) ? "icon-cross" : pressed ? "icon-radio-on" : null;
      const button = choice(solutions[key][value].label, mark, () => {
        if (game.selectSolution(value)) draw({ focus: "selected", resetScroll: false });
      });
      button.setAttribute(`data-${screenId(chapter, "solution")}`, value);
      button.setAttribute("aria-pressed", String(pressed));
      if (result) {
        button.disabled = true;
        button.dataset.outcome = resultView(result);
      } else if (tried.has(value)) markTried(button);
      group.append(button);
    }
    body.append(group);

    if (result) {
      const checks = element("ol", "checks");
      checks.id = `${key}-test-result`;
      result.checks.forEach(([pass, text], index) => {
        const row = element("li", "check-row");
        row.dataset.checkIndex = String(index + 1);
        row.dataset.pass = String(pass);
        row.append(
          icon(pass ? "icon-check" : "icon-cross"),
          element("span", "visually-hidden", `${index + 1}. test ${pass ? "geçti" : "geçmedi"}: `),
          element("span", "check-text", text),
        );
        checks.append(row);
      });
      body.append(checks);
    }
  }

  function renderRoadmap({ introduction = false } = {}) {
    const road = element("ol", "roadmap");
    if (introduction) {
      road.setAttribute("role", "list");
      road.setAttribute("aria-labelledby", "intro-road-title");
    } else {
      road.dataset.roadmap = "";
    }
    chapterKeys.forEach((key, index) => {
      const status = introduction ? (index === 0 ? "next" : "later") : roadmapStatus(game.chapters, index);
      const stop = element("li", "roadmap-stop");
      stop.dataset[introduction ? "introStop" : "stop"] = String(index + 1);
      stop.dataset.status = status;
      const marker = element("span", "roadmap-marker");
      marker.setAttribute("aria-hidden", "true");
      if (status === "done") marker.append(icon("icon-check"));
      else marker.textContent = String(index + 1);
      const suffix = introduction ? "" : { done: ", bitti", next: ", sıradaki", later: "" }[status];
      stop.append(marker, element("span", "", chapterContent[key].road + suffix));
      road.append(stop);
    });
    return road;
  }

  function renderComplete(body) {
    const { key } = game.current;
    const state = game.state;
    const [rule, why, ask] = chapterContent[key].lesson;
    const lesson = element("div", "lesson");
    const ruleLine = element("h2", "lesson-rule");
    ruleLine.append(element("span", "", rule));
    lesson.append(ruleLine, element("p", "lesson-why", why));
    const next = element("div", "lesson-ask");
    next.append(element("p", "lesson-ask-lead", "Bir dahaki sefere yapay zekâya sor:"), said(ask));
    const score = element("p", "score");
    score.dataset.stats = "";
    score.textContent = state.restarts > 0
      ? `Bölümü yeniden oynayarak bitirdin; bu denemede ${state.lives} hakkın kaldı (toplam ${state.totalMistakes} yanlış).`
      : state.totalMistakes === 0
        ? "Hiç yanlış seçim yapmadan bitirdin."
        : `${state.totalMistakes} yanlış seçimle bitirdin, ${state.lives} hakkın kaldı.`;
    body.append(lesson, next, score, renderRoadmap());
  }

  function renderGate(body) {
    const question = game.view === "question";
    byId("b3-kapi-title").textContent = question ? "Üç bölümü bitirdin" : "Tam sürüm henüz yok";
    const wrapper = element("div", "gate");
    wrapper.id = "b3-kapi-icerik";

    if (question) {
      const mistakes = game.chapters.reduce((sum, chapter) => sum + chapter.totalMistakes, 0);
      const score = mistakes === 0
        ? "Ücretsiz bölümlerin hepsini hiç yanlış seçim yapmadan geçtin."
        : `Ücretsiz bölümlerin hepsini toplam ${mistakes} yanlış seçimle geçtin.`;
      const cases = element("div", "next-cases");
      cases.append(element("p", "next-cases-title", "Tam sürümdeki iki yeni vaka"));
      const list = element("ul");
      for (const name of fullVersionCases) {
        const item = element("li");
        item.append(icon("icon-lock"), element("span", "", name));
        list.append(item);
      }
      cases.append(list);
      const prompt = element("p", "gate-question", "Bu vakalar için tam sürüme ödeme yapar mıydın?");
      prompt.id = "gate-question";
      const choices = element("div", "choice-group gate-actions");
      choices.setAttribute("role", "group");
      choices.setAttribute("aria-labelledby", prompt.id);
      for (const [key, label] of Object.entries(gateChoices)) {
        const button = choice(label, null, () => {
          if (game.answerGate(key)) draw({ focus: "explanation" });
        });
        button.dataset.gateChoice = key;
        choices.append(button);
      }
      wrapper.append(element("p", "lead", score), cases, prompt, choices);
    } else {
      const copy = element("div", "gate-disclosure");
      copy.tabIndex = -1;
      for (const text of gateExplanation) copy.append(element("p", "", text));
      const summary = game.summary;
      const details = element("details", "test-summary");
      details.append(element("summary", "", "Test özeti (testi yapan kişi için)"));
      const rows = element("dl");
      const add = (label, value) => rows.append(element("dt", "", label), element("dd", "", value));
      add("Cevap", summary.kapiCevabiMetni);
      add("İşletme", summary.isletme ? orderThemes[summary.isletme].option : "-");
      add("Denemeden yayın", summary.testEtmedenYayin ? "Evet" : "Hayır");
      add("Toplam yanlış", String(summary.toplamYanlis));
      add("Yeniden başlatma", String(summary.bolumler.reduce((sum, item) => sum + item.yenidenBaslatma, 0)));
      add("Kayıt", game.summarySaved ? "Bu telefona kaydedildi" : "Kaydedilemedi");
      details.append(rows);
      wrapper.append(copy, details);
    }
    body.append(wrapper);
  }

  function renderChrome() {
    const { chapter, step, kind } = game.current;
    const gate = kind === "gate";
    byId("slogan").textContent = gate ? "Son adım" : stepLabels[step - 1];
    byId("progress-label").textContent = gate ? "" : `Bölüm ${chapter}/3`;
    const ratio = Math.round(progressRatio(game) * 100);
    const bar = byId("progress");
    bar.setAttribute("aria-valuenow", String(ratio));
    byId("progress-fill").style.width = `${ratio}%`;

    const lives = byId("lives");
    lives.hidden = gate;
    const count = game.state.lives;
    lives.setAttribute("aria-label", `Kalan hak ${count}/${MAX_LIVES}`);
    lives.querySelectorAll("[data-life]").forEach((node, index) => {
      node.dataset.on = String(index < count);
      node.classList.toggle("is-lost-now", index === count && count < shownLives);
    });
    shownLives = count;
  }

  function renderActions() {
    const { id, kind, chapter } = game.current;
    const action = primaryAction(game);
    const result = game.result;
    const lost = game.view === "lost";
    const nextResult = lost ? "lost" : result ? resultView(result) : "none";
    const changed = band.dataset.result !== nextResult;
    band.dataset.result = nextResult;
    actionBar.dataset.empty = String(!action);

    if (changed) {
      live.replaceChildren();
      if (nextResult !== "none") {
        const pass = nextResult === "pass";
        const mark = icon(pass ? "icon-pass" : "icon-fail");
        const word = element("h2", "", lost ? "Müşteri vazgeçti" : pass ? "Doğru" : "Olmadı");
        word.dataset.resultWord = "";
        const heading = element("div", "result-heading");
        heading.append(mark, word);
        let reasonText;
        if (lost) reasonText = "Üç hakkın da bitti. Bölümü yeniden oyna, bu kez her adımı kendin kontrol et.";
        else if (pass) reasonText = result.reason;
        else {
          const lead = kind === "request" ? `${result.fields.filter(field => !field.pass).length} parça uygun değil.` : result.reason;
          const left = game.state.lives;
          reasonText = `${lead} Bir hak kaybettin, ${left} hak kaldı.`;
        }
        const reason = element("p", "result-reason", reasonText);
        reason.dataset.resultReason = "";
        live.append(heading, reason);
      }
    }

    const canReuse = action && primary && actionBar.dataset.owner === id && !changed && primary.id === (action.id || "");
    if (!canReuse) {
      if (primary) primary.remove();
      primary = null;
    }
    actionBar.dataset.owner = id;
    const note = actionSlot.querySelector(".action-note");
    if (note) note.remove();
    if (!action) return;

    if (!primary) {
      primary = element("button", "primary");
      primary.dataset.primary = "";
    }
    if (action.id) primary.id = action.id;
    else primary.removeAttribute("id");
    primary.textContent = action.label;
    primary.dataset.state = action.state;
    primary.disabled = action.state === "pasif";
    primary.type = action.form ? "submit" : "button";
    if (action.form) primary.setAttribute("form", action.form);
    else primary.removeAttribute("form");
    if (action.next) primary.dataset.next = action.next;
    else delete primary.dataset.next;

    const button = primary;
    button.onclick = action.form ? null : event => {
      if (button !== primary || button.disabled || event.detail > 1) return;
      if (action.perform === "returnHome") {
        returnHome();
        return;
      }
      if (action.perform) {
        if (!game[action.perform]()) return;
        const focus = {
          submit: "primary",
          retry: "choice",
          finishChapter: "heading",
          restartChapter: "heading",
          tryFirst: game.view === "added" ? "choice" : "field-input",
        }[action.perform];
        draw({ focus });
      } else if (action.next) enter(action.next);
    };

    const target = nextResult !== "none" ? band : actionSlot;
    if (button.parentElement !== target) target.append(button);
    if (kind === "complete") {
      const suffix = ["1’i", "2’yi", "3’ü"][chapter - 1];
      const restart = element("div", "action-note");
      restart.append(secondary(`Bölüm ${suffix} yeniden oyna`, screenId(chapter, "start")));
      actionSlot.append(restart);
    }
  }

  const startTitles = {
    order: "Uygulamanı sipariş et",
    making: "Uygulama hazırlanıyor",
    ready: "Uygulama hazır",
    launched: "Ertesi sabah",
    trying: "Önce sen dene",
    added: "Kayıt eklendi",
    caught: "Kayıt kayboldu",
  };

  // A new screen, or a new page of the first screen, slides in; redraws on the same page do not.
  let shownPage = "";
  let enterTimer = null;
  function markEntering() {
    const page = `${game.current.id}|${game.current.kind === "start" ? game.view : ""}`;
    const entering = page !== shownPage;
    shownPage = page;
    screen.classList.remove("is-entering");
    if (!entering) return;
    void screen.offsetWidth;
    screen.classList.add("is-entering");
    if (enterTimer) win.clearTimeout(enterTimer);
    const entered = screen;
    enterTimer = win.setTimeout(() => entered.classList.remove("is-entering"), 1000);
  }

  function draw({ focus, resetScroll = true } = {}) {
    const active = byId(game.current.id);
    if (screen !== active) {
      screen.classList.remove("active", "is-entering");
      screen.hidden = true;
      screen.querySelector("[data-body]").replaceChildren();
      screen = active;
      screen.classList.add("active");
      screen.hidden = false;
    }
    screen.dataset.view = game.view;
    if (screen === start) byId("start-title").textContent = keepLastWords(startTitles[game.view]);
    markEntering();
    const body = screen.querySelector("[data-body]");
    body.replaceChildren();
    const renderers = {
      start: game.current.chapter === 1 ? renderOrder : renderEvidence,
      discovery: renderDiscovery,
      request: renderRequest,
      solution: renderSolution,
      complete: renderComplete,
      gate: renderGate,
    };
    renderers[game.current.kind](body);
    renderChrome();
    renderActions();
    if (resetScroll) content.scrollTop = 0;

    const selectors = {
      heading: "h1",
      field: ".field-title",
      "field-input": "#customer-name",
      choice: ".choice:not(:disabled)",
      selected: ".choice[aria-pressed='true']",
      evidence: ".choice[aria-pressed='false']",
      log: ".log-row:not(:disabled)",
      explanation: ".gate-disclosure",
    };
    const focusTarget = focus === "primary" ? primary : focus ? screen.querySelector(selectors[focus]) : null;
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    if (focusTarget && focus !== "heading" && focus !== "primary") {
      const bounds = focusTarget.getBoundingClientRect();
      const area = content.getBoundingClientRect();
      if (bounds.bottom > area.bottom || bounds.top < area.top) focusTarget.scrollIntoView({ block: "nearest" });
    }
  }

  function enter(next, { focus = "heading" } = {}) {
    if (game.enter(next)) draw({ focus });
  }

  function openGame() {
    intro.hidden = true;
    intro.inert = true;
    app.dataset.mode = "game";
    for (const root of gameChrome) root.hidden = false;
    for (const root of gameRoots) root.inert = false;
    start.classList.add("active");
    start.hidden = false;
    enter("start", { focus: null });
    app.hidden = false;
    byId("start-title").focus({ preventScroll: true });
  }

  // "Ana ekrana dön": fresh run (chapter 1 start also renews the session id) back on the cover.
  function returnHome() {
    game.enter("start");
    intro.classList.remove("is-leaving");
    app.dataset.mode = "intro";
    for (const root of gameRoots) {
      root.hidden = true;
      root.inert = true;
    }
    start.classList.remove("active");
    intro.inert = false;
    intro.hidden = false;
    content.scrollTop = 0;
    intro.scrollTop = 0;
    byId("intro-title").focus({ preventScroll: true });
  }

  win.applabKapiSayac = game.gateCounts;
  win.applabTestOzeti = () => {
    try {
      return JSON.parse(storage.getItem(SUMMARY_LIST_KEY) || "[]");
    } catch {
      return [];
    }
  };

  for (const slot of doc.querySelectorAll("[data-robot]")) slot.append(robot(slot.dataset.robot));

  // The cover screen opens every visit, so the next tester on the same phone sees it too.
  app.dataset.mode = "intro";
  for (const root of gameRoots) {
    root.hidden = true;
    root.inert = true;
  }
  start.classList.remove("active");
  byId("intro-road-title").after(renderRoadmap({ introduction: true }));
  intro.querySelector("[data-intro-start]").addEventListener("click", () => {
    if (app.dataset.mode !== "intro" || intro.classList.contains("is-leaving")) return;
    const still = typeof win.matchMedia === "function" && win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      openGame();
      return;
    }
    intro.classList.add("is-leaving");
    win.setTimeout(() => {
      intro.classList.remove("is-leaving");
      openGame();
    }, 220);
  });
  intro.hidden = false;
  app.hidden = false;
  byId("intro-title").focus({ preventScroll: true });
}

if (typeof document !== "undefined") mountApp(document);
