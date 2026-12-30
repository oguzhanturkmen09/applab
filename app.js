"use strict";

const APP_VERSION = "2026-12-30-v7";
const SETTLE_MS = 300;
const NAME_LIMIT = 28;
const NAME_MIN = 2;

const COLORS = {
  adacayi: { id: "adacayi", label: "Adaçayı", tone: "adaçayı", hex: "#1F6F54" },
  kiremit: { id: "kiremit", label: "Kiremit", tone: "kiremit", hex: "#B84A39" },
  gece: { id: "gece", label: "Gece Laciverti", tone: "gece laciverti", hex: "#1E3A5F" },
  murdu: { id: "murdu", label: "Mürdüm", tone: "mürdüm", hex: "#6B2D5C" },
  komur: { id: "komur", label: "Kömür", tone: "kömür", hex: "#211D2A" },
};

const BASE_SERVICES = [
  { id: "kesim", name: "Saç Kesimi", short: "Saç Kesimi", minutes: 45 },
  { id: "fon", name: "Fön & Şekillendirme", short: "Fön", minutes: 30 },
];

const EXTRA_SERVICES = {
  boya: { id: "boya", name: "Boya", short: "Boya", minutes: 90 },
  bakim: { id: "bakim", name: "Bakım", short: "Bakım", minutes: 60 },
};

const TIMES_DEFAULT = ["11:00", "12:30", "14:00", "15:30", "17:00", "18:30"];
const SAMPLE_NAMES = ["Selin", "Kerem", "Deniz"];
const QUICK_NAMES = ["Defne", "Nehir"];

const TIME_SUFFIXES = {
  "11:00": { dative: "11:00'e", accusative: "11:00'i", genitive: "11:00'in" },
  "12:30": { dative: "12:30'a", accusative: "12:30'u", genitive: "12:30'un" },
  "14:00": { dative: "14:00'e", accusative: "14:00'ü", genitive: "14:00'ün" },
  "15:30": { dative: "15:30'a", accusative: "15:30'u", genitive: "15:30'un" },
  "17:00": { dative: "17:00'ye", accusative: "17:00'yi", genitive: "17:00'nin" },
  "18:30": { dative: "18:30'a", accusative: "18:30'u", genitive: "18:30'un" },
};

const PROGRESS_MAP = {
  "01": { pct: 0, label: "", version: "Örnek · v1" },
  "02a": { pct: 12, label: "Adım 1/5 · Salonunu tarif et", version: "v1" },
  "02b": { pct: 20, label: "Adım 1/5 · İlk sürüm hazır", version: "v1" },
  "03a": { pct: 32, label: "Adım 2/5 · İlk müşterin", version: "v1" },
  "03b": { pct: 40, label: "Adım 2/5 · İlk randevu alındı", version: "v1" },
  "04a": { pct: 48, label: "Adım 3/5 · Çifte randevu", version: "v1" },
  "04b": { pct: 56, label: "Adım 3/5 · Kural seç", version: "v1" },
  "04c": { pct: 62, label: "Adım 3/5 · Kuralı dene", version: "v2" },
  "04c2": { pct: 68, label: "Adım 3/5 · Çakışma çözüldü", version: "v2" },
  "05a": { pct: 76, label: "Adım 4/5 · İptal talebi", version: "v2" },
  "05b": { pct: 82, label: "Adım 4/5 · İptal kuralı seç", version: "v2" },
  "05c": { pct: 88, label: "Adım 4/5 · İptali dene", version: "v3" },
  "05c1": { pct: 91, label: "Adım 4/5 · İptali onayla", version: "v3" },
  "05c2": { pct: 94, label: "Adım 4/5 · Saat yeniden açıldı", version: "v3" },
  "06": { pct: 100, label: "Adım 5/5 · Bölüm 1 tamamlandı", version: "Bölüm 1 · v3" },
  "06-free": { pct: 100, label: "Serbest deneme · v3", version: "v3" },
};

const CONFLICT_RULES = [
  { id: "lock", label: 'Dolu saatleri "Dolu" diye kilitle', summary: "Çifte rezervasyon engeli · Dolu saat kilitli" },
  { id: "hide", label: "Dolu saatleri listeden gizle", summary: "Çifte rezervasyon engeli · Dolu saat gizli" },
];

const CANCEL_RULES = [
  { id: "instant", label: "Tek tıkla iptal et, saati hemen aç", summary: "İptal + saat açma · Tek tık" },
  { id: "confirm", label: "Onay sor, iptal edince saati aç", summary: "İptal + saat açma · Onaylı" },
];

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function keepLastWords(text) {
  if (String(text).length < 32) return text;
  return String(text).replace(/(\S)\s+(?=\S+\s*$)/u, "$1\u00a0");
}

function fold(text) {
  return String(text || "").toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();
}

