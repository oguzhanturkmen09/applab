"use strict";

const APP_VERSION = "2026-12-13-v4.1";
const ORDER_DELAY_MS = 1200;
const PILOT_THEME = "kuafor";
const SUMMARY_KEY = "applab-test-ozeti";
const SUMMARY_LIST_KEY = "applab-test-ozetleri";
const SUMMARY_LIMIT = 50;

// Object'in hasOwn yardımcısı iOS 15.4 öncesinde yok; eski biçim oyunun orada da çalışmasını sağlar.
function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

const orderThemes = {
  kuafor: {
    app: "Kuaför Randevu",
    title: "Bugünkü randevular",
    label: "Müşteri adı",
    owner: "Salonun telefonu",
    ownerPhone: "Salonun telefonunda aç",
    missing: "Randevu aldım ama adımı listede göremiyorum.",
    morning: [["Zeynep", "Saat 10:30 için randevu almıştım. Adım neden listede yok?"], ["Hakan", "Dün randevu aldım. Bugün saatimi göremiyorum."]],
  },
};

// Duru is the salon's first live customer. Her two bookings feed the first release, the B2 trial and the second release.
const DURU = { name: "Duru", today: "10:30", tomorrow: "14:00", services: { today: "Saç kesimi", tomorrow: "Fön" } };
const BUSY = "10:30";
const FREE = "11:00";
// B3 cast. The first customer already holds the busy slot; the second asks for a time.
const mainCast = { first: "Elif", second: "Can", busy: BUSY, free: FREE };
const practiceCast = { first: "Selin", second: "Deniz", busy: "14:00", free: "15:00" };

const chapterContent = {
  b1: {
    pages: {
      start: "Yayına hazır mı?", discovery: "Kayıt nereye gitti?",
      request: "Ne değişsin?", verify: "Aynı randevuyu yeniden al", complete: "İki telefonda da görünüyor",
    },
    done: "Sayfayı yeniledin ve aynı kaydı salonun telefonunda gördün.",
    release: "Uygulamayı yayına al",
  },
  b2: {
    pages: { start: "Duru’nun iki randevusu", complete: "Yarınki randevu yerinde" },
    done: "Yalnızca bugünkü randevu silindi.",
    release: "Güncellemeyi yayına al",
  },
  b3: {
    pages: { start: "Tek koltuk, iki müşteri", complete: "İki müşteri, iki ayrı saat" },
    done: "Elif’in kaydı duruyor ve Can boş saati alabildi.",
    release: "Son güncellemeyi yayına al",
  },
};

// The two live moments between the chapters. Their rows come from the same constants as the trials,
// never from the player's trial lists, so a trial cannot change what the customers saw.
const liveStory = {
  b1: {
    title: "İlk müşterin Duru!",
    rows: [
      ["Bugün " + DURU.today, DURU.name + " · " + DURU.services.today, "check"],
      ["Yarın " + DURU.tomorrow, DURU.name + " · " + DURU.services.tomorrow, "check"],
    ],
    from: DURU.name,
    when: "Bir süre sonra",
    text: "Bugün gelemiyorum. Yarınki randevum kalsın, bugünkünü iptal edebilir miyim?",
    action: "İptal özelliğini ekle",
  },
  b2: {
    title: "İptal özelliği yayında!",
    rows: [
      ["", DURU.name + " bugünkü " + DURU.today + " randevusunu iptal etti.", "cross"],
      ["Yarın " + DURU.tomorrow, DURU.name, "check"],
      ["Bugün " + BUSY, mainCast.first, "check"],
    ],
    note: "Salonda tek koltuk var.",
    from: mainCast.second,
    when: "Bir süre sonra",
    text: "Ben de 10:30’a gelebilir miyim?",
    action: "Çift randevuyu önle",
  },
};

const gateChoices = { evet: "Evet, oynamak isterim", hayir: "Hayır, istemem", gec: "Geç" };
const replayChoices = { tekrar: "Tekrar oyna", gec: "Geç" };
const chapterKeys = Object.keys(chapterContent);
const screenId = (chapter, kind) => chapter === 1 ? kind : chapterKeys[chapter - 1] + "-" + kind;
const screens = {};
chapterKeys.forEach((key, index) => {
  const chapter = index + 1;
  Object.entries(chapterContent[key].pages).forEach(([kind, title]) => {
    const id = screenId(chapter, kind);
    screens[id] = { id, chapter, key, kind, title };
  });
});
// screenId(1, "live") would be the bare "live", so the two release screens are mapped by hand.
for (const key of Object.keys(liveStory)) {
  const id = key + "-live";
  screens[id] = { id, chapter: chapterKeys.indexOf(key) + 1, key, kind: "live", title: liveStory[key].title };
}
screens.gate = { id: "gate", chapter: chapterKeys.length, kind: "gate", title: "" };

const checks = { refresh: "Sayfayı yenile", device: "Salonun telefonunda aç" };
const conditions = {
  refresh: "Yenileyince kayıt kalsın.",
  screen: "Ekranda ‘Onaylandı’ yazsın.",
  device: "Salonun telefonunda da görünsün.",
};
// The second option is a decoy: the app already showed "Onaylandı" while losing the record.
const neededConditions = ["refresh", "device"];
const sampleNames = ["Ayşe", "Kerem", "Selin"];
// The player names the salon. The name only labels the app; it never enters the test records.
const salonNames = ["Köşe Kuaför", "Makas Atölyesi", "Saç Durağı"];
// Salon setup has two steps: the name, then the colour of the inner salon app only.
const salonColors = [
  { id: "mor", label: "Mor" },
  { id: "lacivert", label: "Lacivert" },
  { id: "zumrut", label: "Zümrüt" },
];
const defaultSalonColor = salonColors[0].id;
// The setup only names and paints the app; the first real choice is the release decision on "ready".
const setupViews = ["order", "color", "making"];
const b3Titles = ["Tek koltuk, iki müşteri", "Düzeltme işe yaradı mı?", "Can randevu alabiliyor mu?"];
// What the salon phone calls the chair at each stage; the replay never names its version.
const b3Stages = ["Tek koltuk kuralı", "İlk düzeltme", "İkinci düzeltme"];

// Behind the scenes, in order. Each row: [source, what happened, shows the loss or its cause].
function logRows(method) {
  return [
    ["", "10:30 için randevu istendi.", false],
    ["", "Randevu listede göründü.", false],
    ["Uygulama kaydı", "Randevu yalnızca açık sayfada kaldı.", true],
    [method === "device" ? "Salonun telefonu" : "Yenileme", "Listede 0 kayıt", true],
  ];
}

// The B1 request as the player's own message: what they saw, then the chosen sentences in a fixed order.
// It never holds the player's typed name or a guess about the cause.
function requestMessage(method, selected) {
  const seen = method === "device" ? "10:30’a randevu ekledim. Salonun telefonunda görünmedi."
    : "10:30’a randevu ekledim. Sayfayı yenileyince kayboldu.";
  const keys = Object.keys(conditions).filter(key => selected.has(key));
  if (keys.length === 2 && keys[0] === "refresh" && keys[1] === "device") {
    return seen + " Yenileyince kayıt kalsın ve salonun telefonunda da görünsün.";
  }
  return [seen, ...keys.map(key => conditions[key])].join(" ");
}

function keepLastWords(text) {
  // Short labels wrap better on their own; only longer lines get the joined last words.
  if (String(text).length < 32) return text;
  return text.replace(/(\S)\s+(?=\S+\s*$)/u, "$1\u00a0");
}

