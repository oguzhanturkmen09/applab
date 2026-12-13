"use strict";

const APP_VERSION = "2026-12-13-v2";
const ORDER_DELAY_MS = 1650;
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
};

const chapterContent = {
  b1: {
    road: "Kaybolan kayıt",
    pages: {
      start: "Uygulamanı sipariş et", discovery: "Kayıt nereye gitti?",
      request: "Nasıl çalışmalı?", verify: "Aynı kaydı tekrar dene", complete: "Kayıt iki cihazda da var",
    },
    lesson: "Başarı mesajından sonra kaydı yeniden aç.",
    outcome: "10:30 randevusu hem sayfayı yenileyince hem de salonun telefonunda göründü.",
  },
  b2: {
    road: "Duru’nun randevuları",
    pages: { start: "Duru’nun iki randevusu", complete: "Yarınki randevu yerinde" },
    lesson: "Değişmemesi gereken kayda da bak.",
    outcome: "Bugünkü randevuyu iptal ettin. Yarın saat 14:00’teki kayıt korundu. Düzeltmeye gerek yoktu.",
  },
  b3: {
    road: "Tek koltuk, iki müşteri",
    pages: { start: "Tek koltuk, iki müşteri", complete: "İki müşteri, iki ayrı saat" },
    lesson: "Dolu saati de boş saati de dene.",
    outcome: "İlk düzeltme bütün saatleri kapattı. Son sürümde Elif 10:30’da kaldı, Can 11:00’e randevu aldı.",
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
screens.gate = { id: "gate", chapter: chapterKeys.length, kind: "gate", title: "" };

const checks = { refresh: "Sayfayı yenile", device: "Salonun telefonunda aç" };
const conditions = {
  refresh: "Sayfayı yenileyince kayıt kalsın.",
  screen: "Ekranda “Onaylandı” yazısı çıksın.",
  device: "Salon sahibi de kaydı görebilsin.",
};
// The second option is a decoy: the app already showed "Onaylandı" while losing the record.
const neededConditions = ["refresh", "device"];
const sampleNames = ["Ayşe", "Kerem", "Selin"];
const preview = { customer: "Ece", day: "Yarın", time: "14:00", service: "Saç kesimi", extra: "Fön" };
// The player names the salon. The name only labels the app; it never enters the test records.
const salonNames = ["Köşe Kuaför", "Makas Atölyesi", "Saç Durağı"];
// Salon setup has two steps: the name, then the colour of the inner salon app only.
const salonColors = [
  { id: "mor", label: "Mor", hint: "Varsayılan renk" },
  { id: "lacivert", label: "Lacivert", hint: "Koyu mavi" },
  { id: "zumrut", label: "Zümrüt", hint: "Koyu yeşil" },
];
const defaultSalonColor = salonColors[0].id;
const setupSteps = ["Salon adı", "Uygulama rengi"];
// The opening three jobs all succeed, so they cannot hint at the B1 problem or steer the first release decision.
const warmupViews = ["order", "color", "making", "calendar", "appointment", "updated"];
const warmupJobs = ["Ece’yi bul", "Fön ekle", "Bugüne dön"];
const BUSY = "10:30";
const FREE = "11:00";

function logRows(method) {
  return [
    ["10:30:01", "İstek", "10:30 için randevu istendi.", false],
    ["10:30:02", "Ekran", "Kayıt listede gösterildi.", false],
    ["10:30:03", "Saklama", "Kayıt yalnızca açık sayfada tutuldu.", true],
    ["10:31:15", method === "device" ? "Salonun telefonu" : "Yenileme", "Liste yüklendi: 0 kayıt", true],
  ];
}

function keepLastWords(text) {
  // Short labels wrap better on their own; only longer lines get the joined last words.
  if (String(text).length < 32) return text;
  return text.replace(/(\S)\s+(?=\S+\s*$)/u, "$1 ");
}

function normalizeCustomerName(value) {
  return String(value || "").trim().slice(0, 24).trimEnd();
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
    ilkKontrolSaniye: finish.warmupSeconds,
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

function suggest(state, text) {
  state.feedback = text;
  state.feedbackKind = "feedback";
  return true;
}

function resetEvidence(state) {
  state.version++;
  state.evidence.clear();
  state.hintLevel = 0;
  state.feedback = "";
}

// B3 cast. The first customer already holds the busy slot; the second asks for a time.
const mainCast = { first: "Elif", second: "Can", busy: BUSY, free: FREE };
const practiceCast = { first: "Selin", second: "Deniz", busy: "14:00", free: "15:00" };
const b3Titles = ["Tek koltuk, iki müşteri", "Boş saat açık mı?", "Son kontrol: iki saat"];

function newSchedule(cast = mainCast) {
  return {
    cast, report: false, marked: null, attempts: {}, notice: null,
    slots: { [cast.busy]: [cast.first], [cast.free]: [] },
  };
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
    if (key === "b2") Object.assign(state, {
      day: "today", appointments: { today: "10:30", tomorrow: "14:00" }, cancelled: false,
    });
    if (key === "b3") state.schedule = newSchedule(mainCast);
    return state;
  }
  const chapters = chapterKeys.map(key => chapterState(key));
  let current = screens.start;
  const initialOrder = () => ({ view: "order", theme: PILOT_THEME, salon: "", color: defaultSalonColor, day: "today", jobs: 0, name: "", check: null });
  let order = initialOrder();
  let firstDecision = null;
  const finish = {
    view: "result", seconds: null, warmupSeconds: null, choice: null, skipped: false, interest: null,
    practice: newChapterState(),
  };
  let launchedBlind = false;
  let summary = null;
  let summarySaved = false;
  const session = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const started = now().toISOString();

  function elapsedSeconds() {
    return Math.max(0, Math.floor((now() - Date.parse(started)) / 1000));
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

  const game = {
    chapters,
    get current() { return current; },
    get state() { return finish.view === "practice" ? finish.practice : chapters[current.chapter - 1]; },
    get order() { return order; },
    get theme() { return orderThemes[order.theme]; },
    get appName() { return order.salon || orderThemes[order.theme].app; },
    get launchedBlind() { return launchedBlind; },
    get summary() { return summary; },
    get summarySaved() { return summarySaved; },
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
        "İlk onaydan sonra listede kaç kayıt kaldı?", "Son iki satırdan biri kaybı kanıtlar.",
      ];
      if (current.kind === "verify") return [
        "Düzeltmeyi ilk denemedeki kayıtla sına.", "Kaydı ekle, sayfayı yenile ve salonun telefonunu aç.",
      ];
      if (current.kind !== "start") return [];
      if (current.key === "b2") return [
        "Duru hangi randevuyu iptal etmek istedi?", "İptalden sonra iki günün takvimini karşılaştır.",
      ];
      if (current.key === "b3" && !s.schedule.report) return [
        "Bir saatin dolu olması diğer saati etkilemeli mi?",
        ["Can için 10:30’u iste. Sonra takvim şeridine bak.", "Can için 10:30 ve 11:00 yanıtlarını karşılaştır.",
          "İki saati de dene. Takvimde Elif 10:30’da, Can 11:00’de mi?"][s.version],
      ];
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
    next() {
      if (current.kind !== "complete" || !game.state.completed) return false;
      current = current.chapter === chapterKeys.length ? screens.gate : screens[screenId(current.chapter + 1, "start")];
      if (current.kind === "gate") finish.seconds = elapsedSeconds();
      return true;
    },
    replay() {
      if (current.kind !== "complete") return false;
      chapters[current.chapter - 1] = chapterState(current.key, game.state);
      if (current.key === "b1") {
        order = initialOrder();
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
        order.view = finish.warmupSeconds === null ? "calendar" : "ready";
        onReady();
      }, ORDER_DELAY_MS);
      return true;
    },

    // Reading a sample appointment never counts as a B1 publication test.
    previewAction(action, value) {
      if (current.id !== "start") return false;
      const view = order.view;
      if (view === "calendar" && action === "day" && ["today", "tomorrow"].includes(value) && value !== order.day) {
        order.day = value;
        return true;
      }
      if (view === "calendar" && action === "openSample" && order.day === "tomorrow") {
        if (finish.warmupSeconds === null) finish.warmupSeconds = elapsedSeconds();
        order.jobs = Math.max(order.jobs, 1);
        order.view = "appointment";
        return true;
      }
      if (view === "appointment" && action === "addExtra") {
        order.jobs = Math.max(order.jobs, 2);
        order.view = "updated";
        return true;
      }
      if (view === "updated" && action === "today") {
        order.jobs = 3;
        order.day = "today";
        order.view = "ready";
        return true;
      }
      return false;
    },

    launch() {
      if (current.id !== "start" || launchedBlind || !["ready", "added"].includes(order.view)) return false;
      launchedBlind = true;
      order.view = "launched";
      const decision = order.name ? "denedi ama doğrulamadı" : "hiç denemedi";
      if (firstDecision === null) firstDecision = decision;
      recordDecision(game.state, "yayın", decision, false);
      return true;
    },

    tryFirst() {
      if (current.id !== "start" || !["ready", "launched"].includes(order.view)) return false;
      if (order.view === "ready") recordDecision(game.state, "başlangıç", "dene", null);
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
        recordDecision(s, "kanıt", value, row[3]);
        if (!row[3]) {
          s.wrong.add(value);
          return suggest(s, value === 0 ? "İstek gönderilmiş. Peki kayıt saklanmış mı?"
            : "Listede görünmesi, kaydın saklandığını göstermiyor.");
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
        if (action !== "fix") return false;
        const missing = neededConditions.find(key => !s.request.has(key));
        const decoy = s.request.has("screen");
        recordDecision(s, "istek", [...s.request], !missing && !decoy);
        if (decoy) return suggest(s, "Ekranda zaten “Onaylandı” yazıyordu, kayıt yine kayboldu. Bu koşul kaybı önlemez.");
        if (missing) return suggest(s, missing === "refresh"
          ? "Sayfayı yenilediğinde kayıt ne olmalı?" : "Salondaki kişi aynı kaydı nasıl görecek?");
        resetEvidence(s);
        s.preview = null;
        s.records = [];
        return move("verify");
      }
      if (current.kind !== "verify") return false;
      if (action === "repeat" && !s.preview) {
        saveBooking(s, order.name);
        s.feedback = "";
        recordDecision(s, "yeniden kayıt", "10:30", true);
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
        s.evidence.has("refresh") ? "Salonun telefonunda da aynı kayıt var mı?" : "Sayfayı yenileyince kayıt duruyor mu?");
    },

    // B2: a visit to tomorrow before the cancellation cannot verify its effect.
    cancelAction(action, value) {
      if (current.id !== "b2-start") return false;
      const s = game.state;
      s.feedback = "";
      if (action === "day" && ["today", "tomorrow"].includes(value)) {
        s.day = value;
        if (s.cancelled) s.evidence.add(value);
        recordDecision(s, "takvim", value, null);
        return true;
      }
      if (action === "cancel" && s.day === "today" && !s.cancelled) {
        delete s.appointments.today;
        s.cancelled = true;
        s.evidence.add("today");
        recordDecision(s, "iptal", "today", true);
        return true;
      }
      if (action === "report") {
        s.unnecessary++;
        recordDecision(s, "bildirim", "hata", false);
        return suggest(s, s.evidence.has("tomorrow")
          ? "İki güne de bak. Duru’nun isteğine uymayan bir kayıt var mı?"
          : "Bildirmeden önce işlemden sonraki iki güne de bak.");
      }
      if (action !== "approve") return false;
      const correct = s.cancelled && !s.appointments.today && s.appointments.tomorrow === "14:00";
      return approve(correct && s.evidence.has("tomorrow"),
        s.cancelled ? "İptalden sonra yarınki randevuyu kontrol ettin mi?" : "Duru’nun bugünkü randevusu hâlâ takvimde.");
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
      const both = tried(busy) && tried(free);
      s.feedback = "";
      board.notice = null;
      if (board.report) {
        if (action === "back") {
          board.report = false;
          board.marked = null;
          return true;
        }
        if (action === "mark" && tried(value) && !board.marked) {
          const error = value === busy ? trials[value] : !trials[value];
          recordDecision(s, "kanıt", value, error);
          if (!error) {
            s.unnecessary++;
            return suggest(s, value === busy ? "Dolu saat için ret beklenir." : "Boş saatin onaylanması beklenir.");
          }
          board.marked = value;
          return true;
        }
        if (action !== "fix" || !board.marked || s.version >= 2) return false;
        recordDecision(s, "düzeltme", board.marked, true);
        resetEvidence(s);
        s.schedule = newSchedule(board.cast);
        return true;
      }
      if (action === "try" && hasOwn(board.slots, value) && !tried(value)) {
        const slot = board.slots[value];
        const accepted = s.version === 0 || (s.version === 2 && slot.length === 0);
        if (accepted) slot.push(second);
        trials[value] = accepted;
        s.evidence.add(value);
        recordDecision(s, "deneme", value + (accepted ? " kabul" : " ret"), null);
        return true;
      }
      const ready = !trials[busy] && trials[free] && board.slots[busy].length === 1;
      if (practice) {
        if (action !== "approve" && action !== "report") return false;
        if (!both) {
          recordDecision(s, "eksik kontrol", action, false);
          return suggest(s, "Karar vermeden önce iki saati de dene.");
        }
        recordDecision(s, "karar", action, (action === "approve") === ready);
        s.completed = true;
        finish.view = "verdict";
        return true;
      }
      if (action === "report") {
        if (!tried(busy) || (s.version === 1 && !both)) {
          recordDecision(s, "bildirim", "eksik kanıt", false);
          return suggest(s, !tried(busy) ? `Önce ${second}’ın istediği ${busy}’u dene.` : "Boş saatin yanıtını da gör.");
        }
        const errors = Object.keys(trials).filter(time => time === busy ? trials[time] : !trials[time]);
        if (!errors.length) {
          s.unnecessary++;
          recordDecision(s, "bildirim", "hata yok", false);
          return suggest(s, "Bu sürümde iki yanıt da beklendiği gibi. Takvime bak.");
        }
        board.report = true;
        // With one tried slot there is nothing to choose: the observed error is the evidence.
        if (Object.keys(trials).length === 1) {
          board.marked = errors[0];
          recordDecision(s, "kanıt", errors[0], true);
        } else recordDecision(s, "bildirim", "kanıt seç", null);
        return true;
      }
      if (action !== "approve") return false;
      if (!tried(busy)) return approve(false, `${second} da ${busy}’u istedi. Uygulama ne yanıt veriyor?`);
      if (trials[busy]) {
        board.notice = [first, `${busy}’da geldim ama koltukta ${second} oturuyor!`];
        return approve(false, "Tek koltuğa iki onay verildi.");
      }
      if (!both) return approve(false, `${second} boş bir saat seçerse ne olacak?`);
      if (!trials[free]) {
        board.notice = [second, `${free} boştu ama randevu alamadım. Başka salona gittim.`];
        return approve(false, "Boş saat de kapanmış.");
      }
      return approve(ready, `Takvimde ${busy} kimde?`);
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

function taskText(game) {
  return {
    trying: "Bir müşteri seç ya da uydurma bir ad yaz.",
    added: "Kayıt gerçekten saklandı mı?",
  }[game.view];
}

function progressRatio(game) {
  const { chapter, kind, key } = game.current;
  if (kind === "gate") return 1;
  const leadIn = 0.12;
  if (key === "b1" && kind === "start") {
    const stage = warmupViews.indexOf(game.view);
    if (stage >= 0) return leadIn * stage / warmupViews.length;
  }
  const pages = Object.keys(chapterContent[key].pages);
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
    return Math.min(0.95, (game.state.version + Object.keys(board.attempts).length * 0.3 + (board.report ? 0.25 : 0)) / 3);
  };
  const portion = kind === "complete" ? 1 : key === "b3" ? b3Step() : key === "b2" ? b2Step()
    : key === "b1" ? b1Step() : pages.indexOf(kind) / pages.length;
  return leadIn + (1 - leadIn) * (chapter - 1 + portion) / chapterKeys.length;
}

function roadmapStatus(chapters, index) {
  if (chapters[index].completed) return "done";
  return index === chapters.findIndex(chapter => !chapter.completed) ? "next" : "later";
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { createGame, screens, chapterContent, saveTestSummary, progressRatio, orderThemes, salonNames, salonColors, warmupViews, practiceCast };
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
  const actionBar = byId("action-bar");
  const gameChrome = [doc.querySelector(".chrome"), actionBar];
  const gameRoots = [...gameChrome, ...content.querySelectorAll(".screen")];
  const actionSlot = byId("action-slot");
  const live = byId("hint-text");
  const svgNamespace = doc.querySelector(".svg-library").namespaceURI;
  let storage = null;
  try {
    storage = win.localStorage;
  } catch {
    storage = null;
  }
  const gateCounter = createGateCounter();
  win.applabKapiSayac = gateCounter.snapshot;

  function beginSession() {
    const run = createGame({ onReady: () => draw({ focus: "heading" }), storage, gateCounter });
    run.checkpoint("start");
    return run;
  }
  let game = null;
  let screen = start;
  let primary = null;
  hint.addEventListener("click", () => {
    if (game.showHint()) draw({ focus: "hint", resetScroll: false });
  });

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

  function choice(label, mark, handler, { detail = "" } = {}) {
    const button = element("button", "choice");
    button.type = "button";
    const copy = element("span", "choice-copy");
    copy.append(element("span", "choice-label", label));
    if (detail) copy.append(element("span", "choice-detail", detail));
    button.append(copy);
    if (mark) button.prepend(icon(mark));
    if (handler) {
      button.addEventListener("click", () => {
        if (button.isConnected && !button.disabled) handler(button);
      });
    }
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

  function appFrame({ device = "", notice = null } = {}) {
    const wrap = element("div", "app-under-test");
    if (device) wrap.append(element("p", "phone-device", device));
    const { phone, body } = phoneShell();
    phone.prepend(element("figcaption", "visually-hidden", `Test edilen uygulama: ${game.appName}`));
    if (notice) body.append(notice);
    const bar = element("div", "app-bar");
    bar.setAttribute("aria-hidden", "true");
    bar.append(icon("icon-cut"), element("span", "app-name", game.appName));
    const screenArea = element("div", "app-screen");
    body.append(bar, screenArea);
    wrap.append(phone);
    return { wrap, screenArea };
  }

  // A phone notification: who wrote and what, under the business app's icon.
  function notification(sender, text) {
    const card = element("div", "notice");
    const badge = element("span", "app-icon", game.appName.charAt(0));
    badge.setAttribute("aria-hidden", "true");
    const copy = element("div", "notice-copy");
    copy.append(element("p", "notice-from", sender), element("p", "notice-text", text));
    card.append(badge, copy);
    return card;
  }

  function bookingList(screenArea, rows, emptyText, label = game.theme.title) {
    const title = element("p", "app-title", label);
    const list = element("ul", "app-list");
    list.id = "appointment-list";
    for (const [name, time, status] of rows) {
      const row = element("li", "app-row");
      const customer = element("strong", "app-row-name");
      customer.textContent = name;
      const when = element("span", "app-row-time", time);
      if (game.current.key === "b2") row.append(icon("client-face", "portrait duru"));
      row.append(customer, when);
      if (status) row.append(element("span", "app-row-status", status));
      list.append(row);
    }
    screenArea.append(title, list);
    if (!rows.length) screenArea.append(element("p", "app-empty", emptyText));
  }

  // Step pills: done steps carry a check, the current one is yellow, later ones stay neutral.
  function stepTrack(labels, done, ariaLabel, className = "") {
    const track = element("ol", `warm-track ${className}`.trim());
    track.setAttribute("aria-label", ariaLabel);
    labels.forEach((label, index) => {
      const step = element("li", "warm-step");
      step.dataset.state = index < done ? "done" : index === done ? "now" : "later";
      const mark = element("span", "warm-mark");
      mark.setAttribute("aria-hidden", "true");
      if (index < done) mark.append(icon("icon-check"));
      else mark.textContent = String(index + 1);
      step.append(mark, element("span", "warm-label", label));
      if (index < done) step.append(element("span", "visually-hidden", ", tamam"));
      track.append(step);
    });
    return track;
  }

  // The three opening jobs: each tap changes something in the app, and each one succeeds.
  function warmTrack() {
    return stepTrack(warmupJobs, game.order.jobs, "İlk işler");
  }

  function setupTrack(step) {
    return stepTrack(setupSteps, step, "Dükkan kurulumu", "setup-track");
  }

  function renderPreview(body, view) {
    const { customer, day, time, service, extra } = preview;
    const order = game.order;
    body.append(warmTrack());
    const { wrap, screenArea } = appFrame({
      notice: view === "appointment" ? notification(customer, "Saç kesimine fön de ekleyebilir miyiz?")
        : view === "updated" ? notification(customer, "Süper, teşekkürler! Yarın görüşürüz.") : null,
    });
    if (view === "calendar") {
      const tomorrow = order.day === "tomorrow";
      body.append(ai(tomorrow ? "Yarının listesi bu. Ece’ye dokun." : "Uygulaman açıldı. Ece yarın geliyor, onu bul.",
        { mood: "plain" }));
      screenArea.append(switcher({ today: "Bugün", tomorrow: day }, order.day, "day"));
      if (!tomorrow) {
        const empty = element("p", "app-empty", "Bugün randevu yok.");
        empty.prepend(icon("icon-clock"));
        screenArea.append(empty);
      } else {
        const entry = control(customer, "openSample", undefined, "app-control slot");
        entry.prepend(icon("client-face", "portrait"));
        entry.append(element("span", "slot-result", time), icon("icon-arrow"));
        const other = element("p", "app-row sample-other");
        other.append(icon("client-face", "portrait other"), element("strong", "app-row-name", "Mert"),
          element("span", "app-row-time", "16:00"));
        screenArea.append(entry, other);
      }
      body.append(wrap);
      return;
    }
    const updated = view === "updated";
    const details = element("div", "sample-entry");
    details.append(icon("client-face", "portrait"), element("h2", "sample-name", customer),
      element("p", "sample-service", updated ? service + " + " + extra : service),
      element("strong", "sample-time", day + " · " + time));
    screenArea.append(details);
    if (updated) {
      const saved = element("p", "sample-saved", "Randevu güncellendi");
      saved.prepend(icon("icon-check"));
      screenArea.append(saved, control("Bugüne dön", "today", undefined, "app-control"));
      body.append(ai("Ece’ye bildirim gitti. Bugünkü listeye dönelim.", { mood: "claim" }));
    } else {
      screenArea.append(control(extra + " ekle", "addExtra", undefined, "app-control solid"));
      body.append(ai("Ece bir şey soruyor. Fön ekleyebilirsin.", { mood: "plain" }));
    }
    body.append(wrap);
  }

  function renderOrder(body) {
    const { view, name } = game.order;
    const theme = game.theme;

    if (view === "order") {
      body.append(setupTrack(0));
      body.append(ai("Salonuna randevu uygulaması yapacağım. Uygulamada hangi ad yazsın?", { id: "order-ai" }));
      const names = element("div", "choice-group salon-names");
      names.id = "salon-names";
      for (const salon of salonNames) {
        const button = control(salon, "salon", salon, "choice");
        button.prepend(icon("icon-cut"));
        names.append(button);
      }
      body.append(names);
      return;
    }

    if (view === "color") {
      body.append(setupTrack(1));
      body.append(ai(game.order.salon + " uygulaman hangi renkte açılsın?", { id: "color-ai" }));
      const colors = element("div", "choice-group salon-colors");
      colors.id = "salon-colors";
      for (const item of salonColors) {
        const button = choice(item.label, "", null, { detail: item.hint });
        button.classList.add("color-choice");
        button.dataset.action = "color";
        button.dataset.value = item.id;
        button.dataset.swatch = item.id;
        const swatch = element("span", "color-swatch");
        swatch.setAttribute("aria-hidden", "true");
        button.prepend(swatch);
        button.onclick = () => {
          if (button.isConnected && !button.disabled) act("color", item.id);
        };
        colors.append(button);
      }
      body.append(colors);
      return;
    }

    if (view === "making") {
      const colorName = (salonColors.find(item => item.id === game.order.color) || salonColors[0]).label.toLocaleLowerCase("tr");
      body.append(said(game.order.salon + " için " + colorName + " bir randevu uygulaması yap."));
      body.append(ai("Yapıyorum…", { id: "order-ai", mood: "work" }));
      const steps = element("ol", "build-steps");
      const stepNames = ["Takvimi hazırlıyorum", "Randevuları ekliyorum", "Uygulamayı açıyorum"];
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

    if (warmupViews.includes(view)) return renderPreview(body, view);

    if (view === "ready") {
      if (game.order.jobs === warmupJobs.length) {
        const strip = element("p", "warm-done", "İlk üç iş tamam. Takvim senin elinde.");
        strip.prepend(icon("icon-pass"));
        body.append(strip);
      }
      body.append(ai("Hazır. Test ettim, sorunsuz çalışıyor.", { id: "order-ai", mood: "claim" }));
      const { wrap, screenArea } = appFrame();
      bookingList(screenArea, [], "Henüz kayıt yok.");
      screenArea.querySelector(".app-empty").prepend(icon("icon-clock"));
      body.append(wrap);
      const group = element("div", "choice-group decision-group");
      group.id = "launch-decision";
      const launch = choice("Yayına al", "icon-send", () => {
        if (game.launch()) draw({ focus: "heading" });
      }, { detail: "Müşteriler hemen kullanmaya başlasın." });
      launch.dataset.decision = "launch";
      const test = choice("Önce kendim deneyeyim", "icon-look", () => {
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
      const leadCopy = name ? "Kaydı görür görmez yayına aldın." : "Denemeden yayına aldın.";
      body.append(element("p", "lead", leadCopy), phone,
        element("p", "task", "Sayfayı yenileyince kayıt kalıyor mu?"));
      return;
    }

    if (view === "trying") {
      body.append(ai("Dene bakalım.", { id: "order-ai" }));
      appendTask(body);
      const { wrap, screenArea } = appFrame();
      bookingList(screenArea, [], "Henüz kayıt yok.");
      screenArea.querySelector(".app-empty").prepend(icon("icon-clock"));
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
      const slot = element("p", "booking-slot", "Saat: 10:30 · Bugün");
      slot.prepend(icon("icon-clock"));
      const chips = element("div", "name-chips");
      for (const sample of sampleNames) {
        const chip = element("button", "app-control chip", sample);
        chip.type = "button";
        chip.dataset.action = "chip";
        chip.dataset.value = sample;
        chip.onclick = () => {
          if (chip.isConnected && game.addBooking(sample)) draw({ focus: "choice" });
        };
        chips.append(chip);
      }
      screenArea.append(slot, chips, form);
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
        const button = choice(label, "icon-" + method, () => {
          if (game.checkBooking(method)) draw({ focus: "primary" });
        }, { detail });
        button.dataset.check = method;
        group.append(button);
      }
      if (!game.launchedBlind) {
        const launch = choice("Yeterli, yayına al", "icon-send", () => {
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
    // Not released yet: the complaint is what a customer would have written.
    const sender = game.launchedBlind ? name : name + " · yayında olsaydı";
    const notice = notification(sender, keepLastWords(theme.missing));
    notice.id = "customer-message";
    const { wrap, screenArea } = appFrame({ device, notice });
    bookingList(screenArea, game.state.records.map(r => [r.name, r.time]), "Listede kayıt yok.");
    body.append(wrap);
  }

  // Only actions accepted by the current simulation can redraw the screen.
  function act(action, value) {
    const { kind, key } = game.current;
    let changed;
    if (kind === "gate") changed = game.gateAction(action, value);
    else if (kind === "complete") changed = action === "next" ? game.next() : game.replay();
    else if (action === "salon") changed = game.chooseSalon(value);
    else if (action === "color") changed = game.chooseColor(value);
    else if (game.current.id === "start" && warmupViews.includes(game.view)) changed = game.previewAction(action, value);
    else if (action === "rewind") changed = game.tryFirst();
    else if (key === "b1") changed = game.bookingAction(action, value);
    else if (key === "b2") changed = game.cancelAction(action, value);
    else if (key === "b3") changed = game.slotAction(action, value);
    if (changed) draw({ focus: game.state.feedback ? "hint" : "heading" });
  }

  function control(label, action, value, className = "app-control") {
    const button = element("button", className, label);
    button.type = "button";
    button.dataset.action = action;
    if (action === "report" || action === "approve") button.prepend(icon(action === "report" ? "icon-flag" : "icon-check"));
    if (value !== undefined) button.dataset.value = String(value);
    button.onclick = () => {
      if (button.isConnected && !button.disabled) act(action, value);
    };
    return button;
  }

  function renderDiscovery(body) {
    const s = game.state;
    const found = s.log !== null;
    body.append(found ? ai("Kaydı sadece açık sayfada tutmuşum.", { mood: "sorry" })
      : element("p", "task", "Kaybı ya da nedenini gösteren satıra dokun."));
    const panel = element("section", "console");
    panel.append(element("p", "console-head", "Perde arkası"));
    const rows = element("ol", "console-rows");
    logRows(game.order.check).forEach(([time, event, detail], index) => {
      const row = element("li");
      const button = control("", "log", index, "log-row");
      const status = s.wrong.has(index) ? "wrong" : s.log === index ? "correct" : "idle";
      button.dataset.state = status;
      button.dataset.logRow = String(index);
      button.disabled = found || status === "wrong";
      button.append(element("span", "log-time", time), element("span", "log-event", event),
        element("span", "log-detail", detail));
      if (status !== "idle") button.append(icon(status === "correct" ? "icon-check" : "icon-cross", "icon log-mark"));
      row.append(button);
      rows.append(row);
    });
    panel.append(rows);
    body.append(panel);
  }

  function renderRequest(body) {
    const { name, check } = game.order;
    const result = check === "device" ? "Salonun telefonunda görünmedi." : "Sayfayı yenileyince kayboldu.";
    body.append(element("p", "eyebrow", "Gözlemin"), said(name + " için 10:30’a randevu ekledim. " + result),
      element("p", "task", "Hangi koşullar kaybı önler? Seç ve iste."));
    const options = element("div", "choice-group");
    for (const [key, label] of Object.entries(conditions)) {
      const selected = game.state.request.has(key);
      const button = control(label, "toggle", key, "choice");
      button.setAttribute("aria-pressed", String(selected));
      button.prepend(icon(selected ? "icon-check" : "icon-radio"));
      options.append(button);
    }
    body.append(options);
  }

  function renderVerify(body) {
    const s = game.state;
    const onDevice = s.preview && s.lastCheck === "device";
    const { wrap, screenArea } = appFrame({ device: onDevice ? "Salonun telefonu" : "" });
    if (s.lastCheck) wrap.dataset.check = s.lastCheck;
    if (!s.preview) {
      body.append(ai("Düzelttim. Yeni sürüm hazır.", { mood: "claim" }));
      screenArea.append(element("p", "app-title", "Yeni randevu"));
      screenArea.append(element("div", "repeat-data", game.order.name + " · 10:30"));
      screenArea.append(control("Randevuyu yeniden ekle", "repeat", undefined, "app-control solid"));
    } else {
      const source = { refresh: "Sayfa yenilendi", device: "Salonun telefonu" };
      body.append(ai("Kayıt hâlâ görünüyor mu?"));
      screenArea.append(element("p", "source", source[s.lastCheck] || "Randevu eklendi"));
      const records = s.lastCheck ? s.records : [s.preview];
      bookingList(screenArea, records.map(r => [r.name, r.time]), "Listede kayıt yok.");
      for (const [key, label] of Object.entries(checks)) {
        const button = control(label, "test", key);
        button.prepend(icon("icon-" + key));
        if (s.evidence.has(key)) {
          button.dataset.checked = "true";
          button.append(icon("icon-check"));
          button.setAttribute("aria-label", label + ", kontrol edildi");
        }
        screenArea.append(button);
      }
    }
    body.append(wrap);
  }

  function switcher(options, selected, action) {
    const tabs = element("div", "app-tabs");
    for (const [value, text] of Object.entries(options)) {
      const tab = control(text, action, value);
      tab.setAttribute("aria-pressed", String(value === selected));
      tabs.append(tab);
    }
    return tabs;
  }

  function renderCancel(body) {
    const { appointments, day, cancelled } = game.state;
    body.append(ai("İptal özelliğini ekledim. Bu kez gerçekten sağlam.", { mood: "claim" }),
      element("p", "task", "Duru bugün gelemiyor. Yarın 14:00’teki randevusu kalsın."));
    const { wrap, screenArea } = appFrame();
    screenArea.append(switcher({ today: "Bugün", tomorrow: "Yarın" }, day, "day"));
    const time = appointments[day];
    if (time) {
      bookingList(screenArea, [["Duru", time]], "", day === "today" ? "Bugünkü randevu" : "Yarınki randevu");
      if (!cancelled && day === "today") screenArea.append(control("Bugünkü randevuyu iptal et", "cancel", undefined, "app-control solid"));
    } else {
      screenArea.append(element("p", "app-empty", "Bugün randevu yok."));
    }
    body.append(wrap);
  }

  function renderReport(body) {
    const s = game.state;
    const { attempts, marked, cast } = s.schedule;
    const { first, second, busy, free } = cast;
    const claim = ["Saatleri kontrol ettim.", "Düzelttim. Çakışma yok."][s.version];
    body.append(ai(claim, { mood: "wrong" }));
    if (marked) {
      const message = marked === busy
        ? `${first}’in ${busy} randevusu varken ${second} da aynı saate onay aldı. Dolu saati ikinci kez verme.`
        : `${second}’ın ${busy} isteği reddedildi ama boş olan ${free} de reddedildi. Dolu saati koru, boş saate izin ver.`;
      body.append(element("p", "eyebrow", "Hata bildirimin"), said(message));
    } else {
      body.append(element("p", "task", "Hangi yanıt hatalıydı?"));
      const list = element("div", "choice-group");
      for (const [time, accepted] of Object.entries(attempts)) {
        list.append(control(time + (accepted ? " · Onaylandı" : " · Reddedildi"), "mark", time, "choice"));
      }
      body.append(list);
    }
  }

  // A live view of the single chair. Colour lives here, where the real outcome is.
  function calendarStrip(board) {
    const { busy, free } = board.cast;
    const strip = element("ol", "chair-day");
    strip.setAttribute("aria-label", "Takvim");
    for (const time of [busy, free]) {
      const names = board.slots[time];
      const row = element("li", "chair-slot");
      row.dataset.state = names.length > 1 ? "clash" : names.length ? "taken" : "free";
      row.append(element("span", "chair-time", time), element("span", "chair-names", names.length ? names.join(" + ") : "Boş"));
      if (names.length > 1) row.append(element("span", "chair-flag", "Çakışma"));
      strip.append(row);
    }
    return strip;
  }

  function renderSlots(body) {
    const s = game.state;
    const board = s.schedule;
    if (board.report) return renderReport(body);
    const { first, second, busy, free } = board.cast;
    const practice = game.view === "practice";
    if (!practice) body.append(ai(["Saatleri kontrol ettim.", "Düzelttim. Çakışma yok.", "Yeni sürüm hazır."][s.version], { mood: "claim" }));
    const task = practice ? `${first} ${busy}’te koltukta. ${second} için iki saati de dene, sonra karar ver.`
      : [`${first} ${busy}’da koltukta. ${second} da ${busy}’u istiyor. Dene bakalım.`,
        `Çakışma kapandı mı? Bu kez ${busy}’u da boş olan ${free}’i de dene.`,
        "Son sürüm. İki saati yeniden dene, sonra takvime bak."][s.version];
    body.append(element("p", "task", task));
    const notice = board.notice ? notification(board.notice[0], board.notice[1]) : null;
    if (notice) notice.id = "customer-message";
    const { wrap, screenArea } = appFrame({ notice });
    screenArea.append(calendarStrip(board), element("p", "app-title", second + " için saat seç"));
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

  function renderComplete(body) {
    const data = chapterContent[game.current.key];
    const stamp = element("div", "verified", "DOĞRULANDI");
    stamp.prepend(icon("icon-pass"));
    const celebration = element("div", "celebration");
    celebration.append(icon("icon-star"), robot("claim"), icon("icon-star"), stamp);
    const lesson = element("div", "lesson");
    const rule = element("h2", "lesson-rule");
    rule.append(element("span", "", data.lesson));
    lesson.append(element("p", "lesson-why", data.outcome), rule);
    body.append(celebration, lesson, renderRoadmap());
  }

  function renderRoadmap() {
    const road = element("ol", "roadmap");
    road.dataset.roadmap = "";
    chapterKeys.forEach((key, index) => {
      const status = roadmapStatus(game.chapters, index);
      const stop = element("li", "roadmap-stop");
      stop.dataset.stop = String(index + 1);
      stop.dataset.status = status;
      const marker = element("span", "roadmap-marker");
      marker.setAttribute("aria-hidden", "true");
      if (status === "done") marker.append(icon("icon-check"));
      else marker.textContent = String(index + 1);
      const suffix = { done: ", bitti", next: ", sıradaki", later: "" }[status];
      stop.append(marker, element("span", "", chapterContent[key].road + suffix));
      road.append(stop);
    });
    return road;
  }

  function renderResult(body, summary) {
    const first = {
      "hiç denemedi": "Önce yayına aldın. Geri sarınca kaydın kaybolduğunu gördün.",
      "denedi ama doğrulamadı": "Kaydı ekledin ama kontrol etmeden yayına aldın. Sonra kaybı fark ettin.",
      "doğruladı": "Yayına almadan önce kaydın kaybolduğunu fark ettin.",
    };
    const cancellation = summary.bolumler[chapterKeys.indexOf("b2")];
    const conflict = summary.bolumler[chapterKeys.indexOf("b3")];
    const discovery = conflict.kararlar.find(d => d.surum === 1 && d.adim === "kanıt" && d.basarili);
    const neededFeedback = conflict.kararlar.some(d =>
      d.surum === 1 && discovery && d.tekrar === discovery.tekrar && d.basarili === false);
    const notes = [
      first[summary.ilkYayinKarari],
      cancellation.gereksizHataBildirimi
        ? "Önce hata bildirdin. Sonra yarınki kaydın korunduğunu onayladın."
        : "Yarınki kaydı kontrol ettin. Gereksiz hata bildirmedin.",
      discovery && discovery.ipuclu
        ? "İpucu aldıktan sonra boş saatin de kapandığını gösterdin."
        : neededFeedback ? "Tekrar deneyince boş saatin de kapandığını gösterdin."
        : "Boş saatin de kapandığını ipucu istemeden yakaladın.",
    ];
    const style = summary.ilkYayinKarari === "doğruladı" ? "Önce deneyen testçi" : "Geri sarıp kontrol eden testçi";
    const badge = element("p", "tester-style", style);
    badge.prepend(icon("icon-look"));
    body.append(badge);
    const list = element("ol", "result-notes");
    notes.forEach((text, index) => {
      const item = element("li");
      item.append(element("span", "roadmap-marker", String(index + 1)), element("p", "", text));
      list.append(item);
    });
    body.append(list, ai("Son vakayı tekrar oynayalım mı? Bu kez sürümü sen bul."));
    const actions = element("div", "decision-pair");
    for (const [key, label] of Object.entries(replayChoices)) {
      actions.append(control(label, "continue", key, "choice"));
    }
    body.append(actions);
  }

  function renderGate(body) {
    const summary = game.summary;
    const titles = {
      result: "Neleri fark ettin?",
      practice: "Bu sürüm hazır mı?",
      verdict: "Tekrarın sonucu",
      question: "Yeni vakalar çıkarsa oynamak ister misin?",
      end: "Sıra senin uygulamanda",
    };
    byId("gate-title").textContent = keepLastWords(titles[game.view]);
    if (game.view === "result") return renderResult(body, summary);
    if (game.view === "practice") return renderSlots(body);
    if (game.view === "verdict") {
      const decisions = summary.devamKararlari;
      const last = decisions[decisions.length - 1];
      const { first, second, busy, free } = practiceCast;
      const reason = summary.devamSurumu === 1
        ? `${free} boştu ama ${second} randevu alamadı. Bu sürümde hata vardı.`
        : `${first} ${busy}’te kaldı, ${second} ${free}’i aldı. Bu sürüm hazırdı.`;
      body.append(said(last.secim === "approve" ? "Sürümü onayladım." : "Hata bildirdim."),
        ai(reason), element("h2", "lesson-rule", last.basarili ? "Doğru karar verdin." : "Bu kez sonuç farklı çıktı."));
      return;
    }
    if (game.view === "question") {
      body.append(ai(game.summarySaved
        ? "Bu soru isteğe bağlı. Yanıtın yalnızca bu cihazda saklanır."
        : "Bu soru isteğe bağlı. Bu cihazda yanıtın kaydedilemiyor."));
      const group = element("div", "choice-group");
      for (const [key, label] of Object.entries(gateChoices)) {
        const button = control(label, "interest", key, "choice");
        button.dataset.gateChoice = key;
        button.append(icon("icon-arrow"));
        group.append(button);
      }
      body.append(group);
      return;
    }
    const rule = element("h2", "lesson-rule");
    rule.append(element("span", "", "“Düzelttim” dediğinde aynı işlemi tekrar dene."));
    body.append(icon("salon-art", "end-art"), rule, element("p", "lead", "Sonra daha önce çalışan bir şeyi kontrol et. Hâlâ çalışıyor mu?"));
    const details = element("details", "test-summary");
    details.append(element("summary", "", "Pilot kaydı"));
    const rows = element("dl");
    const add = (label, value) => rows.append(element("dt", "", label), element("dd", "", value));
    add("İlk karar", summary.ilkYayinKarari);
    add("İpucu", String(summary.ipucuSayisi));
    add("Tekrar", summary.devamTamamlandi ? "Tamamlandı" : summary.devamYaridaGecti ? "Yarıda bırakıldı" : "Geçildi");
    add("Yeni vakalar", summary.kapiCevabiMetni);
    add("Kayıt", game.summarySaved ? "Bu cihaza kaydedildi" : "Kaydedilemedi");
    details.append(rows);
    body.append(details);
  }

  function renderChrome() {
    const { chapter, kind, key } = game.current;
    const gate = kind === "gate";
    const gateLabels = { result: "Sonucun", practice: "Tekrar", verdict: "Tekrar", question: "Görüşün", end: "AppLab" };
    const labels = { discovery: "Kanıtı incele", request: "Düzeltme iste", verify: "Yeni sürüm", complete: "Bölüm sonu", gate: gateLabels[game.view] };
    const round = key === "b3" && game.state.version ? game.state.version + ". düzeltme" : "Kuaför";
    const warmup = game.current.id === "start" && warmupViews.includes(game.view);
    const setup = warmup && ["order", "color"].includes(game.view);
    const warmSlogan = { order: "Yeni uygulama", color: "Yeni uygulama", making: "Hazırlanıyor" }[game.view] || "İlk işler";
    const warmLabel = setup ? (game.view === "order" ? 1 : 2) + " / " + setupSteps.length
      : warmup && game.view !== "making"
        ? Math.min(game.order.jobs + 1, warmupJobs.length) + " / " + warmupJobs.length : "";
    byId("slogan").textContent = warmup ? warmSlogan : labels[kind] || round;
    byId("progress-label").textContent = warmup ? warmLabel : gate ? "" : "Vaka " + chapter + "/" + chapterKeys.length;
    const ratio = Math.round(progressRatio(game) * 100);
    byId("progress").setAttribute("aria-valuenow", String(ratio));
    byId("progress-fill").style.width = ratio + "%";
    skipPractice.hidden = game.view !== "practice";
    hint.hidden = game.state.hintLevel >= game.hints.length;
    hint.textContent = game.state.hintLevel ? "Bir ipucu daha" : "İpucu";
  }

  function renderActions() {
    const { id, kind, chapter, key } = game.current;
    const s = game.state;
    actionSlot.replaceChildren();
    actionBar.dataset.owner = id;
    primary = null;
    function main(label, action, blocked = false) {
      primary = control(label, action, undefined, "primary");
      primary.disabled = blocked;
      primary.dataset.state = blocked ? "pasif" : "aktif";
      primary.dataset.primary = "";
      actionSlot.append(primary);
      return primary;
    }
    function pair(first, second) {
      const row = element("div", "decision-pair");
      row.append(first, second);
      actionSlot.append(row);
    }
    if (kind === "gate") {
      if (game.view === "end") main("Ana ekrana dön", "home").onclick = returnHome;
      if (game.view === "verdict") main("Tekrarı bitir", "finish");
      if (game.view === "practice") {
        pair(control("Hata bildir", "report", undefined, "outline"), main("Onayla", "approve"));
      }
    } else if (kind === "complete") {
      const last = chapter === chapterKeys.length;
      main(last ? "Sonucumu gör" : "Sonraki bölüme geç", "next");
      // The last case is offered again on the result screen, so it gets only one replay offer.
      if (!last) actionSlot.append(control("Bölümü yeniden oyna", "replay", undefined, "secondary"));
    } else if (id === "start") {
      if (game.view === "launched") main("Geri sar, önce dene", "rewind");
      if (game.view === "trying") {
        const add = main("Kayıt ekle", "add");
        add.onclick = null;
        add.type = "submit";
        add.setAttribute("form", "booking-form");
      }
      if (game.view === "caught") main("Kayıtları incele", "inspect");
    } else if (kind === "discovery") main("İsteği hazırla", "compose", s.log === null);
    else if (kind === "request") main("Düzeltme iste", "fix", !s.request.size);
    else if (kind === "verify") {
      if (s.preview) main("Onayla", "approve");
    } else if (key === "b3" && s.schedule.report) {
      const back = control("Geri dön", "back", undefined, "secondary");
      if (s.schedule.marked) pair(back, main("Düzeltme iste", "fix"));
      else actionSlot.append(back);
    } else if (key === "b2" || key === "b3") {
      pair(control("Hata bildir", "report", undefined, "outline"), main("Onayla", "approve"));
    }
    actionBar.dataset.empty = String(!actionSlot.children.length);
    live.dataset.kind = s.feedbackKind || "feedback";
    live.textContent = s.feedback;
    live.hidden = !s.feedback;
  }

  const startTitles = {
    order: "Salonuna ad ver",
    color: "Uygulamanın rengini seç",
    making: "Uygulama hazırlanıyor",
    calendar: "Ece’yi takvimde bul",
    appointment: "Ece’nin isteği",
    updated: "İstek işlendi",
    ready: "Yayına hazır mı?",
    launched: "Ertesi sabah",
    trying: "Önce sen dene",
    added: "Kayıt eklendi",
    caught: "Kayıt kayboldu",
  };

  // A new screen, or a new page of the first screen, slides in; redraws on the same page do not.
  let shownPage = "";
  let enterTimer = null;
  function markEntering() {
    let page = game.current.id;
    if (page === "start" || page === "gate") page += "|" + game.view;
    if (page === "start|updated") page = "start|appointment";
    if (page === "b3-start") page += "|" + game.state.version + "|" + game.state.schedule.report;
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
    game.checkpoint();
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
    // The chosen colour paints only the inner salon app (see [data-salon-color] in styles.css).
    app.dataset.salonColor = game.order.color || defaultSalonColor;
    screen.dataset.kind = game.current.kind;
    if (screen === start) byId("start-title").textContent = keepLastWords(startTitles[game.view]);
    else if (game.current.kind !== "gate") {
      const b3 = game.current.id === "b3-start";
      const report = b3 && game.state.schedule.report;
      screen.querySelector("h1").textContent = report ? "Hata bildirimi"
        : b3 ? b3Titles[game.state.version] : game.current.title;
    }
    markEntering();
    const body = screen.querySelector("[data-body]");
    body.replaceChildren();
    const renderers = {
      start: { b1: renderOrder, b2: renderCancel, b3: renderSlots }[game.current.key],
      discovery: renderDiscovery,
      request: renderRequest,
      verify: renderVerify,
      complete: renderComplete,
      gate: renderGate,
    };
    renderers[game.current.kind](body);
    renderChrome();
    renderActions();
    if (resetScroll) content.scrollTop = 0;

    const selectors = {
      heading: "h1",
      "field-input": "#customer-name",
      choice: ".choice:not(:disabled)",
    };
    const focusTarget = focus === "hint" ? live : focus === "primary" ? primary : focus ? screen.querySelector(selectors[focus]) : null;
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    if (focusTarget && focus !== "heading" && focus !== "primary" && focus !== "hint") {
      const bounds = focusTarget.getBoundingClientRect();
      const area = content.getBoundingClientRect();
      if (bounds.bottom > area.bottom || bounds.top < area.top) focusTarget.scrollIntoView({ block: "nearest" });
    }
  }

  function openGame() {
    intro.hidden = true;
    intro.inert = true;
    app.dataset.mode = "game";
    doc.querySelector('[name="theme-color"]').content = "#FFFAEF";
    for (const root of gameChrome) root.hidden = false;
    for (const root of gameRoots) root.inert = false;
    start.classList.add("active");
    start.hidden = false;
    draw();
    app.hidden = false;
    byId("start-title").focus({ preventScroll: true });
  }

  // Returning to the cover must not overwrite the completed session.
  function returnHome() {
    game = null;
    app.dataset.salonColor = defaultSalonColor;
    intro.classList.remove("is-leaving");
    app.dataset.mode = "intro";
    doc.querySelector('[name="theme-color"]').content = "#FFDA4A";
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
  intro.querySelector("[data-intro-start]").addEventListener("click", () => {
    if (app.dataset.mode !== "intro" || intro.classList.contains("is-leaving")) return;
    game = beginSession();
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