function normalizeSpaces(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function timeSuffix(time, form) {
  if (hasOwn(TIME_SUFFIXES, time) && hasOwn(TIME_SUFFIXES[time], form)) {
    return TIME_SUFFIXES[time][form];
  }
  return String(time || "");
}

function altTimeFor(firstTime) {
  return firstTime === "15:30" ? "17:00" : "15:30";
}

function oppositeConflictRule(rule) {
  return rule === "hide" ? "lock" : "hide";
}

function validateSalonName(raw) {
  const cleaned = normalizeSpaces(raw);
  if (!cleaned) {
    return {
      ok: false,
      name: "",
      error: "",
      reason: "Devam etmek için bir salon adı yaz ya da Defne / Nehir seç.",
    };
  }
  if (cleaned.length < NAME_MIN) {
    return {
      ok: false,
      name: "",
      error: "too_short",
      reason: "Salon adı en az 2 karakter olmalı.",
    };
  }
  if (cleaned.length > NAME_LIMIT) {
    return {
      ok: false,
      name: "",
      error: "too_long",
      reason: "Salon adı en fazla 28 karakter olabilir.",
    };
  }
  return {
    ok: true,
    name: cleaned,
    error: "",
    reason: "",
  };
}

function getServicesForSalon(salon) {
  const extras = (salon && salon.extras) || {};
  const list = BASE_SERVICES.map(s => ({ id: s.id, name: s.name, short: s.short, minutes: s.minutes }));
  if (extras.boya) list.push({ id: EXTRA_SERVICES.boya.id, name: EXTRA_SERVICES.boya.name, short: EXTRA_SERVICES.boya.short, minutes: EXTRA_SERVICES.boya.minutes });
  if (extras.bakim) list.push({ id: EXTRA_SERVICES.bakim.id, name: EXTRA_SERVICES.bakim.name, short: EXTRA_SERVICES.bakim.short, minutes: EXTRA_SERVICES.bakim.minutes });
  return list;
}

function formatServicesSummary(salon) {
  const shorts = getServicesForSalon(salon).map(s => s.short);
  if (shorts.length <= 1) return shorts[0] || "Saç Kesimi";
  if (shorts.length === 2) return shorts[0] + " ve " + shorts[1];
  return shorts.slice(0, -1).join(", ") + " ve " + shorts[shorts.length - 1];
}

function aiInstructionText(salon) {
  const summary = formatServicesSummary(salon);
  const valid = validateSalonName(salon && salon.name ? salon.name : "");
  if (!valid.ok) {
    return "AI hazır: " + summary + " için randevu uygulaması kuracak. Önce salon adını ekle.";
  }
  const colorId = (salon && salon.color) || "adacayi";
  if (colorId !== "adacayi" && hasOwn(COLORS, colorId)) {
    return "Talimat: “" + valid.name + " için " + summary + " uygulamasını " + COLORS[colorId].tone + " tonunda kur.”";
  }
  return "Talimat: “" + valid.name + " için " + summary + " randevu uygulaması kur.”";
}

function bookingDisabledReason(pick) {
  const hasTime = !!(pick && pick.time);
  const hasCustomer = !!(pick && pick.customer);
  if (!hasTime && !hasCustomer) return "Onaylamak için bir saat ve müşteri seç.";
  if (!hasCustomer) return "Onaylamak için bir müşteri seç.";
  if (!hasTime) return "Onaylamak için bir saat seç.";
  return "";
}

function shareMessage(salon) {
  const name = salon && salon.name ? salon.name : "salonum";
  return "AppLab Bölüm 1'de " + name + " için örnek randevu uygulaması kurdum, çakışma ve iptal kurallarını gerçek müşteri senaryolarıyla denedim.";
}

function createInitialState() {
  return {
    screen: "01",
    salon: {
      rawName: "",
      name: "",
      nameError: "",
      nameReason: "Devam etmek için bir salon adı yaz ya da Defne / Nehir seç.",
      color: "adacayi",
      extras: { boya: false, bakim: false },
    },
    firstBooking: {
      service: BASE_SERVICES[0].name,
      minutes: BASE_SERVICES[0].minutes,
      time: "",
      customer: "",
    },
    rules: {
      conflict: "",
      cancel: "",
    },
    verify: {
      conflictPickedTime: "",
      comparePreview: false,
      cancelPendingId: "",
      helperNotice: "",
    },
    cancelTime: "15:30",
    bookings: [],
    salonTab: "book",
    freePick: {
      service: BASE_SERVICES[0].name,
      time: "",
      customer: "",
    },
    freeCancelPendingId: "",
    freeNotice: "",
    freeNoticeKind: "",
    nameFresh: false,
    nextBookingSeq: 1,
  };
}

function createGame(options) {
  const opts = options || {};
  const onChange = opts.onChange || function () {};
  const state = createInitialState();

  function emit() {
    onChange(state);
  }

  function services() {
    return getServicesForSalon(state.salon);
  }

  function findService(name) {
    const list = services();
    return list.find(item => item.name === name) || list[0];
  }

  function progressInfo() {
    return hasOwn(PROGRESS_MAP, state.screen) ? PROGRESS_MAP[state.screen] : PROGRESS_MAP["01"];
  }

  function start() {
    if (state.screen !== "01") return false;
    state.screen = "02a";
    emit();
    return true;
  }

  function setSalonName(raw) {
    if (state.screen !== "02a" && state.screen !== "02b") return false;
    const rawStr = String(raw == null ? "" : raw);
    const prevName = state.salon.name;
    const check = validateSalonName(rawStr);
    state.salon.rawName = rawStr;
    state.salon.name = check.ok ? check.name : "";
    state.salon.nameError = check.error;
    state.salon.nameReason = check.reason;
    state.nameFresh = check.ok && check.name !== prevName;
    state.screen = check.ok ? "02b" : "02a";
    emit();
    return check.ok;
  }

  function setQuickName(name) {
    if (state.screen !== "02a" && state.screen !== "02b") return false;
    if (QUICK_NAMES.indexOf(name) === -1) return false;
    return setSalonName(name);
  }

  function toggleExtraService(extraId) {
    if (state.screen !== "02a" && state.screen !== "02b") return false;
    if (!hasOwn(EXTRA_SERVICES, extraId)) return false;
    state.salon.extras[extraId] = !state.salon.extras[extraId];
    state.nameFresh = false;
    emit();
    return true;
  }

  function setColor(colorId) {
    if (state.screen !== "02a" && state.screen !== "02b") return false;
    if (!hasOwn(COLORS, colorId)) return false;
    state.salon.color = colorId;
    state.nameFresh = false;
    emit();
    return true;
  }

  function buildFirstVersion() {
    if (state.screen !== "02b" || !state.salon.name) return false;
    const firstSvc = services()[0];
    state.firstBooking = {
      service: firstSvc.name,
      minutes: firstSvc.minutes,
      time: "",
      customer: "",
    };
    state.bookings = [];
    state.salonTab = "book";
    state.nameFresh = false;
    state.screen = "03a";
    emit();
    return true;
  }

  function setTab(tab) {
    if (tab !== "book" && tab !== "mine") return false;
    if (state.screen === "01" || state.screen === "02a" || state.screen === "02b" || state.screen === "04a" || state.screen === "05a" || state.screen === "06") {
      return false;
    }
    state.salonTab = tab;
    if (state.screen === "06-free") {
      state.freeCancelPendingId = "";
    }
    emit();
    return true;
  }

  function pickFirst(field, value) {
    if (state.screen !== "03a") return false;
    if (field === "service") {
      const svc = findService(value);
      state.firstBooking.service = svc.name;
      state.firstBooking.minutes = svc.minutes;
      emit();
      return true;
    }
    if (field === "time") {
      if (TIMES_DEFAULT.indexOf(value) === -1) return false;
      state.firstBooking.time = value;
      emit();
      return true;
    }
    if (field === "customer") {
      if (SAMPLE_NAMES.indexOf(value) === -1) return false;
      state.firstBooking.customer = value;
      emit();
      return true;
    }
    return false;
  }

  function submitFirstBooking() {
    if (state.screen !== "03a") return false;
    const fb = state.firstBooking;
    if (!fb.service || !fb.time || !fb.customer) return false;
    const svc = findService(fb.service);
    fb.service = svc.name;
    fb.minutes = svc.minutes;
    state.cancelTime = altTimeFor(fb.time);
    state.bookings = [
      {
        id: "first",
        time: fb.time,
        customer: fb.customer,
        service: svc.name,
        minutes: svc.minutes,
      },
    ];
    state.salonTab = "mine";
    state.screen = "03b";
    emit();
    return true;
  }

  function openToCustomers() {
    if (state.screen !== "03b") return false;
    state.screen = "04a";
    emit();
    return true;
  }

  function inspectConflict() {
    if (state.screen !== "04a") return false;
    state.salonTab = "mine";
    state.rules.conflict = "";
    state.screen = "04b";
    emit();
    return true;
  }

  function selectConflictRule(rule) {
    if (state.screen !== "04b") return false;
    if (rule !== "lock" && rule !== "hide") return false;
    state.rules.conflict = rule;
    emit();
    return true;
  }

  function applyConflictRule() {
    if (state.screen !== "04b" || !state.rules.conflict) return false;
    state.salonTab = "book";
    state.verify.conflictPickedTime = "";
    state.verify.comparePreview = false;
    state.verify.helperNotice = "";
    state.screen = "04c";
    emit();
    return true;
  }

  function tapConflictVerifySlot(time) {
    if (state.screen !== "04c") return false;
    if (TIMES_DEFAULT.indexOf(time) === -1) return false;
    const firstTime = state.firstBooking.time;
    if (state.rules.conflict === "lock") {
      if (time !== firstTime) {
        state.verify.helperNotice = firstTime + " Dolu kutusuna dokunup kuralın çakışmayı nasıl engellediğini gör.";
        emit();
        return false;
      }
      state.verify.conflictPickedTime = altTimeFor(firstTime);
      state.verify.comparePreview = false;
      state.verify.helperNotice = "";
      state.screen = "04c2";
      emit();
      return true;
    }
    if (state.rules.conflict === "hide") {
      if (time === firstTime) return false;
      state.verify.conflictPickedTime = time;
      state.verify.comparePreview = false;
      state.verify.helperNotice = "";
      state.screen = "04c2";
      emit();
      return true;
    }
    return false;
  }

  function toggleComparePreview() {
    if (state.screen !== "04c2") return false;
    state.verify.comparePreview = !state.verify.comparePreview;
    emit();
    return true;
  }

  function nextScenario() {
    if (state.screen !== "04c2") return false;
    state.verify.comparePreview = false;
    state.verify.helperNotice = "";
    state.screen = "05a";
    emit();
    return true;
  }

  function inspectCancel() {
    if (state.screen !== "05a") return false;
    const svc = findService(state.firstBooking.service);
    if (!state.bookings.some(item => item.id === "ayse")) {
      state.bookings.push({
        id: "ayse",
        time: state.cancelTime,
        customer: "Ayşe",
        service: svc.name,
        minutes: svc.minutes,
      });
    }
    state.salonTab = "mine";
    state.rules.cancel = "";
    state.verify.cancelPendingId = "";
    state.verify.helperNotice = "";
    state.screen = "05b";
    emit();
    return true;
  }

  function selectCancelRule(rule) {
    if (state.screen !== "05b") return false;
    if (rule !== "instant" && rule !== "confirm") return false;
    state.rules.cancel = rule;
    emit();
    return true;
  }

  function applyCancelRule() {
    if (state.screen !== "05b" || !state.rules.cancel) return false;
    state.salonTab = "mine";
    state.verify.cancelPendingId = "";
    state.verify.helperNotice = "";
    state.screen = "05c";
    emit();
    return true;
  }

  function tapVerifyCancel(bookingId) {
    if (state.screen !== "05c" && state.screen !== "05c1" && state.screen !== "05c2") return false;
    if (state.screen === "05c2") {
      state.verify.helperNotice = "Bu adımı tamamladın; serbest denemede tüm randevuları düzenleyebilirsin.";
      emit();
      return false;
    }
    if (bookingId !== "ayse") {
      state.verify.helperNotice = "Şimdi Ayşe'nin iptal talebini deniyoruz; Ayşe satırındaki İptal et düğmesine dokun.";
      emit();
      return false;
    }
    state.verify.helperNotice = "";
    if (state.rules.cancel === "instant") {
      state.bookings = state.bookings.filter(item => item.id !== "ayse");
      state.verify.cancelPendingId = "";
      state.screen = "05c2";
      emit();
      return true;
    }
    if (state.rules.cancel === "confirm") {
      if (state.screen === "05c") {
        state.verify.cancelPendingId = "ayse";
        state.screen = "05c1";
        emit();
        return true;
      }
      if (state.screen === "05c1" && state.verify.cancelPendingId === "ayse") {
        state.bookings = state.bookings.filter(item => item.id !== "ayse");
        state.verify.cancelPendingId = "";
        state.screen = "05c2";
        emit();
        return true;
      }
    }
    return false;
  }

  function goFinal() {
    if (state.screen !== "05c2") return false;
    state.verify.helperNotice = "";
    state.screen = "06";
    emit();
    return true;
  }

  function openFreePlay() {
    if (state.screen !== "06") return false;
    const firstSvc = services()[0];
    state.freePick = {
      service: firstSvc.name,
      time: "",
      customer: "",
    };
    state.freeCancelPendingId = "";
    state.freeNotice = "";
    state.freeNoticeKind = "";
    state.salonTab = "book";
    state.screen = "06-free";
    emit();
    return true;
  }

  function backToFinal() {
    if (state.screen !== "06-free") return false;
    state.freeCancelPendingId = "";
    state.freeNotice = "";
    state.freeNoticeKind = "";
    state.screen = "06";
    emit();
    return true;
  }

  function isTimeBooked(time) {
    return state.bookings.some(item => item.time === time);
  }

  function visibleTimesForFreePlay() {
    if (state.rules.conflict === "hide") {
      return TIMES_DEFAULT.filter(t => !isTimeBooked(t));
    }
    return TIMES_DEFAULT.slice();
  }

  function pickFree(field, value) {
    if (state.screen !== "06-free") return false;
    if (field === "service") {
      const svc = findService(value);
      state.freePick.service = svc.name;
      state.freeNotice = "";
      state.freeNoticeKind = "";
      emit();
      return true;
    }
    if (field === "time") {
      if (TIMES_DEFAULT.indexOf(value) === -1) return false;
      if (isTimeBooked(value)) {
        state.freeNotice = value + " dolu görünüyor; başka bir saat seçebilirsin.";
        state.freeNoticeKind = "tradeoff";
        emit();
        return false;
      }
      state.freePick.time = value;
      state.freeNotice = "";
      state.freeNoticeKind = "";
      emit();
      return true;
    }
    if (field === "customer") {
      if (SAMPLE_NAMES.indexOf(value) === -1) return false;
      state.freePick.customer = value;
      state.freeNotice = "";
      state.freeNoticeKind = "";
      emit();
      return true;
    }
    return false;
  }

  function submitFreeBooking() {
    if (state.screen !== "06-free") return false;
    const fp = state.freePick;
    if (!fp.service || !fp.time || !fp.customer) return false;
    if (isTimeBooked(fp.time)) {
      state.freeNotice = fp.time + " dolu görünüyor; başka bir saat seçebilirsin.";
      state.freeNoticeKind = "tradeoff";
      emit();
      return false;
    }
    const svc = findService(fp.service);
    state.bookings.push({
      id: "free-" + state.nextBookingSeq++,
      time: fp.time,
      customer: fp.customer,
      service: svc.name,
      minutes: svc.minutes,
    });
    state.freeNotice = fp.customer + " için " + fp.time + " randevusu kaydedildi.";
    state.freeNoticeKind = "success";
    state.freePick.time = "";
    state.freePick.customer = "";
    state.freeCancelPendingId = "";
    state.salonTab = "mine";
    emit();
    return true;
  }

  function tapFreeCancel(bookingId) {
    if (state.screen !== "06-free") return false;
    const target = state.bookings.find(item => item.id === bookingId);
    if (!target) return false;
    if (state.rules.cancel === "instant") {
      state.bookings = state.bookings.filter(item => item.id !== bookingId);
      state.freeCancelPendingId = "";
      state.freeNotice = target.customer + " iptal edildi — " + target.time + " yeniden açık.";
      state.freeNoticeKind = "success";
      emit();
      return true;
    }
    if (state.rules.cancel === "confirm") {
      if (state.freeCancelPendingId !== bookingId) {
        state.freeCancelPendingId = bookingId;
        state.freeNotice = "Onay adımı aktif: " + target.time + " " + target.customer + " randevusu ikinci dokunuşla iptal edilir.";
        state.freeNoticeKind = "tradeoff";
        emit();
        return true;
      }
      state.bookings = state.bookings.filter(item => item.id !== bookingId);
      state.freeCancelPendingId = "";
      state.freeNotice = target.customer + " iptal edildi — " + target.time + " yeniden açık.";
      state.freeNoticeKind = "success";
      emit();
      return true;
    }
    return false;
  }

  function restart() {
    const fresh = createInitialState();
    Object.keys(fresh).forEach(key => {
      state[key] = fresh[key];
    });
    emit();
    return true;
  }

  function activeConflictDisplayRule() {
    if (state.screen === "04c2" && state.verify.comparePreview) {
      return oppositeConflictRule(state.rules.conflict);
    }
    return state.rules.conflict;
  }

  return {
    state,
    services,
    progressInfo,
    start,
    setSalonName,
    setQuickName,
    toggleExtraService,
    setColor,
    buildFirstVersion,
    setTab,
    pickFirst,
    submitFirstBooking,
    openToCustomers,
    inspectConflict,
    selectConflictRule,
    applyConflictRule,
    tapConflictVerifySlot,
    toggleComparePreview,
    nextScenario,
    inspectCancel,
    selectCancelRule,
    applyCancelRule,
    tapVerifyCancel,
    goFinal,
    openFreePlay,
    backToFinal,
    isTimeBooked,
    visibleTimesForFreePlay,
    pickFree,
    submitFreeBooking,
    tapFreeCancel,
    restart,
    activeConflictDisplayRule,
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    APP_VERSION,
    SETTLE_MS,
    NAME_LIMIT,
    NAME_MIN,
    COLORS,
    BASE_SERVICES,
    EXTRA_SERVICES,
    TIMES_DEFAULT,
    SAMPLE_NAMES,
    QUICK_NAMES,
    PROGRESS_MAP,
    CONFLICT_RULES,
    CANCEL_RULES,
    hasOwn,
    keepLastWords,
    fold,
    normalizeSpaces,
    timeSuffix,
    altTimeFor,
    oppositeConflictRule,
    validateSalonName,
    getServicesForSalon,
    formatServicesSummary,
    aiInstructionText,
    bookingDisabledReason,
    shareMessage,
    createGame,
  };
}

function mountApp(doc) {
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const app = byId("app");
  const cover = byId("cover");
  const stage = byId("stage");
  if (!app || !cover || !stage) return;

  let settleTimer = null;
  let game = null;
  let lastScreen = "01";
  let sharePending = false;
  let shareMode = win && win.isSecureContext && win.navigator && typeof win.navigator.share === "function" ? "share" : "copy";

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

  app.addEventListener("mousedown", event => {
    const field = event.target && event.target.closest && event.target.closest("input, textarea");
    if (event.detail > 1 && !field) event.preventDefault();
  });

  function syncKeyboardState() {
    const vv = win && win.visualViewport;
    const h = vv ? vv.height : (win ? win.innerHeight : 800);
    const active = doc.activeElement;
    const inputFocused = !!(active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA"));
    const compactHeight = h <= 520 || (inputFocused && vv && win.innerHeight && vv.height < win.innerHeight * 0.72);
    if (compactHeight) app.dataset.keyboard = "open";
    else delete app.dataset.keyboard;
  }

  if (win && win.visualViewport) {
    win.visualViewport.addEventListener("resize", syncKeyboardState);
  }
  if (win) {
    win.addEventListener("resize", syncKeyboardState);
  }
  doc.addEventListener("focusin", syncKeyboardState);
  doc.addEventListener("focusout", () => {
    if (win) win.setTimeout(syncKeyboardState, 60);
  });

  function el(tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = keepLastWords(text);
    return node;
  }

  function rawEl(tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function svgIcon(id, size, className) {
    const wrap = el("span", className);
    wrap.setAttribute("aria-hidden", "true");
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    const use = doc.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + id);
    svg.append(use);
    wrap.append(svg);
    return wrap;
  }

  function setButtonLabel(btn, label, withArrow) {
    btn.replaceChildren();
    btn.append(rawEl("span", "", label));
    if (withArrow) btn.append(svgIcon("icon-arrow", 20, "btn-icon"));
  }

  function makeHead(title, versionText, isFresh) {
    const head = el("div", "salon-head");
    head.append(
      rawEl("span", "salon-name" + (isFresh ? " is-fresh" : ""), title),
      rawEl("span", "head-tag", versionText)
    );
    return head;
  }

  function makeTabs(activeTab) {
    const tabs = el("div", "salon-tabs");
    tabs.setAttribute("role", "tablist");
    [["book", "Randevu al"], ["mine", "Randevular"]].forEach(([id, label]) => {
      const btn = rawEl("button", "", label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", activeTab === id ? "true" : "false");
      btn.dataset.tab = id;
      tabs.append(btn);
    });
    return tabs;
  }

  function makeNotice(text, variant, iconId) {
    const p = el("p", "phone-notice" + (variant ? " " + variant : ""));
    if (iconId) p.append(svgIcon(iconId, 18, "phone-notice-icon"));
    p.append(el("span", "", text));
    return p;
  }

  function sortedBookings(bookings) {
    return bookings.slice().sort((a, b) => String(a.time).localeCompare(String(b.time)));
  }

  function renderSetupPhone(root, s, versionText) {
    const list = game.services();
    const ready = s.screen === "02b" && !!s.salon.name;
    root.append(makeHead(ready ? s.salon.name : "Randevu Uygulaması", versionText, s.nameFresh));
    const body = el("div", "salon-body" + (list.length >= 3 ? " is-dense-preview" : ""));
    const svcWrap = el("div", "preview-svc-list" + (list.length >= 3 ? " is-two-col" : ""));
    list.forEach(svc => {
      const row = el("div", "svc is-preview-svc");
      const label = el("span", "svc-label");
      label.append(rawEl("span", "", svc.name));
      row.append(label, rawEl("span", "mins", svc.minutes + " dk"));
      svcWrap.append(row);
    });
    body.append(svcWrap);

    const slotsWrap = el("div", "preview-slots-wrap");
    slotsWrap.append(rawEl("p", "salon-label", "Yarın için saat"));
    const grid = el("div", "slot-grid is-preview-grid");
    TIMES_DEFAULT.forEach(time => {
      grid.append(rawEl("div", "slot is-preview-slot", time));
    });
    slotsWrap.append(grid);
    body.append(slotsWrap);

    const goPreview = rawEl("div", "salon-go-preview" + (ready ? " is-active" : ""), "Randevuyu al");
    goPreview.setAttribute("aria-hidden", "true");
    body.append(goPreview);
    root.append(body);
  }

  function renderFirstBookPhone(root, s, versionText) {
    const list = game.services();
    root.append(makeHead(s.salon.name, versionText, false));
    root.append(makeTabs(s.salonTab));
    const body = el("div", "salon-body");

    if (s.salonTab === "mine") {
      body.append(rawEl("p", "salon-label", "Henüz randevu yok."));
      root.append(body);
      return;
    }

    body.append(rawEl("p", "salon-label", "İşlem"));
    const svcWrap = el("div", "svc-list" + (list.length >= 3 ? " is-two-col" : ""));
    list.forEach(svc => {
      const on = s.firstBooking.service === svc.name;
      const btn = el("button", "svc" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.pickService = svc.name;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      const label = el("span", "svc-label");
      if (on) label.append(svgIcon("icon-check", 20, "svc-check"));
      label.append(rawEl("span", "", svc.name));
      btn.append(label, rawEl("span", "mins", svc.minutes + " dk"));
      svcWrap.append(btn);
    });
    body.append(svcWrap);

    body.append(rawEl("p", "salon-label", "Yarın için saat"));
    const slotGrid = el("div", "slot-grid");
    TIMES_DEFAULT.forEach(time => {
      const on = s.firstBooking.time === time;
      const btn = el("button", "slot" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.pickTime = time;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) btn.append(svgIcon("icon-check", 16, "choice-check"));
      btn.append(rawEl("span", "", time));
      slotGrid.append(btn);
    });
    body.append(slotGrid);

    body.append(rawEl("p", "salon-label", "Müşteri"));
    const nameGrid = el("div", "name-grid");
    SAMPLE_NAMES.forEach(name => {
      const on = s.firstBooking.customer === name;
      const btn = el("button", "name-chip" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.pickCustomer = name;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) btn.append(svgIcon("icon-check", 16, "choice-check"));
      btn.append(rawEl("span", "", name));
      nameGrid.append(btn);
    });
    body.append(nameGrid);

    const bottom = el("div", "phone-bottom");
    const reason = bookingDisabledReason(s.firstBooking);
    if (reason) {
      bottom.append(el("p", "phone-hint", reason));
    }
    const goBtn = rawEl("button", "salon-go", "Randevuyu al");
    goBtn.type = "button";
    goBtn.dataset.action = "submit-first";
    goBtn.disabled = !!reason;
    if (!reason) goBtn.setAttribute("data-primary", "");
    bottom.append(goBtn);
    body.append(bottom);
    root.append(body);
  }

  function renderFirstBookedPhone(root, s, versionText) {
    root.append(makeHead(s.salon.name, versionText, false));
    root.append(makeTabs(s.salonTab));
    const body = el("div", "salon-body");

    if (s.salonTab === "book") {
      const summary = el("div", "pick-summary");
      summary.append(
        rawEl("span", "", s.firstBooking.service),
        rawEl("span", "mins", s.firstBooking.minutes + " dk")
      );
      body.append(summary);
      body.append(rawEl("p", "salon-label", "Yarın için saat"));
      const slotGrid = el("div", "slot-grid is-preview-grid");
      TIMES_DEFAULT.forEach(time => {
        const picked = time === s.firstBooking.time;
        const cell = el("div", "slot is-preview-slot" + (picked ? " is-on" : ""));
        if (picked) cell.append(svgIcon("icon-check", 16, "choice-check"));
        cell.append(rawEl("span", "", time));
        slotGrid.append(cell);
      });
      body.append(slotGrid);
      body.append(makeNotice("İlk randevu " + s.firstBooking.customer + " adına kaydedildi.", "is-success", "icon-check"));
      root.append(body);
      return;
    }

    body.append(rawEl("p", "salon-label", "Yarın"));
    const fb = s.firstBooking;
    const row = el("div", "book-row");
    row.append(rawEl("span", "book-time", fb.time));
    const info = el("div", "book-info");
    info.append(
      rawEl("span", "book-customer", fb.customer),
      rawEl("span", "book-service", fb.service + " · " + fb.minutes + " dk")
    );
    const savedBadge = el("span", "book-saved-badge");
    savedBadge.append(svgIcon("icon-check", 16, "choice-check"), rawEl("span", "", "Kaydedildi"));
    row.append(info, savedBadge);
    body.append(row);

    body.append(makeNotice("İlk randevu kaydedildi. Temel akış çalışıyor.", "is-success", "icon-check"));

    const openTimes = TIMES_DEFAULT.filter(t => t !== fb.time);
    const nextBox = el("div", "phone-next-step");
    nextBox.append(
      rawEl("p", "phone-next-label", "Sıradaki adım"),
      el("p", "phone-next-text", 'Aşağıdan "Müşterilere aç"a dokununca uygulamayı gerçek müşteriler deneyecek.'),
      rawEl("p", "phone-next-times", "Açık kalan " + openTimes.length + " saat: " + openTimes.join(" · "))
    );
    body.append(nextBox);
    root.append(body);
  }

  function renderConflictInspectPhone(root, s, versionText) {
    root.append(makeHead(s.salon.name, versionText, false));
    root.append(makeTabs(s.salonTab));
    const body = el("div", "salon-body");

    if (s.salonTab === "book") {
      const summary = el("div", "pick-summary");
      summary.append(
        rawEl("span", "", s.firstBooking.service),
        rawEl("span", "mins", s.firstBooking.minutes + " dk")
      );
      body.append(summary);
      body.append(rawEl("p", "salon-label", "Yarın için saat"));
      const grid = el("div", "slot-grid is-preview-grid");
      TIMES_DEFAULT.forEach(time => {
        grid.append(rawEl("div", "slot is-preview-slot", time));
      });
      body.append(grid);
      body.append(el("p", "phone-banner", s.firstBooking.time + " dolu olmasına rağmen listede açık görünüyor."));
      root.append(body);
      return;
    }

    body.append(rawEl("p", "salon-label", "Yarın"));
    const fb = s.firstBooking;
    [fb.customer, "Zeynep"].forEach(cust => {
      const row = el("div", "book-row");
      const timeWrap = el("span", "book-time is-conflict");
      timeWrap.append(svgIcon("icon-clock", 16, "book-time-icon"), rawEl("span", "", fb.time));
      const info = el("div", "book-info");
      info.append(rawEl("span", "book-customer", cust), rawEl("span", "book-service", fb.service));
      row.append(timeWrap, info);
      body.append(row);
    });
    body.append(el("p", "phone-banner", "Aynı saatte 2 randevu görünüyor."));
    root.append(body);
  }

  function renderConflictVerifyPhone(root, s, versionText) {
    const fb = s.firstBooking;
    const isResult = s.screen === "04c2";
    const displayRule = game.activeConflictDisplayRule();
    const pickedAlt = s.verify.conflictPickedTime || altTimeFor(fb.time);

    root.append(makeHead(s.salon.name, versionText, false));
    root.append(makeTabs(s.salonTab));
    const body = el("div", "salon-body");

    if (s.salonTab === "mine") {
      body.append(rawEl("p", "salon-label", "Yarın"));
      sortedBookings(s.bookings).forEach(item => {
        const row = el("div", "book-row");
        row.append(rawEl("span", "book-time", item.time));
        const info = el("div", "book-info");
        info.append(rawEl("span", "book-customer", item.customer), rawEl("span", "book-service", item.service));
        row.append(info);
        body.append(row);
      });
      root.append(body);
      return;
    }

    const summary = el("div", "pick-summary");
    summary.append(rawEl("span", "", fb.service), rawEl("span", "mins", fb.minutes + " dk"));
    body.append(summary);

    body.append(rawEl("p", "salon-label", "Yarın için saat"));
    const grid = el("div", "slot-grid" + (isResult ? " is-result-grid" : ""));
    const shownTimes = displayRule === "hide"
      ? TIMES_DEFAULT.filter(t => t !== fb.time)
      : TIMES_DEFAULT.slice();

    shownTimes.forEach(time => {
      const isBusy = displayRule === "lock" && time === fb.time;
      const isPickedOn = isResult && displayRule === "hide" && time === pickedAlt;
      const cls = "slot"
        + (isResult ? " is-preview-slot" : "")
        + (isBusy ? " is-busy" : "")
        + (isBusy && isResult ? " is-checked" : "")
        + (isPickedOn ? " is-on" : "");
      const cell = el(isResult ? "div" : "button", cls);
      if (!isResult) cell.type = "button";
      cell.dataset.verifySlot = time;
      if (isPickedOn) cell.append(svgIcon("icon-check", 16, "choice-check"));
      cell.append(rawEl("span", "", isBusy ? time + " Dolu" : time));
      grid.append(cell);
    });
    body.append(grid);

    if (!isResult && s.verify.helperNotice) {
      body.append(makeNotice(s.verify.helperNotice, "is-tradeoff", ""));
    }

    if (isResult) {
      if (displayRule === "lock") {
        body.append(makeNotice(
          "Zeynep: “" + fb.time + " dolu görünüyordu, ben de " + timeSuffix(pickedAlt, "accusative") + " seçtim.”",
          "is-success is-quote",
          ""
        ));
      } else {
        body.append(makeNotice(
          "Zeynep: “" + fb.time + " listede yoktu, o saatte kapalı mısınız? Şimdilik " + timeSuffix(pickedAlt, "accusative") + " seçtim.”",
          "is-tradeoff",
          ""
        ));
      }
    }

    root.append(body);
  }

  function renderCancelPhone(root, s, versionText) {
    root.append(makeHead(s.salon.name, versionText, false));
    root.append(makeTabs(s.salonTab));
    const body = el("div", "salon-body");

    if (s.salonTab === "book") {
      const summary = el("div", "pick-summary");
      summary.append(rawEl("span", "", s.firstBooking.service), rawEl("span", "mins", s.firstBooking.minutes + " dk"));
      body.append(summary);
      body.append(rawEl("p", "salon-label", "Yarın için saat"));
      const grid = el("div", "slot-grid is-preview-grid");
      const list = s.rules.conflict === "hide"
        ? TIMES_DEFAULT.filter(t => !game.isTimeBooked(t))
        : TIMES_DEFAULT.slice();
      list.forEach(time => {
        const busy = game.isTimeBooked(time);
        const reopened = s.screen === "05c2" && time === s.cancelTime && !busy;
        const cell = el("div", "slot is-preview-slot" + (busy ? " is-busy" : "") + (reopened ? " is-on" : ""));
        if (reopened) cell.append(svgIcon("icon-check", 16, "choice-check"));
        cell.append(rawEl("span", "", busy ? time + " Dolu" : time));
        grid.append(cell);
      });
      body.append(grid);
      if (s.screen === "05c2") {
        body.append(makeNotice(s.cancelTime + " yeniden açık; yeni müşteri seçebilir.", "is-success", "icon-check"));
      }
      root.append(body);
      return;
    }

    body.append(rawEl("p", "salon-label", "Yarın"));
    const showCancelButtons = s.screen === "05c" || s.screen === "05c1" || s.screen === "05c2";
    sortedBookings(s.bookings).forEach(item => {
      const confirming = s.screen === "05c1" && s.verify.cancelPendingId === item.id;
      const row = el("div", "book-row" + (confirming ? " is-confirming" : ""));
      row.append(rawEl("span", "book-time", item.time));
      const info = el("div", "book-info");
      info.append(rawEl("span", "book-customer", item.customer), rawEl("span", "book-service", item.service));
      row.append(info);
      if (showCancelButtons) {
        const btn = el("button", "btn-cancel" + (confirming ? " is-confirm" : ""));
        btn.type = "button";
        btn.dataset.verifyCancel = item.id;
        if (confirming) {
          btn.append(svgIcon("icon-check", 16, "choice-check"), rawEl("span", "", "Onayla"));
        } else {
          btn.textContent = "İptal et";
        }
        row.append(btn);
      }
      body.append(row);
    });

    if (s.screen === "05c1") {
      body.append(makeNotice(
        "Onay adımı aktif: " + s.cancelTime + " Ayşe randevusu ikinci dokunuşla iptal edilir.",
        "is-tradeoff",
        ""
      ));
    } else if (s.screen === "05c2") {
      body.append(makeNotice(
        "Ayşe iptal edildi — " + s.cancelTime + " artık yeniden açık.",
        "is-success",
        "icon-check"
      ));
      if (s.verify.helperNotice) {
        body.append(makeNotice(s.verify.helperNotice, "is-tradeoff", ""));
      }
    } else if (s.verify.helperNotice) {
      body.append(makeNotice(s.verify.helperNotice, "is-tradeoff", ""));
    }

    root.append(body);
  }

  function renderFinalPhone(root, s, versionText) {
    const list = game.services();
    root.append(makeHead(s.salon.name, versionText, false));
    const body = el("div", "share-body");

    const svcSection = el("div", "final-section");
    svcSection.append(rawEl("h2", "final-heading", "Hizmetlerin"));
    const svcList = el("ul", "share-services" + (list.length >= 3 ? " is-two-col" : ""));
    list.forEach(svc => {
      const li = el("li");
      li.append(rawEl("span", "", svc.name), rawEl("span", "mins", svc.minutes + " dk"));
      svcList.append(li);
    });
    svcSection.append(svcList);
    body.append(svcSection);

    const ruleSection = el("div", "final-section");
    ruleSection.append(rawEl("h2", "final-heading", "Seçtiğin kurallar"));
    const ruleList = el("ul", "final-rules");
    const cRule = CONFLICT_RULES.find(r => r.id === s.rules.conflict) || CONFLICT_RULES[0];
    const xRule = CANCEL_RULES.find(r => r.id === s.rules.cancel) || CANCEL_RULES[0];
    [cRule.summary, xRule.summary].forEach(summary => {
      const li = el("li");
      li.append(svgIcon("icon-check", 20, "svc-check"), el("span", "", summary));
      ruleList.append(li);
    });
    ruleSection.append(ruleList);
    body.append(ruleSection);

    const takeaway = el("div", "takeaway-box");
    takeaway.append(
      rawEl("p", "takeaway-label", "Aklında kalsın"),
      el("p", "takeaway-text", "AI ilk çalışan ekranı dakikalar içinde kurar; onu gerçek bir uygulamaya dönüştüren, müşteriyle çıkan eksik kuralları adım adım tamamlamaktır.")
    );
    body.append(takeaway);
    root.append(body);
  }

  function renderFreePlayPhone(root, s, versionText) {
    const list = game.services();
    root.append(makeHead(s.salon.name, versionText, false));
    root.append(makeTabs(s.salonTab));
    const body = el("div", "salon-body");

    if (s.salonTab === "mine") {
      body.append(rawEl("p", "salon-label", "Yarın"));
      if (!s.bookings.length) {
        body.append(el("p", "phone-notice", "Henüz randevu yok. Randevu al sekmesinden yeni randevu ekleyebilirsin."));
      } else {
        sortedBookings(s.bookings).forEach(item => {
          const confirming = s.rules.cancel === "confirm" && s.freeCancelPendingId === item.id;
          const row = el("div", "book-row" + (confirming ? " is-confirming" : ""));
          row.append(rawEl("span", "book-time", item.time));
          const info = el("div", "book-info");
          info.append(rawEl("span", "book-customer", item.customer), rawEl("span", "book-service", item.service));
          row.append(info);
          const btn = el("button", "btn-cancel" + (confirming ? " is-confirm" : ""));
          btn.type = "button";
          btn.dataset.freeCancel = item.id;
          if (confirming) {
            btn.append(svgIcon("icon-check", 16, "choice-check"), rawEl("span", "", "Onayla"));
          } else {
            btn.textContent = "İptal et";
          }
          row.append(btn);
          body.append(row);
        });
      }
      if (s.freeNotice) {
        body.append(makeNotice(
          s.freeNotice,
          s.freeNoticeKind === "success" ? "is-success" : (s.freeNoticeKind === "tradeoff" ? "is-tradeoff" : ""),
          s.freeNoticeKind === "success" ? "icon-check" : ""
        ));
      }
      root.append(body);
      return;
    }

    body.append(rawEl("p", "salon-label", "İşlem"));
    const svcWrap = el("div", "svc-list" + (list.length >= 3 ? " is-two-col" : ""));
    list.forEach(svc => {
      const on = s.freePick.service === svc.name;
      const btn = el("button", "svc" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.freeService = svc.name;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      const label = el("span", "svc-label");
      if (on) label.append(svgIcon("icon-check", 20, "svc-check"));
      label.append(rawEl("span", "", svc.name));
      btn.append(label, rawEl("span", "mins", svc.minutes + " dk"));
      svcWrap.append(btn);
    });
    body.append(svcWrap);

    body.append(rawEl("p", "salon-label", "Yarın için saat"));
    const visibleTimes = game.visibleTimesForFreePlay();
    if (!visibleTimes.length) {
      body.append(makeNotice("Tüm saatler dolu. Randevular sekmesinden birini iptal ederek saat açabilirsin.", "is-tradeoff", ""));
    } else {
      const slotGrid = el("div", "slot-grid");
      visibleTimes.forEach(time => {
        const busy = game.isTimeBooked(time);
        const on = !busy && s.freePick.time === time;
        const btn = el("button", "slot" + (on ? " is-on" : "") + (busy ? " is-busy" : ""));
        btn.type = "button";
        btn.dataset.freeTime = time;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) btn.append(svgIcon("icon-check", 16, "choice-check"));
        btn.append(rawEl("span", "", busy ? time + " Dolu" : time));
        slotGrid.append(btn);
      });
      body.append(slotGrid);
    }

    if (s.freeNotice) {
      body.append(makeNotice(
        s.freeNotice,
        s.freeNoticeKind === "success" ? "is-success" : (s.freeNoticeKind === "tradeoff" ? "is-tradeoff" : ""),
        s.freeNoticeKind === "success" ? "icon-check" : ""
      ));
    }

    body.append(rawEl("p", "salon-label", "Müşteri"));
    const nameGrid = el("div", "name-grid");
    SAMPLE_NAMES.forEach(name => {
      const on = s.freePick.customer === name;
      const btn = el("button", "name-chip" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.freeCustomer = name;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) btn.append(svgIcon("icon-check", 16, "choice-check"));
      btn.append(rawEl("span", "", name));
      nameGrid.append(btn);
    });
    body.append(nameGrid);

    const bottom = el("div", "phone-bottom");
    const reason = bookingDisabledReason(s.freePick);
    if (reason) bottom.append(el("p", "phone-hint", reason));
    const goBtn = rawEl("button", "salon-go", "Randevuyu al");
    goBtn.type = "button";
    goBtn.dataset.action = "submit-free";
    goBtn.disabled = !!reason;
    bottom.append(goBtn);
    body.append(bottom);
    root.append(body);
  }

  function renderRuleButtons(rules, selectedId, dataKey) {
    const host = byId("rule-list");
    host.replaceChildren();
    rules.forEach(rule => {
      const on = selectedId === rule.id;
      const btn = el("button", "rule-btn" + (on ? " is-selected" : ""));
      btn.type = "button";
      btn.dataset[dataKey] = rule.id;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) btn.append(svgIcon("icon-check", 18, "svc-check"));
      btn.append(el("span", "", rule.label));
      host.append(btn);
    });
  }

  function syncSetupControls(s) {
    const input = byId("salon-name-input");
    if (input.value !== s.salon.rawName) input.value = s.salon.rawName;
    if (s.salon.nameError) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");

    stage.querySelectorAll("[data-quick-name]").forEach(btn => {
      const on = s.salon.name === btn.dataset.quickName;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    stage.querySelectorAll("[data-extra]").forEach(btn => {
      const on = !!s.salon.extras[btn.dataset.extra];
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });

    stage.querySelectorAll("[data-color]").forEach(btn => {
      const on = s.salon.color === btn.dataset.color;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function resetShareFeedback() {
    const box = byId("share-feedback");
    const status = byId("share-status");
    box.hidden = true;
    status.textContent = "";
    const oldField = box.querySelector("textarea");
    if (oldField) oldField.remove();
  }

  function draw() {
    const s = game.state;
    const screen = s.screen;
    const screenChanged = screen !== lastScreen;
    lastScreen = screen;

    const onCover = screen === "01";
    const onLock = screen === "04a" || screen === "05a";
    const prog = game.progressInfo();

    cover.hidden = !onCover;
    stage.hidden = onCover;
    app.dataset.mode = onCover ? "cover" : (onLock ? "lock" : "game");
    app.dataset.screen = screen;
    doc.body.classList.toggle("is-cover", onCover);
    doc.body.classList.toggle("is-lock", onLock);

    const theme = doc.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", onCover ? "#FFDA4A" : (onLock ? "#17191F" : "#F4F5F7"));

    if (onCover) {
      resetShareFeedback();
      if (screenChanged) byId("cover-title").focus({ preventScroll: true });
      return;
    }

    stage.dataset.phase = onLock ? "feedback" : "play";
    stage.dataset.screen = screen;
    stage.classList.toggle("no-drawer", screen === "03a");

    byId("progress").setAttribute("aria-valuenow", String(prog.pct));
    byId("progress-fill").style.transform = "scaleX(" + (prog.pct / 100) + ")";
    byId("step-label").textContent = prog.label;

    const titleEl = byId("guide-title");
    const subEl = byId("guide-sub");
    const aiBand = byId("ai-band");
    const feedbackCard = byId("feedback-card");
    const salonFrame = byId("salon-frame");
    const salonApp = byId("salon-app");
    const drawer = byId("drawer");
    const setupTools = byId("setup-tools");
    const ruleTools = byId("rule-tools");
    const reasonEl = byId("reason-line");
    const confirmEl = byId("confirm-line");
    const confirmText = byId("confirm-text");
    const primaryBtn = byId("primary-btn");
    const compareBtn = byId("compare-btn");
    const finalActions = byId("final-actions");

    subEl.hidden = true;
    aiBand.hidden = true;
    aiBand.classList.remove("is-ready");
    feedbackCard.hidden = !onLock;
    salonFrame.hidden = onLock;
    salonFrame.dataset.salonColor = s.salon.color;
    byId("lock-phone").dataset.salonColor = s.salon.color;

    drawer.hidden = screen === "03a";
    drawer.className = "drawer";
    setupTools.hidden = true;
    ruleTools.hidden = true;
    reasonEl.hidden = true;
    reasonEl.classList.remove("is-error");
    confirmEl.hidden = true;
    primaryBtn.hidden = true;
    primaryBtn.disabled = false;
    primaryBtn.className = "btn btn-action";
    compareBtn.hidden = true;
    finalActions.hidden = true;
    if (screen !== "06") resetShareFeedback();

    const fb = s.firstBooking;

    if (screen === "02a" || screen === "02b") {
      const ready = screen === "02b";
      titleEl.textContent = keepLastWords(ready ? "AI talimatın hazır." : "AI'a salonunu tarif et.");
      aiBand.hidden = false;
      aiBand.classList.toggle("is-ready", ready);
      aiBand.textContent = aiInstructionText(s.salon);

      salonApp.replaceChildren();
      renderSetupPhone(salonApp, s, prog.version);

      drawer.classList.add("is-setup");
      setupTools.hidden = false;
      syncSetupControls(s);

      if (ready) {
        confirmEl.hidden = false;
        confirmText.textContent = s.salon.name + " v1 kurulmaya hazır.";
      } else {
        reasonEl.hidden = false;
        reasonEl.textContent = s.salon.nameReason;
        if (s.salon.nameError) reasonEl.classList.add("is-error");
      }

      primaryBtn.hidden = false;
      primaryBtn.disabled = !ready;
      setButtonLabel(primaryBtn, "AI ile ilk sürümü kur", false);
    } else if (screen === "03a") {
      titleEl.textContent = keepLastWords("Müşteri gibi ilk randevunu al.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("AI ilk sürümü kurdu. Müşterin linki açınca bunu görür; saat ve müşteri seçip dene.");
      salonApp.replaceChildren();
      renderFirstBookPhone(salonApp, s, prog.version);
    } else if (screen === "03b") {
      titleEl.textContent = keepLastWords("İlk sürüm çalışıyor.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("İlk randevu sorunsuz kaydedildi. Şimdi uygulamayı gerçek müşterilere açalım.");
      salonApp.replaceChildren();
      renderFirstBookedPhone(salonApp, s, prog.version);

      confirmEl.hidden = false;
      confirmText.textContent = fb.customer + " için " + fb.time + " randevusu alındı.";
      primaryBtn.hidden = false;
      setButtonLabel(primaryBtn, "Müşterilere aç", true);
    } else if (screen === "04a") {
      titleEl.textContent = keepLastWords("İlk sürümde eksik bir kural çıktı.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("Hata yapmadın; ilk sürüm henüz aynı saate tek kişi kuralını bilmiyor.");
      byId("lock-app-name").textContent = s.salon.name;
      byId("lock-version").textContent = prog.version;
      byId("feedback-from").textContent = "Zeynep · " + s.salon.name;
      byId("feedback-text").textContent = timeSuffix(fb.time, "dative") + " randevu aldım ama az önce " + fb.customer + " de aynı saatte olduğunu yazdı.";

      primaryBtn.hidden = false;
      setButtonLabel(primaryBtn, "Uygulamayı incele", false);
    } else if (screen === "04b") {
      titleEl.textContent = keepLastWords(timeSuffix(fb.time, "dative") + " iki kişi yazılmış.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("İlk sürüm dolu saatleri kapatmıyor. AI'a hangi yaklaşımı uygulamasını söylersin?");
      salonApp.replaceChildren();
      renderConflictInspectPhone(salonApp, s, prog.version);

      ruleTools.hidden = false;
      renderRuleButtons(CONFLICT_RULES, s.rules.conflict, "ruleConflict");
      if (!s.rules.conflict) {
        reasonEl.hidden = false;
        reasonEl.textContent = "Devam etmek için yukarıdan bir yaklaşım seç.";
      } else {
        confirmEl.hidden = false;
        confirmText.textContent = "Yaklaşım seçildi. AI ile v2'ye uygulayabilirsin.";
      }
      primaryBtn.hidden = false;
      primaryBtn.disabled = !s.rules.conflict;
      setButtonLabel(primaryBtn, "AI ile uygula", false);
    } else if (screen === "04c") {
      titleEl.textContent = keepLastWords("Kural v2'ye eklendi, farkı dene.");
      subEl.hidden = false;
      if (s.rules.conflict === "lock") {
        subEl.textContent = keepLastWords(fb.time + " artık kilitli. Telefonda " + timeSuffix(fb.time, "dative") + " dokunup müşterinin ne gördüğüne bak.");
        reasonEl.textContent = "Devam etmek için " + fb.time + " Dolu kutusuna dokun.";
      } else {
        subEl.textContent = keepLastWords(fb.time + " listeden kaldırıldı. Telefonda boş bir saate (ör. " + altTimeFor(fb.time) + ") dokunup müşterinin tepkisini gör.");
        reasonEl.textContent = "Devam etmek için boş bir saate dokun.";
      }
      salonApp.replaceChildren();
      renderConflictVerifyPhone(salonApp, s, prog.version);

      reasonEl.hidden = false;
      primaryBtn.hidden = false;
      primaryBtn.disabled = true;
      setButtonLabel(primaryBtn, "Sonraki müşteri senaryosu", false);
    } else if (screen === "04c2") {
      const displayRule = game.activeConflictDisplayRule();
      if (displayRule === "lock") {
        titleEl.textContent = keepLastWords("Çakışma kapandı, saat açıkça dolu.");
        subEl.hidden = false;
        subEl.textContent = keepLastWords("Müşteri " + timeSuffix(fb.time, "genitive") + " dolu olduğunu tek bakışta anladı; liste biraz daha yoğun ama belirsizlik yok.");
      } else {
        titleEl.textContent = keepLastWords("Çakışma kapandı, ama bir soru doğdu.");
        subEl.hidden = false;
        subEl.textContent = keepLastWords("Liste sadeleşti, ancak müşteri " + timeSuffix(fb.time, "genitive") + " dolu mu yoksa kapalı mı olduğunu anlayamadı.");
      }
      salonApp.replaceChildren();
      renderConflictVerifyPhone(salonApp, s, prog.version);

      drawer.classList.add("is-compact");
      confirmEl.hidden = false;
      confirmText.textContent = s.verify.comparePreview
        ? "Karşılaştırma görünümü: diğer kural böyle çalışırdı. Seçimin değişmedi."
        : "İki yaklaşım da çakışmayı önler; fark müşteri netliğindedir.";

      primaryBtn.hidden = false;
      setButtonLabel(primaryBtn, "Sonraki müşteri senaryosu", true);

      compareBtn.hidden = false;
      compareBtn.setAttribute("aria-pressed", s.verify.comparePreview ? "true" : "false");
      if (!s.verify.comparePreview) {
        compareBtn.textContent = s.rules.conflict === "lock" ? "Gizleyince ne olurdu?" : "Kilitleyince ne olurdu?";
      } else {
        compareBtn.textContent = s.rules.conflict === "lock" ? "Seçimine dön (Kilitle)" : "Seçimine dön (Gizle)";
      }
    } else if (screen === "05a") {
      titleEl.textContent = keepLastWords("Müşteri iptal etmek istiyor.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords(
        s.rules.conflict === "hide"
          ? "Dolu saatleri gizledin ama iptal akışı ve saatin yeniden açılması henüz tanımlı değil."
          : "Dolu saatleri kilitledin ama iptal akışı ve saatin yeniden açılması henüz tanımlı değil."
      );
      byId("lock-app-name").textContent = s.salon.name;
      byId("lock-version").textContent = prog.version;
      byId("feedback-from").textContent = "Ayşe · " + s.salon.name;
      byId("feedback-text").textContent = s.cancelTime + " randevumdan vazgeçtim. İptal edemedim, saat de başkasına açılmıyor.";

      primaryBtn.hidden = false;
      setButtonLabel(primaryBtn, "Uygulamayı incele", false);
    } else if (screen === "05b") {
      titleEl.textContent = keepLastWords("İptal edilince saat yeniden açılmalı.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("Randevu listesine iptal ekle ve boşalan saati otomatik aç. AI nasıl uygulasın?");
      salonApp.replaceChildren();
      renderCancelPhone(salonApp, s, prog.version);

      ruleTools.hidden = false;
      renderRuleButtons(CANCEL_RULES, s.rules.cancel, "ruleCancel");
      if (!s.rules.cancel) {
        reasonEl.hidden = false;
        reasonEl.textContent = "Devam etmek için yukarıdan bir iptal kuralı seç.";
      } else {
        confirmEl.hidden = false;
        confirmText.textContent = "İptal kuralı seçildi. AI ile v3'e uygulayabilirsin.";
      }
      primaryBtn.hidden = false;
      primaryBtn.disabled = !s.rules.cancel;
      setButtonLabel(primaryBtn, "AI ile uygula", false);
    } else if (screen === "05c" || screen === "05c1") {
      titleEl.textContent = keepLastWords("İptali dene, " + timeSuffix(s.cancelTime, "genitive") + " açıldığını gör.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords(
        screen === "05c1"
          ? "Onay adımı yanlış iptali önler; Ayşe'nin iptalini tamamlamak için Onayla'ya bas."
          : "Ayşe'nin yanındaki İptal et düğmesine dokun."
      );
      salonApp.replaceChildren();
      renderCancelPhone(salonApp, s, prog.version);

      reasonEl.hidden = false;
      reasonEl.textContent = screen === "05c1"
        ? "Devam etmek için Ayşe'nin yanındaki Onayla düğmesine dokun."
        : "Devam etmek için Ayşe'nin randevusunu iptal et.";
      primaryBtn.hidden = false;
      primaryBtn.disabled = true;
      setButtonLabel(primaryBtn, "Bölüm 1 özetini gör", false);
    } else if (screen === "05c2") {
      titleEl.textContent = keepLastWords(s.cancelTime + " yeniden açıldı.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords(
        s.rules.cancel === "confirm"
          ? "Bir adım uzadı, ama müşterinin yanlışlıkla randevu silmesini engelledi."
          : "Tek tık en hızlı yol; ancak dalgın bir dokunuşta yanlış iptal riski taşır."
      );
      salonApp.replaceChildren();
      renderCancelPhone(salonApp, s, prog.version);

      confirmEl.hidden = false;
      confirmText.textContent = "İptal ve boş saat kuralı v3'te birbirine bağlandı.";
      primaryBtn.hidden = false;
      setButtonLabel(primaryBtn, "Bölüm 1 özetini gör", true);
    } else if (screen === "06") {
      titleEl.textContent = keepLastWords(s.salon.name + " v3 artık müşteriye hazır.");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("AI ile ilk sürümü kurdun; gerçek müşteri tepkilerinde iki kural seçip tamamladın.");
      salonApp.replaceChildren();
      renderFinalPhone(salonApp, s, prog.version);

      drawer.classList.add("is-final");
      primaryBtn.hidden = false;
      setButtonLabel(primaryBtn, "Uygulamanı serbest dene", false);
      finalActions.hidden = false;
    } else if (screen === "06-free") {
      const cLabel = s.rules.conflict === "hide" ? "Dolu saat gizli" : "Dolu saat kilitli";
      const xLabel = s.rules.cancel === "confirm" ? "Onaylı iptal" : "Tek tık iptal";
      titleEl.textContent = keepLastWords(s.salon.name + " · Serbest deneme");
      subEl.hidden = false;
      subEl.textContent = keepLastWords("Aktif kurallar: " + cLabel + " · " + xLabel + ".");
      salonApp.replaceChildren();
      renderFreePlayPhone(salonApp, s, prog.version);

      primaryBtn.hidden = false;
      primaryBtn.className = "btn btn-outline";
      setButtonLabel(primaryBtn, "Özete dön", false);
    }

    if (screenChanged && screen !== "02a" && screen !== "02b") {
      titleEl.focus({ preventScroll: true });
    }
    syncKeyboardState();
  }

  function handleShare() {
    if (sharePending || !game) return;
    const text = shareMessage(game.state.salon);
    const box = byId("share-feedback");
    const status = byId("share-status");
    const run = game;
    const alive = () => game === run && box.isConnected && game.state.screen === "06";

    const showManual = () => {
      box.hidden = false;
      let field = box.querySelector("textarea");
      if (!field) {
        field = rawEl("textarea", "share-text", "");
        field.readOnly = true;
        field.rows = 2;
        field.setAttribute("aria-label", "Paylaşım metni");
        box.append(field);
      }
      field.value = text;
      status.textContent = "Metni seçip kopyalayabilirsin.";
      field.focus({ preventScroll: true });
      field.select();
    };

    if (shareMode === "share") {
      sharePending = true;
      Promise.resolve(win.navigator.share({ text })).then(() => {}, error => {
        if (!alive() || (error && error.name === "AbortError")) return;
        shareMode = "copy";
        showManual();
      }).then(() => { sharePending = false; });
      return;
    }

    const clipboard = win && win.navigator && win.navigator.clipboard;
    if (!clipboard || typeof clipboard.writeText !== "function") {
      showManual();
      return;
    }

    sharePending = true;
    Promise.resolve(clipboard.writeText(text)).then(() => {
      if (!alive()) return;
      box.hidden = false;
      status.textContent = "Paylaşım metni kopyalandı.";
    }, () => {
      if (alive()) showManual();
    }).then(() => { sharePending = false; });
  }

  byId("start-btn").addEventListener("click", event => {
    if (!accepts(event) || game.state.screen !== "01") return;
    if (game.start()) settle();
  });

  byId("salon-name-input").addEventListener("input", event => {
    if (!game) return;
    game.setSalonName(event.target.value);
  });

  byId("salon-name-input").addEventListener("keydown", event => {
    if (event.key !== "Enter" || !game) return;
    event.preventDefault();
    if (game.state.screen === "02b" && accepts(event)) {
      if (game.buildFirstVersion()) settle();
    }
  });

  stage.addEventListener("click", event => {
    if (!accepts(event) || !game) return;
    const btn = event.target.closest("button");
    if (!btn || btn.disabled) return;
    const s = game.state;

    if (btn.dataset.quickName) {
      game.setQuickName(btn.dataset.quickName);
      return;
    }
    if (btn.dataset.extra) {
      game.toggleExtraService(btn.dataset.extra);
      return;
    }
    if (btn.dataset.color) {
      game.setColor(btn.dataset.color);
      return;
    }
    if (btn.dataset.tab) {
      game.setTab(btn.dataset.tab);
      return;
    }
    if (btn.dataset.pickService) {
      game.pickFirst("service", btn.dataset.pickService);
      return;
    }
    if (btn.dataset.pickTime) {
      game.pickFirst("time", btn.dataset.pickTime);
      return;
    }
    if (btn.dataset.pickCustomer) {
      game.pickFirst("customer", btn.dataset.pickCustomer);
      return;
    }
    if (btn.dataset.action === "submit-first") {
      if (game.submitFirstBooking()) settle();
      return;
    }
    if (btn.dataset.ruleConflict) {
      game.selectConflictRule(btn.dataset.ruleConflict);
      return;
    }
    if (btn.dataset.verifySlot) {
      if (game.tapConflictVerifySlot(btn.dataset.verifySlot)) settle();
      return;
    }
    if (btn.dataset.action === "toggle-compare") {
      game.toggleComparePreview();
      return;
    }
    if (btn.dataset.ruleCancel) {
      game.selectCancelRule(btn.dataset.ruleCancel);
      return;
    }
    if (btn.dataset.verifyCancel) {
      if (game.tapVerifyCancel(btn.dataset.verifyCancel)) settle();
      return;
    }
    if (btn.dataset.freeService) {
      game.pickFree("service", btn.dataset.freeService);
      return;
    }
    if (btn.dataset.freeTime) {
      game.pickFree("time", btn.dataset.freeTime);
      return;
    }
    if (btn.dataset.freeCustomer) {
      game.pickFree("customer", btn.dataset.freeCustomer);
      return;
    }
    if (btn.dataset.action === "submit-free") {
      if (game.submitFreeBooking()) settle();
      return;
    }
    if (btn.dataset.freeCancel) {
      const wasPending = s.rules.cancel === "confirm" && s.freeCancelPendingId === btn.dataset.freeCancel;
      if (game.tapFreeCancel(btn.dataset.freeCancel)) {
        if (s.rules.cancel === "confirm" && !wasPending) settle();
      }
      return;
    }
    if (btn.dataset.action === "share") {
      handleShare();
      return;
    }
    if (btn.dataset.action === "restart") {
      if (game.restart()) settle();
      return;
    }
    if (btn.dataset.action === "primary") {
      let moved = false;
      if (s.screen === "02b") moved = game.buildFirstVersion();
      else if (s.screen === "03b") moved = game.openToCustomers();
      else if (s.screen === "04a") moved = game.inspectConflict();
      else if (s.screen === "04b") moved = game.applyConflictRule();
      else if (s.screen === "04c2") moved = game.nextScenario();
      else if (s.screen === "05a") moved = game.inspectCancel();
      else if (s.screen === "05b") moved = game.applyCancelRule();
      else if (s.screen === "05c2") moved = game.goFinal();
      else if (s.screen === "06") moved = game.openFreePlay();
      else if (s.screen === "06-free") moved = game.backToFinal();
      if (moved) settle();
    }
  });

  game = createGame({ onChange: draw });
  draw();
  settle();
}

if (typeof document !== "undefined") mountApp(document);