// Minutes and seconds for the pilot record, e.g. 245 → "4:05".
function formatDuration(seconds) {
  if (typeof seconds !== "number" || !isFinite(seconds) || seconds < 0) return "-";
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

function normalizeCustomerName(value) {
  return String(value || "").trim().slice(0, 24).trimEnd();
}

// The only text the player can share. It names one of the fixed salon names and nothing else.
function shareMessage(salon) {
  return "AppLab’de " + salon + " için randevu uygulamamı kurup yayına aldım!";
}

function createGateCounter() {
  const counts = Object.fromEntries(Object.keys(gateChoices).map(key => [key, 0]));
  return {
    increment(key) {
      if (!hasOwn(counts, key)) return false;
      counts[key]++;
      return true;
    },
    snapshot() { return { ...counts }; },
  };
}

function buildTestSummary({ chapters, theme, firstDecision, finish, time, session, started, step }) {
  return {
    surum: APP_VERSION,
    oturum: session,
    baslangic: started,
    zaman: time,
    sureSaniye: Math.max(0, Math.floor((Date.parse(time) - Date.parse(started)) / 1000)),
    sonAdim: step,
    anaOyunSaniye: finish.seconds,
    // Seconds from Başla to the first release decision on the ready screen ("Yayına al" or "Önce kendim deneyeyim").
    ilkKontrolSaniye: finish.firstChoiceSeconds,
    devamTercihi: finish.choice,
    devamBasladi: finish.practice.evidence.size > 0,
    devamTamamlandi: finish.practice.completed,
    devamYaridaGecti: finish.skipped,
    devamSurumu: finish.practice.version || null,
    devamKararlari: finish.practice.decisions.slice(),
    yeniVakaSorusuGoruldu: finish.view === "question" || finish.view === "end",
    yeniVakaIlgisi: finish.interest,
    kapiCevabi: finish.interest,
    kapiCevabiMetni: gateChoices[finish.interest] || null,
    isletme: theme,
    ilkYayinKarari: firstDecision,
    testEtmedenYayin: firstDecision === null ? null : firstDecision !== "doğruladı",
    toplamYanlis: chapters.reduce((sum, c) => sum + c.totalMistakes, 0),
    ipucuSayisi: chapters.reduce((sum, c) => sum + c.hintsShown, 0),
    bolumler: chapters.map((c, index) => ({
      bolum: index + 1,
      tamamlandi: c.completed,
      yanlis: c.totalMistakes,
      yenidenBaslatma: c.restarts,
      ipucuSayisi: c.hintsShown,
      kararlar: c.decisions.slice(),
      yapilanKontroller: [...c.evidence],
      uygulamaSurumu: c.version,
      gereksizHataBildirimi: c.unnecessary,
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
    completed: false,
    totalMistakes: previous ? previous.totalMistakes : 0,
    restarts: previous ? previous.restarts + 1 : 0,
    hintsShown: previous ? previous.hintsShown : 0,
    decisions: previous ? previous.decisions : [],
    unnecessary: previous ? previous.unnecessary : 0,
    version: 0, hintLevel: 0, feedback: "", evidence: new Set(),
  };
}

// Decisions survive retries. Evidence belongs to a single version and run.
function recordDecision(state, step, action, passed) {
  const hintLevel = state.hintLevel;
  state.decisions.push({
    adim: step, secim: action, basarili: passed, ipuclu: hintLevel > 0,
    ipucuSeviyesi: hintLevel, tekrar: state.restarts, surum: state.version,
  });
  if (passed === false) state.totalMistakes++;
}

function suggest(state, text, kind = "feedback") {
  state.feedback = text;
  state.feedbackKind = kind;
  return true;
}

function resetEvidence(state) {
  state.version++;
  state.evidence.clear();
  state.hintLevel = 0;
  state.feedback = "";
}

// attempts keeps every answer; slots is the calendar the app shows now. pending is a finding that was
// recorded without a choice screen and lives only in memory; a new schedule clears it.
function newSchedule(cast = mainCast) {
  return {
    cast, report: false, marked: null, attempts: {}, notice: null, last: null, pending: null, waiting: false,
    slots: { [cast.busy]: [cast.first], [cast.free]: [] },
  };
}

// Reads a schedule without changing it. Each answer is judged against the calendar before that request:
// the busy slot should refuse and the free slot should accept. An untried slot is never counted as refused.
function inspectBoard(board) {
  const { first, second, busy, free } = board.cast;
  const tried = [busy, free].filter(time => hasOwn(board.attempts, time));
  const wrong = time => time === busy ? board.attempts[time] : !board.attempts[time];
  const errors = tried.filter(wrong);
  const records = Object.keys(board.slots).length === 2
    && holds(board.slots[busy] || [], first) && holds(board.slots[free] || [], second);
  const both = tried.length === 2;
  return { tried, errors, both, records, ready: both && !errors.length && records };
}

function holds(names, name) {
  return names.length === 1 && names[0] === name;
}

// Store only the simulated records that the app would actually have persisted.
function saveBooking(state, name) {
  state.preview = { name, time: BUSY };
  state.records = state.version === 0 ? [] : [{ ...state.preview }];
}

function createGame({
  setTimer = setTimeout, onReady = () => {}, storage = null, now = () => new Date(),
  gateCounter = createGateCounter(),
} = {}) {
  function chapterState(key, previous) {
    const state = newChapterState(previous);
    if (key === "b1") Object.assign(state, {
      records: [], preview: null, log: null, wrong: new Set(), request: new Set(), lastCheck: null,
    });
    // The trial copy starts from the same two bookings that the first release showed.
    if (key === "b2") Object.assign(state, {
      day: "today", appointments: { today: DURU.today, tomorrow: DURU.tomorrow }, cancelled: false,
    });
    if (key === "b3") state.schedule = newSchedule(mainCast);
    return state;
  }
  const chapters = chapterKeys.map(key => chapterState(key));
  let current = screens.start;
  const initialOrder = () => ({ view: "order", theme: PILOT_THEME, salon: "", color: defaultSalonColor, name: "", check: null });
  let order = initialOrder();
  let firstDecision = null;
  const finish = {
    view: "result", seconds: null, firstChoiceSeconds: null, choice: null, skipped: false, interest: null,
    practice: newChapterState(),
  };
  let launchedBlind = false;
  // Within one run of a chapter the bar only moves forward. Replaying a chapter or rewinding B1 after a blind release starts a new run.
  let rewinds = 0;
  let progressMark = { run: "", value: 0 };
  let summary = null;
  let summarySaved = false;
  const session = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const started = now().toISOString();

  function elapsedSeconds() {
    return Math.max(0, Math.floor((now() - Date.parse(started)) / 1000));
  }

  function markFirstChoice() {
    if (finish.firstChoiceSeconds === null) finish.firstChoiceSeconds = elapsedSeconds();
  }

  function move(kind) {
    current = screens[screenId(current.chapter, kind)];
    game.state.feedback = "";
    game.state.hintLevel = 0;
    return true;
  }

  function approve(valid, reason) {
    const state = game.state;
    recordDecision(state, "onay", "onayla", valid);
    if (!valid) return suggest(state, reason);
    state.completed = true;
    return move("complete");
  }

  // A wrong release in B3 is answered by the customer who would have been hurt, not by a hint.
  function hurt(board, sender, text) {
    board.notice = [sender, text];
    recordDecision(game.state, "onay", "onayla", false);
    game.state.feedback = "";
    return true;
  }

  const game = {
    chapters,
    get current() { return current; },
    get state() { return finish.view === "practice" ? finish.practice : chapters[current.chapter - 1]; },
    get order() { return order; },
    get theme() { return orderThemes[order.theme]; },
    get appName() { return order.salon || orderThemes[order.theme].app; },
    get launchedBlind() { return launchedBlind; },
    get live() { return current.kind === "live" ? liveStory[current.key] : null; },
    get finish() { return finish; },
    get summary() { return summary; },
    get summarySaved() { return summarySaved; },
    progress() {
      const value = progressRatio(game);
      const run = current.chapter + ":" + game.state.restarts + ":" + rewinds + ":" + finish.view;
      if (progressMark.run !== run) progressMark = { run, value };
      else progressMark.value = Math.max(progressMark.value, value);
      return progressMark.value;
    },
    checkpoint(step = current.id + "." + game.view) {
      summary = buildTestSummary({
        chapters, theme: order.theme, firstDecision, finish, time: now().toISOString(),
        session, started, step,
      });
      summarySaved = saveTestSummary(storage, summary);
    },
    get view() {
      const s = game.state;
      if (current.kind === "gate") return finish.view;
      if (current.kind === "live") return "live";
      if (current.kind === "complete") return "complete";
      if (current.kind === "discovery") return s.log === null ? "find" : "found";
      if (current.kind === "verify") return s.preview ? "checking" : "repeat";
      if (current.kind === "request") return "request";
      if (current.key === "b1") return order.view;
      if (current.key === "b2") return (s.cancelled ? "after-" : "before-") + s.day;
      return "v" + s.version + "-" + (s.schedule.report ? "report" : "book");
    },
    get hints() {
      const s = game.state;
      if (current.kind === "discovery" && s.log === null) return [
        "Onaydan sonra kaç kayıt kaldı?", "Son iki satırdan biri kaybı gösteriyor.",
      ];
      if (current.kind === "verify") return ["Aynı randevu hâlâ görünüyor mu?", "Yenile ve salonun telefonunda aç."];
      if (current.kind !== "start" || finish.view === "practice") return [];
      if (current.key === "b2") return ["İptalden sonra yarına baktın mı?", "Hangi kayıt Duru’nun isteğine uymuyor?"];
      if (current.key === "b3" && !s.schedule.report) return [
        ["Can hangi saati istedi?", "10:30’u iste ve takvime bak."],
        ["Bir saatin dolu olması diğerini etkiler mi?", "10:30 ve 11:00 yanıtlarını karşılaştır."],
        ["Elif’in kaydı hâlâ duruyor mu?", "İki saati dene ve isimleri karşılaştır."],
      ][s.version];
      return [];
    },
    showHint() {
      const message = game.hints[game.state.hintLevel];
      if (!message) return false;
      game.state.hintLevel++;
      game.state.hintsShown++;
      game.state.feedback = message;
      game.state.feedbackKind = "hint";
      return true;
    },
    // Releasing a finished chapter opens its live moment; the last release opens the result.
    next() {
      if (current.kind !== "complete" || !game.state.completed) return false;
      if (current.key === chapterKeys[chapterKeys.length - 1]) {
        current = screens.gate;
        if (finish.seconds === null) finish.seconds = elapsedSeconds();
      } else current = screens[current.key + "-live"];
      return true;
    },
    // The only action of a live moment: ask for the feature that the customer needs.
    advance() {
      if (current.kind !== "live") return false;
      current = screens[screenId(current.chapter + 1, "start")];
      return true;
    },
    replay() {
      if (current.kind !== "complete" || !["b1", "b2"].includes(current.key)) return false;
      chapters[current.chapter - 1] = chapterState(current.key, game.state);
      if (current.key === "b1") {
        // The salon's name and colour are the player's own choices; a replay starts again at the release decision.
        order = { ...initialOrder(), salon: order.salon, color: order.color, view: "ready" };
        launchedBlind = false;
      }
      return move("start");
    },

    // Step 1 of the setup: the name is kept and the colour step opens; nothing is built yet.
    chooseSalon(salon) {
      if (current.id !== "start" || order.view !== "order" || !salonNames.includes(salon)) return false;
      order.salon = salon;
      order.view = "color";
      return true;
    },

    // Step 2 of the setup: the colour only paints the inner salon app, then the build starts.
    chooseColor(color) {
      if (current.id !== "start" || order.view !== "color" || !salonColors.some(item => item.id === color)) return false;
      order.color = color;
      order.view = "making";
      const pending = order;
      setTimer(() => {
        if (current.id !== "start" || order !== pending || order.view !== "making") return;
        order.view = "ready";
        onReady();
      }, ORDER_DELAY_MS);
      return true;
    },

    launch() {
      if (current.id !== "start" || launchedBlind || !["ready", "added"].includes(order.view)) return false;
      if (order.view === "ready") markFirstChoice();
      launchedBlind = true;
      order.view = "launched";
      const decision = order.name ? "denedi ama doğrulamadı" : "hiç denemedi";
      if (firstDecision === null) firstDecision = decision;
      recordDecision(game.state, "yayın", decision, false);
      return true;
    },

    // Choosing to try first only fixes the time; the decision class waits for the first real check or an early release.
    tryFirst() {
      if (current.id !== "start" || !["ready", "launched"].includes(order.view)) return false;
      if (order.view === "ready") {
        markFirstChoice();
        recordDecision(game.state, "başlangıç", "dene", null);
      } else rewinds++;
      order.view = order.name ? "added" : "trying";
      return true;
    },

    addBooking(value) {
      const name = normalizeCustomerName(value);
      if (current.id !== "start" || order.view !== "trying" || !name) return false;
      order.name = name;
      saveBooking(game.state, name);
      order.view = "added";
      return true;
    },

    checkBooking(method) {
      if (current.id !== "start" || order.view !== "added" || !hasOwn(checks, method)) return false;
      if (firstDecision === null) firstDecision = "doğruladı";
      game.state.evidence.add(method);
      recordDecision(game.state, "kontrol", method, true);
      order.check = method;
      order.view = "caught";
      return true;
    },

    // B1: the observation and the cause are both useful evidence.
    bookingAction(action, value) {
      const s = game.state;
      if (current.key !== "b1") return false;
      if (current.kind === "start" && game.view === "caught" && action === "inspect") return move("discovery");
      if (current.kind === "discovery") {
        if (action === "compose" && s.log !== null) return move("request");
        const row = logRows(order.check)[value];
        if (action !== "log" || !row || s.log !== null || s.wrong.has(value)) return false;
        recordDecision(s, "kanıt", value, row[2]);
        if (!row[2]) {
          s.wrong.add(value);
          return suggest(s, value === 0 ? "İstek gitti. Kayıt kaldı mı?" : "İlk anda görünmesi yeterli mi?");
        }
        s.log = value;
        s.feedback = "";
        return true;
      }
      if (current.kind === "request") {
        if (action === "toggle" && hasOwn(conditions, value)) {
          if (s.request.has(value)) s.request.delete(value);
          else s.request.add(value);
          s.feedback = "";
          return true;
        }
        if (action !== "fix" || !s.request.size) return false;
        const missing = neededConditions.find(key => !s.request.has(key));
        const decoy = s.request.has("screen");
        recordDecision(s, "istek", [...s.request], !missing && !decoy);
        if (decoy) return suggest(s, "Onay mesajı zaten çıktı ama kayıt kayboldu.");
        if (missing) return suggest(s, missing === "refresh" ? "Yenileyince ne olmalı?" : "Salonun telefonunda ne görünmeli?");
        resetEvidence(s);
        s.preview = null;
        s.records = [];
        s.lastCheck = null;
        return move("verify");
      }
      if (current.kind !== "verify") return false;
      if (action === "repeat" && !s.preview) {
        saveBooking(s, order.name);
        s.feedback = "";
        recordDecision(s, "yeniden kayıt", BUSY, true);
        return true;
      }
      if (!s.preview) return false;
      if (action === "test" && hasOwn(checks, value)) {
        const result = s.records.find(r => r.name === order.name && r.time === BUSY);
        if (value === "refresh") s.preview = result || null;
        s.lastCheck = value;
        s.feedback = "";
        if (result) s.evidence.add(value);
        recordDecision(s, "kontrol", value, Boolean(result));
        return true;
      }
      if (action !== "approve") return false;
      return approve(s.evidence.has("refresh") && s.evidence.has("device"),
        s.evidence.has("refresh") ? "Salonun telefonunda da görünüyor mu?" : "Sayfayı yenileyince kayıt duruyor mu?");
    },

    // B2: a visit to tomorrow before the cancellation cannot verify its effect.
    cancelAction(action, value) {
      if (current.id !== "b2-start") return false;
      const s = game.state;
      if (action === "day" && ["today", "tomorrow"].includes(value)) {
        if (s.day === value) return false;
        s.day = value;
        s.feedback = "";
        if (s.cancelled) s.evidence.add(value);
        recordDecision(s, "takvim", value, null);
        return true;
      }
      if (action === "cancel" && s.day === "today" && !s.cancelled) {
        delete s.appointments.today;
        s.cancelled = true;
        s.feedback = "";
        s.evidence.add("today");
        recordDecision(s, "iptal", "today", true);
        return true;
      }
      if (action === "report") {
        s.unnecessary++;
        recordDecision(s, "bildirim", "hata", false);
        return suggest(s, s.cancelled && s.evidence.has("tomorrow")
          ? "Hangi kayıt Duru’nun isteğine uymuyor?" : "İptalden sonra iki güne de bak.");
      }
      if (action !== "approve") return false;
      const correct = s.cancelled && !s.appointments.today && s.appointments.tomorrow === DURU.tomorrow;
      return approve(correct && s.evidence.has("tomorrow"),
        s.cancelled ? "İptalden sonra yarına baktın mı?" : "Bugünkü randevu hâlâ takvimde.");
    },

    // B3: version 0 accepts everything, 1 refuses everything, 2 checks capacity.
    // The whole calendar is always on screen, so no check hides behind a tab.
    slotAction(action, value) {
      const practice = finish.view === "practice";
      if (current.id !== "b3-start" && !practice) return false;
      const s = game.state;
      const board = s.schedule;
      const { first, second, busy, free } = board.cast;
      const trials = board.attempts;
      const tried = time => hasOwn(trials, time);
      if (board.report) {
        if (action === "back") {
          board.report = false;
          // A finding recorded without a choice stays; a row picked on the choice screen is only a selection.
          if (board.marked !== board.pending) board.marked = null;
          s.feedback = "";
          return true;
        }
        if (action === "mark" && tried(value) && !board.marked) {
          const error = value === busy ? trials[value] : !trials[value];
          recordDecision(s, "kanıt", value, error);
          if (!error) {
            s.unnecessary++;
            return suggest(s, value === busy ? `${busy} zaten ${first}’e ayrılmıştı.` : `${free} boştu, ${second} bu saati alabilirdi.`);
          }
          board.marked = value;
          s.feedback = "";
          return true;
        }
        if (action !== "fix" || !board.marked || s.version >= 2) return false;
        recordDecision(s, "düzeltme", board.marked, true);
        resetEvidence(s);
        s.schedule = newSchedule(board.cast);
        return true;
      }
      if (action === "try" && hasOwn(board.slots, value) && !tried(value)) {
        const accepted = s.version === 0 || (s.version === 2 && board.slots[value].length === 0);
        // The two requests are alternatives from the same start: a new booking moves the customer, never doubles them.
        if (accepted) {
          for (const time of Object.keys(board.slots)) board.slots[time] = board.slots[time].filter(name => name !== second);
          board.slots[value].push(second);
        }
        trials[value] = accepted;
        board.last = value;
        s.evidence.add(value);
        s.feedback = "";
        board.notice = null;
        recordDecision(s, "deneme", value + (accepted ? " kabul" : " ret"), null);
        // An early finding waits for the other slot, then opens the marked request without a second report.
        if (board.waiting && Object.keys(trials).length === 2) {
          board.waiting = false;
          board.report = true;
          board.marked = board.pending;
        }
        return true;
      }
      if (action !== "approve" && action !== "report") return false;
      const look = inspectBoard(board);
      const wrong = look.errors.length > 0;
      if (practice) {
        // One observed error is enough to report; approving needs both answers.
        if (wrong && action === "approve" && !look.both) {
          recordDecision(s, "karar", action, false);
          return suggest(s, `${free} boştu ama randevu verilmedi.`);
        }
        if (!wrong && !look.both) {
          recordDecision(s, "eksik kontrol", action, false);
          return suggest(s, "Karar vermeden önce iki saati de dene.");
        }
        recordDecision(s, "karar", action, action === "report" ? wrong : look.ready);
        s.completed = true;
        s.feedback = "";
        finish.view = "verdict";
        return true;
      }
      board.notice = null;
      const missing = !tried(busy)
        ? (s.version === 0 ? `${second}’ın istediği ${busy}’u da dene.` : `${busy}’u da dene.`)
        : (s.version === 1 ? "Boş saatte ne oluyor?" : `${free}’i de dene.`);
      const early = `${free} boştu ama reddedildi. Şimdi ${busy}’u da dene.`;
      if (action === "report") {
        if (!look.tried.length) {
          recordDecision(s, "bildirim", "eksik kanıt", false);
          return suggest(s, "Önce bir saat iste.");
        }
        // The finding is already recorded: another tap only repeats the next step.
        if (board.pending) {
          if (board.waiting) return suggest(s, early, "guide");
          board.report = true;
          board.marked = board.pending;
          s.feedback = "";
          return true;
        }
        if (wrong && !look.both) {
          recordDecision(s, "kanıt", look.errors[0], true);
          board.pending = look.errors[0];
          // A refused free slot is a real finding; the busy slot still shows how far the fault reaches.
          if (s.version === 1) {
            board.waiting = true;
            return suggest(s, early, "guide");
          }
          board.report = true;
          board.marked = board.pending;
          s.feedback = "";
          return true;
        }
        if (wrong) {
          recordDecision(s, "bildirim", "kanıt seç", null);
          board.report = true;
          s.feedback = "";
          return true;
        }
        if (!look.both) {
          recordDecision(s, "bildirim", "eksik kanıt", false);
          return suggest(s, missing);
        }
        if (!look.records) {
          recordDecision(s, "bildirim", "kayıt uyuşmuyor", null);
          return suggest(s, "Saatler doğru ama kayıtlar uyuşmuyor.");
        }
        s.unnecessary++;
        recordDecision(s, "bildirim", "hata yok", false);
        return suggest(s, "İki müşterinin saatlerini karşılaştır.");
      }
      if (!look.tried.length) return approve(false, "Önce bir saat iste.");
      if (tried(busy) && trials[busy]) return hurt(board, first, `${busy}’da geldim ama koltukta ${second} var.`);
      if (tried(free) && !trials[free]) {
        if (!look.both) return approve(false, `${free} boştu ama ${second} randevu alamadı.`);
        return hurt(board, second, `${free} boştu ama randevu alamadım.`);
      }
      if (!look.both) return approve(false, missing);
      return approve(look.records, "Saatler doğru ama kayıtlar uyuşmuyor.");
    },

    // The optional replay uses a separate calendar and never overwrites the pilot run.
    gateAction(action, value) {
      if (current.kind !== "gate") return false;
      if (finish.view === "result" && action === "continue" && hasOwn(replayChoices, value)) {
        finish.choice = value;
        if (value === "tekrar") {
          finish.practice.version = Math.random() < 0.5 ? 1 : 2;
          finish.practice.schedule = newSchedule(practiceCast);
          finish.view = "practice";
        } else finish.view = "question";
        return true;
      }
      if (finish.view === "practice") {
        if (action !== "skip") return game.slotAction(action, value);
        finish.skipped = true;
        finish.view = "question";
        return true;
      }
      if (finish.view === "verdict" && action === "finish") {
        finish.view = "question";
        return true;
      }
      if (finish.view !== "question" || action !== "interest" || !gateCounter.increment(value)) return false;
      finish.interest = value;
      finish.view = "end";
      return true;
    },
  };
  return game;
}

function progressRatio(game) {
  const { chapter, kind, key } = game.current;
  if (kind === "gate") return 1;
  const leadIn = 0.12;
  const at = portion => leadIn + (1 - leadIn) * (chapter - 1 + portion) / chapterKeys.length;
  if (key === "b1" && kind === "start") {
    const stage = setupViews.indexOf(game.view);
    if (stage >= 0) return leadIn * stage / setupViews.length;
  }
  // A released chapter keeps the value of its finished screen until the next chapter starts.
  if (kind === "complete" || kind === "live") return key === "b3" ? 0.99 : at(1);
  // Each meaningful step moves the bar, so it never sits still across several screens.
  const b1Step = () => {
    const start = { ready: 0, trying: 0.08, added: 0.16, launched: 0.2, caught: 0.26 }[game.view];
    if (kind === "start") return start || 0;
    if (kind === "discovery") return game.state.log === null ? 0.36 : 0.46;
    if (kind === "request") return 0.56;
    return 0.66 + 0.1 * (game.state.preview ? 1 : 0) + 0.08 * game.state.evidence.size;
  };
  const b2Step = () => game.state.cancelled ? (game.state.evidence.has("tomorrow") ? 0.75 : 0.5) : game.state.day === "tomorrow" ? 0.2 : 0;
  const b3Step = () => {
    const board = game.state.schedule;
    return (game.state.version + Object.keys(board.attempts).length * 0.3 + (board.report ? 0.25 : 0)) / 3;
  };
  if (key === "b3") return Math.min(0.98, at(b3Step()));
  return at(key === "b2" ? b2Step() : b1Step());
}

// What the top row says: one environment badge, the chapter fraction and a short note.
// The badge names the app the player is looking at, never the device.
function chromeInfo(game) {
  const { kind, key, id, chapter } = game.current;
  const view = game.view;
  const draft = { env: "taslak", badge: "TASLAK", note: "Henüz yayında değil" };
  const live = { env: "canli", badge: "CANLI", note: "Müşterilere açık" };
  const update = { env: "guncelleme", badge: "GÜNCELLEME", note: "Deneme kopyası" };
  const replayCopy = { env: "tekrar", badge: "TEKRAR", note: "Deneme kopyası" };
  const fraction = chapter + "/" + chapterKeys.length;
  if (id === "start" && (view === "order" || view === "color")) {
    return { env: "", badge: "", label: "Kurulum", fraction: (view === "order" ? 1 : 2) + "/2", note: "" };
  }
  if (kind === "gate") {
    if (view === "question") return { env: "", badge: "", label: "Görüşün", fraction: "", note: "" };
    if (view === "practice" || view === "verdict") return { ...replayCopy, label: "", fraction: "" };
    return { ...live, label: "", fraction };
  }
  if (kind === "live" || (id === "start" && view === "launched")) return { ...live, label: "", fraction };
  return { ...(key === "b1" ? draft : update), label: "", fraction };
}

// Three short lines about what the player did, never a label about who they are.
function resultNotes(summary) {
  const first = {
    "hiç denemedi": "Geri sarıp kaybı buldun.",
    "denedi ama doğrulamadı": "Geri sarıp eklediğin kaydı kontrol ettin.",
    "doğruladı": "Kaybı yayından önce buldun.",
  }[summary.ilkYayinKarari] || "Kaybı yayından önce buldun.";
  const cancellation = summary.bolumler[chapterKeys.indexOf("b2")];
  const conflict = summary.bolumler[chapterKeys.indexOf("b3")];
  const discovery = conflict.kararlar.find(d => d.surum === 1 && d.adim === "kanıt" && d.basarili);
  return [
    first,
    cancellation.gereksizHataBildirimi ? "Tekrar bakıp yarınki randevuyu onayladın." : "Yarınki randevunun korunduğunu gördün.",
    discovery && discovery.ipuclu ? "İpucuyla boş saatin kapandığını buldun." : "Boş saatin de kapandığını buldun.",
  ];
}

// The verdict title follows the player's decision; the sentence follows what really happened.
function practiceVerdict(summary) {
  const decisions = summary.devamKararlari;
  const last = decisions[decisions.length - 1];
  const { first, second, busy, free } = practiceCast;
  return {
    title: last && last.basarili ? "Doğru karar verdin" : "Bir ayrıntı gözden kaçtı",
    text: summary.devamSurumu === 1 ? `${free} boştu ama ${second} randevu alamadı.`
      : `${first}’in ${busy} randevusu duruyor. ${second} ${free}’i aldı.`,
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    createGame, inspectBoard, requestMessage, logRows, screens, chapterContent, liveStory, saveTestSummary, progressRatio, chromeInfo, resultNotes,
    practiceVerdict, shareMessage, orderThemes, salonNames, salonColors, setupViews, practiceCast, mainCast, DURU,
    APP_VERSION, ORDER_DELAY_MS,
  };
}

function mountApp(doc) {
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const app = byId("app");
  const intro = byId("intro");
  const content = byId("content");
  // Derive each accessible screen and its heading from the same chapter list.
  for (const { id, title, chapter } of Object.values(screens)) {
    const section = element("section", "screen");
    section.id = id;
    section.hidden = true;
    section.dataset.chapter = String(chapter);
    const heading = element("h1", "", title);
    heading.id = id + "-title";
    heading.tabIndex = -1;
    section.setAttribute("aria-labelledby", heading.id);
    const body = element("div", "screen-body");
    body.dataset.body = "";
    section.append(heading, body);
    content.append(section);
  }
  const start = byId("start");
  const hint = byId("hint");
  const skipPractice = control("Geç", "skip", undefined, "secondary");
  skipPractice.hidden = true;
  hint.parentElement.append(skipPractice);
  const envNote = element("span", "env-note");
  envNote.id = "env-note";
  byId("chapter-label").append(envNote);
  const actionBar = byId("action-bar");
  const gameChrome = [doc.querySelector(".chrome"), actionBar];
  const gameRoots = [...gameChrome, ...content.querySelectorAll(".screen")];
  const actionSlot = byId("action-slot");
  const live = byId("hint-text");
  const svgNamespace = doc.querySelector(".svg-library").namespaceURI;
  // A second tap of a double tap lands on whatever the new page put under the finger, so a fresh page ignores taps briefly.
  const SETTLE_MS = 300;
  let storage = null;
  try {
    storage = win.localStorage;
  } catch {
    storage = null;
  }
  const gateCounter = createGateCounter();
  win.applabKapiSayac = gateCounter.snapshot;

  function beginSession() {
    const run = createGame({ onReady: () => draw(), storage, gateCounter });
    run.checkpoint("start");
    return run;
  }
  let game = null;
  let screen = start;
  hint.addEventListener("click", event => {
    if (!accepts(event)) return;
    if (game.showHint()) draw();
  });

  actionBar.addEventListener("keydown", event => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });

  let settleTimer = null;
  function settle() {
    app.dataset.settling = "";
    if (settleTimer) win.clearTimeout(settleTimer);
    settleTimer = win.setTimeout(() => {
      delete app.dataset.settling;
      settleTimer = null;
    }, SETTLE_MS);
  }

  function accepts(event) {
    return !(event && event.detail > 1) && !hasOwn(app.dataset, "settling");
  }

  // A second quick tap would select the word under it on the new page. Text fields keep their own selection.
  app.addEventListener("mousedown", event => {
    const field = event.target && event.target.closest && event.target.closest("input, textarea");
    if (event.detail > 1 && !field) event.preventDefault();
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

  function svgNode(tag, attributes) {
    const node = doc.createElementNS(svgNamespace, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    return node;
  }

  // The AI's robot. Faces: plain, claim (sure of itself), work (busy building), sorry (owning up).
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
    sorry: () => [
      svgNode("path", { class: "robot-line", d: "M16.5 23.5l4.5-1.6M31.5 23.5L27 21.9" }),
      svgNode("circle", { class: "robot-dot", cx: 19, cy: 26.5, r: 1.9 }),
      svgNode("circle", { class: "robot-dot", cx: 29, cy: 26.5, r: 1.9 }),
      svgNode("path", { class: "robot-line", d: "M19.5 31.5q1.5-1.6 3 0t3 0t3 0" }),
    ],
  };

  function robot(mood = "plain") {
    const face = hasOwn(robotFaces, mood) ? mood : "plain";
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
    const group = svgNode("g", { class: `robot-face face-${face}` });
    group.append(...robotFaces[face]());
    svg.append(group);
    if (face === "sorry") svg.append(svgNode("path", { class: "robot-sweat", d: "M43 7c-1.7 2.4-2.5 3.8-2.5 4.8a2.5 2.5 0 0 0 5 0c0-1-.8-2.4-2.5-4.8z" }));
    return svg;
  }

  // What the AI says, as one chat bubble from the robot. It is the screen's single sentence.
  function ai(message, { mood = "plain" } = {}) {
    const line = element("div", "ai");
    line.dataset.mood = mood;
    const avatar = element("span", "ai-avatar");
    avatar.append(robot(mood));
    const text = element("p", "ai-bubble");
    text.append(element("span", "visually-hidden", "Yapay zeka: "), element("span", "ai-quote", message));
    line.append(avatar, text);
    return line;
  }

  function lead(text) {
    const line = element("p", "lead", text);
    line.dataset.lead = "";
    return line;
  }

  // Every choice has the same surface, size and type; only its icon and words differ.
  function choice(label, mark, action, value) {
    const button = control(label, action, value, "choice");
    if (mark) button.prepend(icon(mark));
    return button;
  }

  // The app under test sits in a phone, so it never reads as part of the game.
  function phoneShell(className = "", { time = "09:41" } = {}) {
    const phone = element("figure", `phone ${className}`.trim());
    phone.dataset.app = game.order.theme;
    const body = element("div", "phone-body");
    const status = element("div", "phone-status");
    status.setAttribute("aria-hidden", "true");
    status.append(element("span", "", time), element("span", "phone-battery"));
    body.append(status);
    phone.append(body);
    return { phone, body };
  }

  // device: a short source label above the phone. notice: a message shown at the bottom of the phone.
  function appFrame({ device = "", notice = null, released = false } = {}) {
    const wrap = element("div", "app-under-test");
    if (device) wrap.append(element("p", "phone-device", device));
    const { phone, body } = phoneShell();
    phone.prepend(element("figcaption", "visually-hidden", released ? game.appName + " yayında" : "Test edilen uygulama: " + game.appName));
    const bar = element("div", "app-bar");
    bar.append(icon("icon-cut"), element("span", "app-name", released ? game.appName + " yayında" : game.appName));
    if (released) bar.append(icon("icon-star", "icon live-star"));
    bar.setAttribute("aria-hidden", "true");
    const screenArea = element("div", "app-screen");
    body.append(bar, screenArea);
    if (notice) body.append(notice);
    wrap.append(phone);
    return { wrap, screenArea };
  }

  // A message on the phone. The lock screen keeps the system look; inside the app it is a sender row and the text.
  // hypothetical: what a customer would have written had the app been live.
  function notification(sender, text, { hypothetical = false, system = false, when = "" } = {}) {
    const card = element("div", system ? "notice notice-system" : hypothetical ? "notice notice-hypothetical" : "notice");
    card.id = "customer-message";
    if (hypothetical) card.append(element("p", "notice-kind", "Yayında olsaydı"));
    const head = element("p", "notice-head");
    const badge = element("span", "notice-avatar", sender.charAt(0));
    badge.setAttribute("aria-hidden", "true");
    const from = element("strong", "notice-from");
    from.textContent = sender;
    head.append(badge, from);
    if (when) head.append(element("span", "notice-when", when));
    card.append(head, element("p", "notice-text", text));
    return card;
  }

  // rows: [name, time, status, service]. Names may be typed by the player, so they stay text nodes.
  function bookingList(screenArea, rows, emptyText, label = game.theme.title) {
    if (label) screenArea.append(element("p", "app-title", label));
    const list = element("ul", "app-list");
    list.id = "appointment-list";
    for (const [name, time, status, service] of rows) {
      const row = element("li", "app-row");
      if (game.current.key === "b2" && name === DURU.name) row.append(icon("client-face", "portrait duru"));
      const customer = element("strong", "app-row-name");
      customer.textContent = name;
      row.append(customer, element("span", "app-row-time", time));
      if (status) row.append(element("span", "app-row-status", status));
      if (service) row.append(element("span", "app-row-service", service));
      list.append(row);
    }
    screenArea.append(list);
    if (!rows.length) {
      const empty = element("p", "app-empty", emptyText);
      empty.prepend(icon("icon-clock"));
      screenArea.append(empty);
    }
  }

  // Only actions accepted by the current simulation can redraw the screen.
  function act(action, value) {
    const { kind, key } = game.current;
    let changed;
    if (kind === "gate") changed = game.gateAction(action, value);
    else if (kind === "live") changed = action === "advance" && game.advance();
    else if (kind === "complete") changed = action === "next" ? game.next() : action === "replay" && game.replay();
    else if (action === "salon") changed = game.chooseSalon(value);
    else if (action === "color") changed = game.chooseColor(value);
    else if (action === "launch") changed = game.launch();
    else if (action === "try-first" || action === "rewind") changed = game.tryFirst();
    else if (action === "check") changed = game.checkBooking(value);
    else if (key === "b1") changed = game.bookingAction(action, value);
    else if (key === "b2") changed = game.cancelAction(action, value);
    else if (key === "b3") changed = game.slotAction(action, value);
    if (changed) draw();
  }

  function control(label, action, value, className = "app-control") {
    const button = element("button", className);
    button.type = "button";
    button.append(element("span", "control-label", label));
    button.dataset.action = action;
    if (action === "report" || action === "approve") button.prepend(icon(action === "report" ? "icon-flag" : "icon-check"));
    if (value !== undefined) button.dataset.value = String(value);
    button.addEventListener("click", event => {
      if (button.isConnected && !button.disabled && accepts(event)) act(action, value);
    });
    return button;
  }

  function choiceGroup(id, buttons) {
    const group = element("div", "choice-group");
    group.id = id;
    group.append(...buttons);
    return group;
  }

  function renderOrder(body) {
    const { view, name } = game.order;
    const theme = game.theme;

    if (view === "order") {
      body.append(ai("Bu ad randevu ekranında görünecek."));
      const names = salonNames.map(salon => choice(salon, "icon-cut", "salon", salon));
      names.forEach(button => button.append(icon("icon-arrow", "icon row-arrow")));
      const list = choiceGroup("salon-names", names);
      list.classList.add("pick-list");
      body.append(list);
      return;
    }

    if (view === "color") {
      body.append(ai(game.order.salon + " için önce randevu ekranını hazırlayacağım."));
      const buttons = salonColors.map(item => {
        const button = choice(item.label, "", "color", item.id);
        button.classList.add("color-choice");
        button.dataset.swatch = item.id;
        const swatch = element("span", "color-swatch");
        swatch.setAttribute("aria-hidden", "true");
        button.prepend(swatch);
        button.append(icon("icon-arrow", "icon row-arrow"));
        return button;
      });
      const list = choiceGroup("salon-colors", buttons);
      list.classList.add("pick-list");
      body.append(list);
      return;
    }

    if (view === "making") {
      const making = element("div", "making");
      making.setAttribute("aria-hidden", "true");
      // The strip is the salon app itself, so it takes the app's colour scope.
      making.dataset.app = game.order.theme;
      making.append(robot("work"));
      const strip = element("div", "making-strip");
      strip.append(icon("icon-cut"), element("span", "", game.appName));
      making.append(strip);
      body.append(making);
      return;
    }

    if (view === "ready") {
      body.append(ai("Randevu almayı denedim, sorunsuz çalışıyor.", { mood: "claim" }));
      const { wrap, screenArea } = appFrame();
      bookingList(screenArea, [], "Henüz randevu yok.");
      body.append(wrap);
      const launch = choice("Yayına al", "icon-send", "launch");
      launch.dataset.decision = "launch";
      const test = choice("Önce kendim deneyeyim", "icon-look", "try-first");
      test.dataset.decision = "try";
      body.append(choiceGroup("launch-decision", [launch, test]));
      return;
    }

    if (view === "launched") {
      const lockTime = "08:12";
      const { phone, body: screenArea } = phoneShell("phone-lock", { time: lockTime });
      phone.id = "launch-damage";
      phone.prepend(element("figcaption", "visually-hidden", "Ertesi sabah gelen mesajlar"));
      const clock = element("p", "lock-time", lockTime);
      clock.setAttribute("aria-hidden", "true");
      screenArea.append(clock);
      for (const [sender, text] of theme.morning) {
        const card = notification(sender, text, { system: true });
        card.removeAttribute("id");
        screenArea.append(card);
      }
      body.append(lead("Salonu açtın ama iki randevu listede yok."), phone);
      return;
    }

    if (view === "trying") {
      body.append(lead("Randevu almak için bir isim seç."));
      const { wrap, screenArea } = appFrame({ device: "Müşteri ekranı" });
      const slot = element("p", "booking-slot", "Bugün · " + BUSY);
      slot.prepend(icon("icon-clock"));
      const chips = element("div", "name-chips");
      for (const sample of sampleNames) {
        const chip = element("button", "app-control chip", "+ " + sample);
        chip.type = "button";
        chip.dataset.action = "chip";
        chip.dataset.value = sample;
        chip.setAttribute("aria-label", sample + " için randevu ekle");
        chip.addEventListener("click", event => {
          if (chip.isConnected && accepts(event) && game.addBooking(sample)) draw();
        });
        chips.append(chip);
      }
      const form = element("form", "booking-form");
      form.id = "booking-form";
      form.noValidate = true;
      const label = element("label", "", "Ya da uydurma bir ad yaz");
      label.htmlFor = "customer-name";
      const input = element("input");
      input.id = "customer-name";
      input.name = "customer-name";
      input.type = "text";
      input.maxLength = 24;
      input.placeholder = "Örn. Ayşe";
      input.autocomplete = "off";
      input.setAttribute("autocapitalize", "words");
      input.setAttribute("enterkeyhint", "done");
      const error = element("p", "form-error", "Bir ad yaz.");
      error.id = "customer-name-error";
      error.hidden = true;
      input.addEventListener("input", () => {
        error.hidden = true;
        input.removeAttribute("aria-invalid");
        input.removeAttribute("aria-describedby");
      });
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!form.isConnected || hasOwn(app.dataset, "settling")) return;
        if (game.addBooking(input.value)) return draw();
        error.hidden = false;
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", error.id);
        input.focus({ preventScroll: true });
      });
      form.append(label, input, error);
      screenArea.append(slot, chips, form);
      body.append(wrap);
      return;
    }

    if (view === "added") {
      body.append(lead("Şimdi ne yapmak istersin?"));
      const { wrap, screenArea } = appFrame({ device: "Müşteri ekranı" });
      bookingList(screenArea, [[name, BUSY, "Onaylandı"]], "");
      body.append(wrap);
      const buttons = [
        choice(checks.refresh, "icon-refresh", "check", "refresh"),
        choice(theme.ownerPhone, "icon-device", "check", "device"),
      ];
      buttons[0].dataset.check = "refresh";
      buttons[1].dataset.check = "device";
      // After a rewind the blind release is closed for this run.
      if (!game.launchedBlind) {
        const launch = choice("Yeterli, yayına al", "icon-send", "launch");
        launch.dataset.decision = "launch";
        buttons.push(launch);
      }
      body.append(choiceGroup("test-actions", buttons));
      return;
    }

    // caught: the trial booking never reached a real customer, so the complaint is what would have come.
    const device = game.order.check === "device" ? theme.owner : "Sayfa yenilendi";
    const notice = notification(name, theme.missing, { hypothetical: true });
    const { wrap, screenArea } = appFrame({ device, notice });
    bookingList(screenArea, game.state.records.map(r => [r.name, r.time]), "Randevu yok.");
    body.append(wrap);
  }

  function renderDiscovery(body) {
    const s = game.state;
    const found = s.log !== null;
    body.append(found ? ai("Kaydı yalnızca açık sayfada tutmuşum.", { mood: "sorry" })
      : lead("Kaybı veya nedenini gösteren satıra dokun."));
    const panel = element("section", "console");
    panel.setAttribute("aria-label", "Perde arkası");
    panel.append(element("p", "console-head", "Perde arkası"));
    const rows = element("ol", "console-rows");
    logRows(game.order.check).forEach(([source, detail], index) => {
      const row = element("li");
      const button = element("button", "log-row");
      button.type = "button";
      button.dataset.action = "log";
      button.dataset.value = String(index);
      const status = s.wrong.has(index) ? "wrong" : s.log === index ? "correct" : "idle";
      button.dataset.state = status;
      button.dataset.logRow = String(index);
      button.disabled = found || status === "wrong";
      const step = element("span", "log-step", String(index + 1));
      step.setAttribute("aria-hidden", "true");
      const copy = element("span", "log-copy");
      if (source) copy.append(element("span", "log-event", source));
      copy.append(element("span", "log-detail", detail));
      button.append(step, copy);
      button.append(icon(status === "correct" ? "icon-check" : status === "wrong" ? "icon-cross" : "icon-arrow", "icon log-mark"));
      button.addEventListener("click", event => {
        if (button.isConnected && !button.disabled && accepts(event)) act("log", index);
      });
      row.append(button);
      rows.append(row);
    });
    panel.append(rows);
    body.append(panel);
  }

  // The player's own message to the AI. A hidden copy of the longest message keeps the box from growing under the finger.
  function messagePreview(text, longest) {
    const box = element("section", "message");
    box.setAttribute("aria-label", "Mesajın");
    box.append(element("p", "message-label", "Mesajın"));
    const body = element("div", "message-body");
    const sizer = element("p", "message-text message-sizer", longest);
    sizer.setAttribute("aria-hidden", "true");
    const shown = element("p", "message-text");
    shown.id = "request-message";
    shown.textContent = text;
    body.append(sizer, shown);
    box.append(body);
    return box;
  }

  function renderRequest(body) {
    const { check } = game.order;
    body.append(lead("İstediklerini seç, mesajına eklensin."));
    body.append(messagePreview(requestMessage(check, game.state.request),
      requestMessage(check, new Set(Object.keys(conditions)))));
    const buttons = Object.entries(conditions).map(([key, label]) => {
      const selected = game.state.request.has(key);
      const button = choice(label, selected ? "icon-box-checked" : "icon-box", "toggle", key);
      button.classList.add("check-choice");
      button.setAttribute("aria-pressed", String(selected));
      return button;
    });
    body.append(choiceGroup("request-options", buttons));
  }

  function renderVerify(body) {
    const s = game.state;
    if (!s.preview) {
      body.append(ai("Düzelttim, tekrar deneyebilirsin.", { mood: "claim" }));
      const { wrap, screenArea } = appFrame({ device: "Müşteri ekranı" });
      const slot = element("p", "booking-slot");
      slot.append(icon("icon-clock"));
      const text = element("span");
      text.textContent = game.order.name + " · " + BUSY;
      slot.append(text);
      screenArea.append(slot, control("Randevuyu yeniden ekle", "repeat", undefined, "app-control solid"));
      body.append(wrap);
      return;
    }
    const source = { refresh: "Sayfa yenilendi", device: "Salonun telefonu" };
    body.append(lead("Aynı kaydı iki yerde de kontrol et."));
    const { wrap, screenArea } = appFrame({ device: source[s.lastCheck] || "Randevu eklendi" });
    if (s.lastCheck) wrap.dataset.check = s.lastCheck;
    const records = s.lastCheck ? s.records : [s.preview];
    bookingList(screenArea, records.map(r => [r.name, r.time]), "Listede kayıt yok.");
    const tools = element("div", "check-pair");
    for (const [key, label] of Object.entries(checks)) {
      const button = control(label, "test", key);
      button.prepend(icon("icon-" + key));
      if (s.evidence.has(key)) {
        button.dataset.checked = "true";
        button.append(icon("icon-check", "icon check-mark"));
        button.setAttribute("aria-label", label + ", kontrol edildi");
      }
      tools.append(button);
    }
    screenArea.append(tools);
    body.append(wrap);
  }

  function renderCancel(body) {
    const { appointments, day, cancelled } = game.state;
    body.append(lead(cancelled ? "Takvim Duru’nun istediği gibi mi?"
      : "Duru yalnızca bugünkü randevusunu iptal etmek istiyor."));
    const { wrap, screenArea } = appFrame();
    const tabs = element("div", "app-tabs");
    for (const [value, text] of Object.entries({ today: "Bugün", tomorrow: "Yarın" })) {
      const tab = control(text, "day", value);
      tab.setAttribute("aria-pressed", String(value === day));
      tabs.append(tab);
    }
    screenArea.append(tabs);
    const time = appointments[day];
    if (time) {
      bookingList(screenArea, [[DURU.name, time, "", DURU.services[day]]], "", "");
      if (!cancelled && day === "today") screenArea.append(control("Bugünkü randevuyu iptal et", "cancel", undefined, "app-control solid"));
    } else {
      const empty = element("p", "app-empty", "Bugün randevu yok.");
      empty.prepend(icon("icon-clock"));
      screenArea.append(empty);
    }
    body.append(wrap);
  }

  // A live view of the single chair. Two names in one slot stay plain text until the player has shown
  // the problem (right finding, a wrong approve or the second hint), so the screen never gives the answer away.
  function calendarStrip(screenArea, cast, slots, { label = "Bugün · Tek koltuk", reveal = false } = {}) {
    // The recap names the day in its news line, so it passes no label and keeps the buttons on a small screen.
    if (label) screenArea.append(element("p", "app-title", label));
    const strip = element("ol", "chair-day");
    strip.setAttribute("aria-label", label || "Bugün · Tek koltuk");
    for (const time of [cast.busy, cast.free]) {
      const names = slots[time] || [];
      const row = element("li", "chair-slot");
      const clash = names.length > 1 && reveal;
      row.dataset.state = clash ? "clash" : names.length ? "taken" : "free";
      row.append(element("span", "chair-time", time), element("span", "chair-names", names.length ? names.join(" + ") : "Boş"));
      if (clash) {
        const flag = element("span", "chair-flag", "Aynı saatte iki kişi");
        flag.prepend(icon("icon-cross"));
        row.append(flag);
      }
      strip.append(row);
    }
    screenArea.append(strip);
  }

  function boardLabel(board) {
    const s = game.state;
    if (game.view === "practice") return "Bugün · Tek koltuk";
    if (s.version === 0 && Object.keys(board.attempts).length === 2 && board.last) return "Son deneme · " + board.last;
    return b3Stages[s.version];
  }

  function boardRevealed(board) {
    return Boolean(board.pending || board.marked || board.notice) || game.state.hintLevel >= 2;
  }

  function renderReport(body) {
    const s = game.state;
    const { attempts, marked, cast } = s.schedule;
    const head = element("div", "answer-head");
    head.setAttribute("aria-hidden", "true");
    head.append(element("span", "", cast.second + " istemeden önce"), element("span", "", "Uygulamanın yanıtı"));
    const rows = [cast.busy, cast.free].filter(time => hasOwn(attempts, time)).map(time => {
      const before = time === cast.busy ? cast.first : "Boş";
      const answer = attempts[time] ? "Onaylandı" : "Reddedildi";
      const button = control("", "mark", time, "answer-row");
      button.replaceChildren();
      const left = element("span", "answer-before", time + " · " + before);
      const right = element("span", "answer-reply", answer);
      button.append(left, right);
      if (marked === time) button.append(icon("icon-check", "icon answer-mark"));
      button.setAttribute("aria-label", `${time}, ${cast.second} istemeden önce ${before === "Boş" ? "boş" : before}, uygulamanın yanıtı ${answer}`);
      button.setAttribute("aria-pressed", String(marked === time));
      button.dataset.marked = String(marked === time);
      button.disabled = Boolean(marked);
      return button;
    });
    const group = choiceGroup("report-options", rows);
    group.classList.add("answer-table");
    group.prepend(head);
    if (!marked) {
      body.append(lead("Takvime uymayan yanıtı seç."), group);
      return;
    }
    body.append(group, messagePreview(s.version === 0
      ? `${cast.first}’in saatini ${cast.second}’a da verdin. Dolu saate ikinci randevuyu verme.`
      : `${cast.free} boştu ama reddedildi. Dolu saati koru, boş saati aç.`, ""));
  }

  function renderSlots(body) {
    const s = game.state;
    const board = s.schedule;
    if (board.report) return renderReport(body);
    const { first, second, busy, free } = board.cast;
    const practice = game.view === "practice";
    if (practice) body.append(lead(`${first}’in randevusu var. ${second} de randevu almak istiyor.`));
    else if (s.version === 1) body.append(ai("Düzelttim, tekrar deneyebilirsin.", { mood: "claim" }));
    else if (s.version === 2) body.append(ai("Boş saati de kapatmışım. Şimdi tekrar dene.", { mood: "sorry" }));
    else body.append(lead(`${second} da ${busy}’u istiyor. Uygulama izin verecek mi?`));
    const notice = board.notice ? notification(board.notice[0], board.notice[1], { hypothetical: true }) : null;
    const { wrap, screenArea } = appFrame({ notice });
    calendarStrip(screenArea, board.cast, board.slots, { label: boardLabel(board), reveal: boardRevealed(board) });
    screenArea.append(element("p", "app-title", second + " için saat seç"));
    const times = element("div", "slot-pair");
    for (const time of [busy, free]) {
      const tried = hasOwn(board.attempts, time);
      const button = control(time, "try", time, "app-control slot");
      button.disabled = tried;
      if (tried) button.dataset.response = board.attempts[time] ? "accepted" : "declined";
      button.prepend(icon("icon-clock"));
      button.append(element("span", "slot-result", tried ? (board.attempts[time] ? "Onaylandı" : "Reddedildi") : "İste"));
      times.append(button);
    }
    screenArea.append(times);
    body.append(wrap);
  }

  // Before a release: what the player saw with their own checks.
  function renderComplete(body) {
    const key = game.current.key;
    const name = game.order.name;
    // The title already says what was seen; the two rows show it, so no lead sentence repeats them.
    const proofs = {
      b1: [["Yeniledikten sonra", name + " · " + BUSY], ["Salonun telefonu", name + " · " + BUSY]],
      b2: [["Bugün", "İptal edildi"], ["Yarın", DURU.name + ", " + DURU.tomorrow]],
      b3: [[mainCast.busy, mainCast.first], [mainCast.free, mainCast.second]],
    }[key];
    const list = element("ul", "proof-list");
    for (const [where, what] of proofs) {
      const item = element("li");
      item.append(icon("icon-check"), element("span", "proof-where", where));
      const value = element("span", "proof-what");
      value.textContent = what;
      item.append(value);
      list.append(item);
    }
    body.append(list);
  }

  // A release: the salon app is open to customers, and the next customer need arrives on the same screen.
  function renderLive(body) {
    const story = game.live;
    const notice = element("div", "live-notice");
    if (story.note) notice.append(element("p", "live-note", story.note));
    notice.append(notification(story.from, story.text, { when: story.when }));
    const { wrap, screenArea } = appFrame({ notice, released: true });
    const list = element("ul", "live-list");
    list.id = "live-list";
    for (const [when, what, mark] of story.rows) {
      const row = element("li", "live-row");
      row.dataset.state = mark;
      row.append(icon(mark === "cross" ? "icon-cross" : "icon-check", "icon live-mark"));
      if (when) row.append(element("span", "live-when", when));
      row.append(element("span", when ? "live-what" : "live-what live-wide", what));
      list.append(row);
    }
    screenArea.append(list);
    body.append(wrap);
  }

  function renderResult(body) {
    const { wrap, screenArea } = appFrame({ released: true });
    screenArea.append(element("p", "app-news", `${mainCast.second} ${mainCast.free}’i seçti. ${mainCast.first}’in saati değişmedi.`));
    calendarStrip(screenArea, mainCast, { [mainCast.busy]: [mainCast.first], [mainCast.free]: [mainCast.second] }, { label: "" });
    body.append(wrap);
    const list = element("ul", "result-notes");
    for (const text of resultNotes(game.summary)) {
      const item = element("li");
      item.append(icon("icon-check"), element("p", "", text));
      list.append(item);
    }
    body.append(list, lead("Başka müşterilerle tekrar denemek ister misin?"));
    const buttons = Object.entries(replayChoices).map(([key, label]) => choice(label, "", "continue", key));
    const group = choiceGroup("replay-choice", buttons);
    group.classList.add("choice-row");
    body.append(group);
  }

  function renderShare(body) {
    const run = game;
    const text = shareMessage(game.order.salon);
    const nav = win.navigator;
    const share = element("div", "share");
    share.id = "share";
    const status = element("p", "share-status");
    status.id = "share-status";
    status.setAttribute("aria-live", "polite");
    let mode = win.isSecureContext && nav && typeof nav.share === "function" ? "share" : "copy";
    let pending = false;
    const button = element("button", "outline share-button");
    button.type = "button";
    button.id = "share-button";
    const label = element("span", "control-label");
    button.append(icon("icon-send"), label);
    const paint = () => {
      label.textContent = mode === "share" ? "Başarını paylaş" : "Metni kopyala";
      button.dataset.mode = mode;
    };
    paint();
    // A late answer from the share sheet or the clipboard must not touch a new session's screen.
    const alive = () => game === run && share.isConnected;
    const manual = () => {
      let field = share.querySelector("textarea");
      if (!field) {
        field = element("textarea", "share-text");
        field.id = "share-text";
        field.readOnly = true;
        field.rows = 2;
        field.setAttribute("aria-label", "Paylaşım metni");
        field.value = text;
        share.append(field);
      }
      status.textContent = "Metni seçip kopyalayabilirsin.";
      field.focus({ preventScroll: true });
      field.select();
      // On short screens the new field can open under the fold; bring it up without jumping the page.
      if (typeof field.scrollIntoView === "function") field.scrollIntoView({ block: "nearest" });
    };
    button.addEventListener("click", event => {
      if (!button.isConnected || pending || !accepts(event)) return;
      status.textContent = "";
      if (mode === "share") {
        pending = true;
        button.setAttribute("aria-disabled", "true");
        let request;
        try {
          request = Promise.resolve(nav.share({ text }));
        } catch (error) {
          request = Promise.reject(error);
        }
        request.then(() => {}, error => {
          if (!alive() || (error && error.name === "AbortError")) return;
          mode = "copy";
          paint();
        }).then(() => {
          pending = false;
          button.removeAttribute("aria-disabled");
        });
        return;
      }
      const clipboard = nav && nav.clipboard;
      if (!clipboard || typeof clipboard.writeText !== "function") return manual();
      pending = true;
      let write;
      try {
        write = Promise.resolve(clipboard.writeText(text));
      } catch (error) {
        write = Promise.reject(error);
      }
      write.then(() => {
        if (alive()) status.textContent = "Kopyalandı.";
      }, () => {
        if (alive()) manual();
      }).then(() => {
        pending = false;
      });
    });
    share.append(button, status);
    body.append(share);
  }

  function renderEnd(body) {
    const summary = game.summary;
    body.append(lead("Yapay zeka ‘düzelttim’ dediğinde aynı işlemi tekrar dene."));
    const card = element("section", "share-card");
    card.id = "share-card";
    card.dataset.app = game.order.theme;
    card.setAttribute("aria-label", "Üç alışkanlık");
    const strip = element("span", "share-strip");
    strip.setAttribute("aria-hidden", "true");
    const mascot = element("span", "share-robot");
    mascot.append(robot("claim"));
    const rules = element("ul", "share-rules");
    for (const rule of ["Sayfayı yenile, başka telefonda da bak.", "Değişmemesi gereken kaydı kontrol et.", "Dolu ve boş saati ayrı ayrı dene."]) {
      const item = element("li");
      item.append(icon("icon-check"), element("span", "", rule));
      rules.append(item);
    }
    card.append(strip, mascot, rules);
    body.append(card);
    renderShare(body);
    const details = element("details", "test-summary");
    details.append(element("summary", "", "Pilot kaydı"));
    const rows = element("dl");
    const add = (label, value) => rows.append(element("dt", "", label), element("dd", "", value));
    add("İlk karar", summary.ilkYayinKarari || "-");
    add("Süre", formatDuration(summary.anaOyunSaniye));
    add("Yanlış deneme", String(summary.toplamYanlis));
    add("İpucu", String(summary.ipucuSayisi));
    add("Tekrar", summary.devamTamamlandi ? "Tamamlandı" : summary.devamYaridaGecti ? "Yarıda bırakıldı" : "Geçildi");
    add("Yeni bölümler", summary.kapiCevabiMetni || "-");
    add("Kayıt", game.summarySaved ? "Bu cihaza kaydedildi" : "Kaydedilemedi");
    details.append(rows);
    body.append(details);
  }

  function renderGate(body) {
    const view = game.view;
    if (view === "result") return renderResult(body);
    if (view === "practice") return renderSlots(body);
    if (view === "verdict") return body.append(lead(practiceVerdict(game.summary).text));
    if (view === "question") {
      body.append(lead(game.summarySaved ? "Yanıtın yalnızca bu cihazda saklanır."
        : "Bu cihazda yanıtın kaydedilemiyor."));
      body.append(choiceGroup("interest", Object.entries(gateChoices).map(([key, label]) => {
        const button = choice(label, "", "interest", key);
        button.dataset.gateChoice = key;
        return button;
      })));
      return;
    }
    renderEnd(body);
  }

  const startTitles = {
    order: "Salonunun adı ne olsun?",
    color: "Uygulamanın rengini seç",
    ready: "Yayına hazır mı?",
    launched: "Ertesi sabah",
    trying: "Müşteri gibi randevu al",
    added: "Randevu onaylandı",
    caught: "Randevu hâlâ listede mi?",
  };

  function pageTitle() {
    const { id, kind, key } = game.current;
    const s = game.state;
    if (id === "start") return game.view === "making" ? game.appName + " hazırlanıyor" : startTitles[game.view];
    if (kind === "discovery" && s.log !== null) return "Sorunu buldun";
    if (kind === "verify" && s.preview) return "Randevu duruyor mu?";
    if (id === "b3-start") {
      if (s.schedule.report) return s.schedule.marked ? "Ne değişsin?" : "Hangi yanıt hatalı?";
      return b3Titles[s.version];
    }
    if (kind === "gate") {
      return {
        result: "İki müşteri de randevusunu aldı",
        practice: "Bu değişiklik hazır mı?",
        verdict: practiceVerdict(game.summary).title,
        question: "Yeni bölümler çıkarsa oynamak ister misin?",
        end: game.appName + " yayında!",
      }[game.view];
    }
    if (key && kind === "live") return liveStory[key].title;
    return game.current.title;
  }

  // One page per heading: a choice on the same page keeps focus and scroll, a new page starts at its heading.
  function pageKey() {
    const { id, kind } = game.current;
    const s = game.state;
    let page = id + "|" + game.view;
    if (id === "b3-start" || (kind === "gate" && game.view === "practice")) {
      page = id + "|" + game.view + "|" + s.version + "|" + Boolean(s.schedule.marked);
    }
    if (id === "b2-start") page = id;
    return page;
  }

  function renderChrome() {
    const info = chromeInfo(game);
    const slogan = byId("slogan");
    slogan.replaceChildren();
    if (info.badge) {
      const badge = element("span", "env-badge", info.badge);
      badge.dataset.env = info.env;
      badge.prepend(icon({ taslak: "icon-pencil", canli: "icon-dot", guncelleme: "icon-refresh", tekrar: "icon-refresh" }[info.env]));
      slogan.append(badge);
    } else slogan.append(element("span", "chrome-label", info.label));
    slogan.dataset.env = info.env;
    byId("progress-label").textContent = info.fraction;
    envNote.textContent = info.note;
    envNote.hidden = !info.note;
    const ratio = Math.round(game.progress() * 100);
    byId("progress").setAttribute("aria-valuenow", String(ratio));
    byId("progress-fill").style.width = ratio + "%";
    skipPractice.hidden = game.view !== "practice";
    hint.hidden = game.state.hintLevel >= game.hints.length;
    hint.textContent = game.state.hintLevel ? "Bir ipucu daha" : "İpucu";
  }

  function renderActions() {
    const { id, kind, key } = game.current;
    const s = game.state;
    actionSlot.replaceChildren();
    actionBar.dataset.owner = id;
    function main(label, action, blocked = false) {
      const button = control(label, action, undefined, "primary");
      button.disabled = blocked;
      button.dataset.state = blocked ? "pasif" : "aktif";
      button.dataset.primary = "";
      actionSlot.append(button);
      return button;
    }
    function pair(first, second) {
      const row = element("div", "decision-pair");
      row.append(first, second);
      actionSlot.append(row);
    }
    // Reporting and approving carry the same weight, so neither is the yellow forward action.
    const verdictPair = () => pair(control("Hata bildir", "report", undefined, "outline"), control("Onayla", "approve", undefined, "outline"));
    if (kind === "gate") {
      if (game.view === "end") {
        main("Ana ekrana dön", "home");
      }
      if (game.view === "verdict") main("Tekrarı bitir", "finish");
      if (game.view === "practice") verdictPair();
    } else if (kind === "live") main(game.live.action, "advance");
    else if (kind === "complete") {
      main(chapterContent[key].release, "next");
      if (key !== "b3") actionSlot.append(control("Yeniden dene", "replay", undefined, "secondary"));
    } else if (id === "start") {
      if (game.view === "launched") main("Geri sar, önce dene", "rewind");
      if (game.view === "trying") {
        const add = main("Kayıt ekle", "add");
        add.type = "submit";
        add.setAttribute("form", "booking-form");
      }
      if (game.view === "caught") main("Ne olduğunu incele", "inspect");
    } else if (kind === "discovery") main("İsteği hazırla", "compose", s.log === null);
    else if (kind === "request") main("Düzeltme iste", "fix", !s.request.size);
    else if (kind === "verify") {
      if (s.preview) main("Onayla", "approve");
    } else if (key === "b3" && s.schedule.report) {
      const back = control("Geri dön", "back", undefined, "secondary");
      if (s.schedule.marked) pair(back, main("Düzeltme iste", "fix"));
      else actionSlot.append(back);
    } else if (key === "b2" || key === "b3") verdictPair();
    actionBar.dataset.empty = String(!actionSlot.children.length);
    live.dataset.kind = s.feedbackKind || "feedback";
    live.textContent = s.feedback;
    live.hidden = !s.feedback;
  }

  // A new page slides in once; redraws on the same page do not.
  let shownPage = "";
  let enterTimer = null;
  function markEntering(entering) {
    screen.classList.remove("is-entering");
    if (!entering) return;
    void screen.offsetWidth;
    screen.classList.add("is-entering");
    if (enterTimer) win.clearTimeout(enterTimer);
    const entered = screen;
    enterTimer = win.setTimeout(() => entered.classList.remove("is-entering"), 400);
  }

  function focusKey(node) {
    if (!node || !node.dataset || !node.dataset.action) return null;
    return [node.dataset.action, node.dataset.value || ""];
  }

  function draw() {
    game.checkpoint();
    const previous = focusKey(doc.activeElement);
    const hintFocused = doc.activeElement === hint;
    const active = byId(game.current.id);
    if (screen !== active) {
      screen.classList.remove("active", "is-entering");
      screen.hidden = true;
      screen.querySelector("[data-body]").replaceChildren();
      screen = active;
    }
    // The first draw of a session also opens the start screen, which the cover kept hidden.
    screen.classList.add("active");
    screen.hidden = false;
    const page = pageKey();
    const newPage = page !== shownPage;
    shownPage = page;
    screen.dataset.view = game.view;
    // The chosen colour paints only the inner salon app (see [data-salon-color] in styles.css).
    app.dataset.salonColor = game.order.color || defaultSalonColor;
    screen.dataset.kind = game.current.kind;
    const heading = screen.querySelector("h1");
    heading.textContent = keepLastWords(pageTitle());
    // The heavy display face is kept for the two celebrations: the first release and the final screen.
    const festive = (game.current.kind === "live" && game.current.key === "b1") || (game.current.kind === "gate" && game.view === "end");
    if (festive) screen.dataset.display = "";
    else delete screen.dataset.display;
    markEntering(newPage);
    const body = screen.querySelector("[data-body]");
    body.replaceChildren();
    const renderers = {
      start: { b1: renderOrder, b2: renderCancel, b3: renderSlots }[game.current.key],
      discovery: renderDiscovery,
      request: renderRequest,
      verify: renderVerify,
      complete: renderComplete,
      live: renderLive,
      gate: renderGate,
    };
    renderers[game.current.kind](body);
    renderChrome();
    renderActions();
    if (newPage) {
      // A double tap on the previous page's button may have selected words that now sit on new text.
      const selection = win.getSelection && win.getSelection();
      if (selection && selection.rangeCount && !selection.isCollapsed) selection.removeAllRanges();
      content.scrollTop = 0;
      settle();
      heading.focus({ preventScroll: true });
      return;
    }
    if (hintFocused) {
      (hint.hidden ? live : hint).focus({ preventScroll: true });
      return;
    }
    const match = previous && [...doc.querySelectorAll("[data-action]")].find(node =>
      node.dataset.action === previous[0] && (node.dataset.value || "") === previous[1] && !node.disabled && !node.hidden);
    if (match) match.focus({ preventScroll: true });
    else if (previous) heading.focus({ preventScroll: true });
  }

  function openGame() {
    intro.hidden = true;
    intro.inert = true;
    app.dataset.mode = "game";
    doc.querySelector('[name="theme-color"]').content = "#FFFAEF";
    for (const root of gameChrome) root.hidden = false;
    for (const root of gameRoots) root.inert = false;
    shownPage = "";
    draw();
    app.hidden = false;
  }

  // Returning to the cover must not overwrite the completed session.
  function returnHome() {
    game = null;
    app.dataset.salonColor = defaultSalonColor;
    app.dataset.mode = "intro";
    doc.querySelector('[name="theme-color"]').content = "#FFDA4A";
    for (const root of gameRoots) {
      root.hidden = true;
      root.inert = true;
    }
    screen.classList.remove("active", "is-entering");
    screen.querySelector("[data-body]").replaceChildren();
    screen = start;
    intro.inert = false;
    intro.hidden = false;
    content.scrollTop = 0;
    intro.scrollTop = 0;
    settle();
    byId("intro-title").focus({ preventScroll: true });
  }

  actionSlot.addEventListener("click", event => {
    const home = event.target.closest && event.target.closest('[data-action="home"]');
    if (home && game && game.view === "end" && accepts(event)) returnHome();
  });

  win.addEventListener("pagehide", () => {
    if (game && intro.hidden && game.current.kind !== "gate") game.checkpoint();
  });
  win.applabTestOzeti = () => {
    try {
      return JSON.parse(storage.getItem(SUMMARY_LIST_KEY) || "[]");
    } catch {
      return [];
    }
  };

  // The cover screen opens every visit, so the next tester on the same phone sees it too.
  app.dataset.mode = "intro";
  for (const root of gameRoots) {
    root.hidden = true;
    root.inert = true;
  }
  start.classList.remove("active");
  intro.querySelector("[data-intro-start]").addEventListener("click", event => {
    if (app.dataset.mode !== "intro" || !accepts(event)) return;
    game = beginSession();
    openGame();
  });
  intro.hidden = false;
  app.hidden = false;
  byId("intro-title").focus({ preventScroll: true });
}

if (typeof document !== "undefined") mountApp(document);
