"use strict";

const APP_VERSION = "2026-12-19-v5";
const SETTLE_MS = 300;
const HINT_DELAY_MS = 1200;
const UPDATE_MS = 650;
const NAME_LIMIT = 28;
const CUSTOMER_LIMIT = 24;

const COLORS = {
  adacayi: { id: "adacayi", label: "Adaçayı", hex: "#1F6F54" },
  kiremit: { id: "kiremit", label: "Kiremit", hex: "#B84A39" },
  gece: { id: "gece", label: "Gece Laciverti", hex: "#1E3A5F" },
  murdu: { id: "murdu", label: "Mürdüm", hex: "#6B2D5C" },
  komur: { id: "komur", label: "Kömür", hex: "#211D2A" },
};

const KNOWN_SERVICES = [
  { keys: ["cilt bakımı", "cilt bakimi"], name: "Cilt Bakımı", minutes: 60 },
  { keys: ["çocuk kesimi", "cocuk kesimi"], name: "Çocuk Kesimi", minutes: 30 },
  { keys: ["saç kesimi", "sac kesimi", "kesim"], name: "Saç Kesimi", minutes: 45 },
  { keys: ["fön şekillendirme", "fön", "fon", "şekillendirme"], name: "Fön & Şekillendirme", minutes: 30 },
  { keys: ["boya"], name: "Boya", minutes: 90 },
  { keys: ["bakım", "bakim"], name: "Bakım", minutes: 60 },
  { keys: ["sakal"], name: "Sakal", minutes: 30 },
  { keys: ["yıkama", "yikama"], name: "Yıkama", minutes: 15 },
  { keys: ["röfle", "rofle"], name: "Röfle", minutes: 90 },
  { keys: ["perma"], name: "Perma", minutes: 90 },
  { keys: ["ağda", "agda"], name: "Ağda", minutes: 30 },
  { keys: ["makyaj"], name: "Makyaj", minutes: 45 },
  { keys: ["manikür", "manikur"], name: "Manikür", minutes: 45 },
  { keys: ["pedikür", "pedikur"], name: "Pedikür", minutes: 45 },
  { keys: ["kaş", "kas"], name: "Kaş", minutes: 30 },
  { keys: ["maşa", "masa"], name: "Maşa", minutes: 30 },
  { keys: ["keratin"], name: "Keratin", minutes: 90 },
  { keys: ["ombre"], name: "Ombre", minutes: 90 },
  { keys: ["gelin başı", "gelin basi"], name: "Gelin Başı", minutes: 90 },
];

const GENERIC_SALON_NAMES = /^(kadın kuaförü?|kadin kuaforu?|erkek kuaförü?|erkek kuaforu?|güzellik salonu|guzellik salonu)$/u;

const TIMES_DEFAULT = ["11:00", "12:30", "14:00", "15:30", "17:00", "18:30"];
const TIMES_B5 = ["10:30", "11:00", "12:30", "14:00", "15:30", "17:00"];
const SAMPLE_NAMES = ["Selin", "Kerem", "Deniz"];
const STYLISTS = ["Murat", "Ece"];
const BUSY_B5 = "10:30";
const FREE_B5 = "11:00";

const OUT_OF_SCOPE = "Çalışma saati, bildirim veya ödeme bu demoda yok; şu an salon adı, işlemler ve renk tonunu ayarlayabilirsin.";
const UNRECOGNIZED_SETUP = "Bu adımda salon adı, işlemler (ör. kesim, boya, yıkama) ve renk tonu ayarlanıyor; örnek cümlelerden birine dokunabilir ya da bu üçünden birini yazabilirsin.";
const WHISPER = "Beklediğin gibi çalışmadıysa aşağıdan düzeltmesini isteyebilirsin.";

const COPY = {
  b1empty: "Salonunun adını, işlemlerini ve rengini yaz.",
  b1ready: "Uygulaman şekillendi. İstersen yeni bir şey söyle ya da dene.",
  b2before: "Uygulaman hazır. Müşteri gibi ilk randevunu al.",
  b2beforeSub: "Aşağıdaki ekrana doğrudan dokunarak kendi elinle dene.",
  b2after: "İlk randevun alındı — uygulaman gerçekten çalışıyor.",
  b2afterSub: "İstersen Randevularım sekmesine bak ya da bir randevu daha dene; hazır olunca sıradaki özelliği ekle.",
  b3direct: "Ayşe randevusunu kendisi iptal etmek istiyor.",
  b3try: "İptal düğmesi eklendi. Müşterilere açmadan önce kendi gözünle dene.",
  b3fixed: "Ayşe artık randevusunu kendisi iptal edebiliyor.",
  b4direct: "Mert randevu alırken kuaförünü seçmek istiyor.",
  b4try: "Kuaför seçimi eklendi. Yeni adımı dene, sonra eski iptale de bak.",
  b4fixed: "İptal edilen saat yeniden boşalıyor.",
  b5direct: "Zeynep, dolu saate ikinci bir randevu yazılmamasını istiyor.",
  b5try: "Tek koltuk kuralı eklendi. Dolu saati ve boş saati ayrı ayrı dene.",
  b5fixed: "Dolu saat kapalı, boş saat açık kaldı.",
  final: "Salon uygulaman hazır.",
};

const NOTES = {
  b3: { from: "Ayşe", text: "Yarınki randevumu kendim iptal edebilsem çok iyi olur." },
  b4: { from: "Mert", text: "Randevu alırken Murat veya Ece’yi seçebilmek istiyorum." },
  b5: { from: "Zeynep", text: "10:30 doluysa o saate ikinci kişi yazılmasın." },
};

const FEEDBACK = {
  b3: { from: "Ayşe", text: "Randevumu iptal etmek istedim ama düğmeye basınca hiçbir şey olmadı." },
  b4: { from: "Mert", text: "Murat’taki 14:00 randevumu iptal ettim ama arkadaşım o saati hâlâ dolu görüyor." },
  b5: { from: "Zeynep", text: "Yarın 11:00 boştu ama uygulama randevu vermedi." },
};

const EXAMPLES = {
  b1start: [
    "Adı Defne Saç Stüdyosu olsun, saç kesimi ve fön için randevu alınsın.",
    "Adı Nehir Kuaför olsun; saç kesimi, boya ve bakım olsun, sıcak kiremit tonunda görünsün.",
  ],
  b1more: ["Boya ve bakım ekle", "Kiremit tonuna geç"],
  b3: ["İptal düğmesi ekle, müşteri randevusunu silebilsin."],
  b3fix: ["İptal düğmesine basınca randevu silinmiyor, düzelt"],
  b4: ["Randevu alırken Murat veya Ece seçilebilsin."],
  b4fix: ["İptal ettiğim saat hâlâ dolu görünüyor, düzelt"],
  b5: ["Aynı kuaförde dolu saate ikinci randevu yazılmasın."],
  b5fix: ["Boş saate de randevu alınamıyor, düzelt"],
};

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function keepLastWords(text) {
  if (String(text).length < 32) return text;
  return text.replace(/(\S)\s+(?=\S+\s*$)/u, "$1\u00a0");
}

function fold(text) {
  return String(text || "").toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();
}

function clipName(value) {
  return String(value || "").replace(/["“”']/g, "").trim().slice(0, NAME_LIMIT).trim();
}

function clipCustomer(value) {
  return String(value || "").trim().slice(0, CUSTOMER_LIMIT).trim();
}

function titleCaseTr(value) {
  return String(value || "").split(/\s+/).filter(Boolean).map(word => {
    const lower = word.toLocaleLowerCase("tr-TR");
    return lower.charAt(0).toLocaleUpperCase("tr-TR") + lower.slice(1);
  }).join(" ");
}

function parseDuration(text) {
  const folded = fold(text);
  const hour = folded.match(/(\d+)\s*saat/);
  if (hour) return Math.max(15, Number(hour[1]) * 60);
  if (/yarım\s*saat/.test(folded)) return 30;
  const mins = folded.match(/(\d+)\s*(dk|dakika)/);
  if (mins) return Math.max(15, Number(mins[1]));
  return null;
}

function knownService(token) {
  const folded = fold(token);
  for (const item of KNOWN_SERVICES) {
    if (item.keys.some(key => folded === key || folded.indexOf(key) !== -1)) return item;
  }
  return null;
}

function isGenericSalonLabel(name) {
  return GENERIC_SALON_NAMES.test(fold(name));
}

function extractSalonName(raw) {
  const text = String(raw || "").trim();
  const quoted = text.match(/[“"']([^“"']{2,28})[”"']/);
  if (quoted) return clipName(quoted[1]);
  const salonLabel = text.match(/salonun\s+ad[ıi]\s+([A-Za-zÇĞİÖŞÜçğıöşü][A-Za-zÇĞİÖŞÜçğıöşü0-9\s]{0,24}?)(?:\s+olsun|,|$)/i);
  if (salonLabel) return clipName(salonLabel[1]);
  const myName = text.match(/benim\s+ad[ıi]m\s+([A-Za-zÇĞİÖŞÜçğıöşü][A-Za-zÇĞİÖŞÜçğıöşü]{0,22}?)(?:\s*,|,|$)/i);
  if (myName) return clipName(myName[1]);
  const named = text.match(/ad[ıi]\s+(.+?)\s+olsun/i);
  if (named) return clipName(named[1]);
  const foldText = fold(text);
  const ismiFold = foldText.match(/\bismi\s+([a-zçğıöşü][a-zçğıöşü\s]{0,22}?)(?:\s+olsun|,|$|\s+ve\s+)/);
  if (ismiFold) return clipName(titleCaseTr(ismiFold[1]));
  const adShortFold = foldText.match(/ad[ıi]\s+([a-zçğıöşü][a-zçğıöşü0-9\s]{0,22}?)(?=\s*,|\s+olsun|\s*$|\s+ve\s+)/);
  if (adShortFold) return clipName(titleCaseTr(adShortFold[1]));
  const titled = text.match(/([A-Za-zÇĞİÖŞÜçğıöşü0-9][A-Za-zÇĞİÖŞÜçğıöşü0-9\s]{1,26}?)\s+(Kuaför|Kuaförü|Salon|Salonu|Stüdyo|Stüdyosu|Berber)\b/);
  if (titled) {
    const full = clipName(titled[1] + " " + titled[2]);
    if (!isGenericSalonLabel(full)) return full;
  }
  const titledFold = fold(text).match(/([a-zçğıöşü0-9][a-zçğıöşü0-9\s]{1,26}?)\s+(kuaför|kuafor|salon|stüdyo|studyo|berber)\b/);
  if (titledFold) {
    const kind = { kuafor: "Kuaför", kuaför: "Kuaför", salon: "Salon", studyo: "Stüdyo", stüdyo: "Stüdyo", berber: "Berber" }[titledFold[2]] || titleCaseTr(titledFold[2]);
    const full = clipName(titleCaseTr(titledFold[1]) + " " + kind);
    if (!isGenericSalonLabel(full)) return full;
  }
  return "";
}

function extractColor(text) {
  const folded = fold(text);
  if (/(mor|mürdüm|murdum|lila|eflatun|pembe|gül|gul)/.test(folded)) return "murdu";
  if (/(siyah|kömür|komur|antrasit|sade|minimal|monokrom)/.test(folded)) return "komur";
  if (/(kiremit|sıcak|sicak|turuncu|bordo|kırmızı|kirmizi|kahve)/.test(folded)) return "kiremit";
  if (/(mavi|lacivert|gece|indigo|modern|koyu)/.test(folded)) return "gece";
  if (/(yeşil|yesil|adaçayı|adacayi|doğal|dogal|ferah|mint)/.test(folded)) return "adacayi";
  return "";
}

function pushRemoval(removals, token) {
  const trimmed = String(token || "").replace(/^(ve|ile)\s+/, "").trim();
  if (!trimmed || trimmed.length < 2) return;
  if (removals.indexOf(trimmed) === -1) removals.push(trimmed);
}

function extractRemovals(text) {
  const folded = fold(text);
  const removals = [];
  let match;
  const pattern = /([a-zçğıöşü0-9 &]+?)(?:['’]?[ıiuünyaei])?\s+(kaldır|kaldir|çıkar|cikar|sil)/g;
  while ((match = pattern.exec(folded))) pushRemoval(removals, match[1]);
  const negPatterns = [
    /([a-zçğıöşü0-9 &]+?)\s+istemiyorum/g,
    /([a-zçğıöşü0-9 &]+?)\s+olmasın/g,
    /([a-zçğıöşü0-9 &]+?)\s+yok(?:\s|$|,)/g,
    /([a-zçğıöşü0-9 &]+?)\s+hariç/g,
    /([a-zçğıöşü0-9 &]+?)(?:['’]?[ıiuünyae])?\s+iptal\s+et/g,
  ];
  negPatterns.forEach(re => {
    while ((match = re.exec(folded))) pushRemoval(removals, match[1]);
  });
  return removals;
}

function stripRemovalPhrases(text) {
  let folded = fold(text);
  folded = folded.replace(/([a-zçğıöşü0-9 &]+?)(?:['’]?[ıiuünyaei])?\s+(kaldır|kaldir|çıkar|cikar|sil)/g, " ");
  folded = folded.replace(/([a-zçğıöşü0-9 &]+?)\s+istemiyorum/g, " ");
  folded = folded.replace(/([a-zçğıöşü0-9 &]+?)\s+olmasın/g, " ");
  folded = folded.replace(/([a-zçğıöşü0-9 &]+?)\s+yok(?:\s|$|,)/g, " ");
  folded = folded.replace(/([a-zçğıöşü0-9 &]+?)\s+hariç/g, " ");
  folded = folded.replace(/([a-zçğıöşü0-9 &]+?)(?:['’]?[ıiuünyae])?\s+iptal\s+et/g, " ");
  return folded;
}

function extractServices(text) {
  const folded = stripRemovalPhrases(text)
    .replace(/ad[ıi]\s+.+?\s+olsun/g, " ")
    .replace(/salonun\s+ad[ıi]\s+[^,]+/g, " ")
    .replace(/benim\s+ad[ıi]m\s+[^,]+/g, " ")
    .replace(/[“"'][^“"']+[”"']/g, " ")
    .replace(/\b\d+\s*(tl|lira)\b/g, " ")
    .replace(/(renk|ton|olsun|için|icin|randevu|alınsın|alinsin|görünsün|gorunsun|geç|gec)/g, " ");
  const duration = parseDuration(text);
  const found = [];
  const seen = {};
  function add(name, minutes) {
    const key = fold(name);
    if (seen[key]) return;
    seen[key] = true;
    found.push({ name, minutes: duration && found.length === 0 ? duration : minutes });
  }
  for (const item of KNOWN_SERVICES) {
    if (item.keys.some(key => folded.indexOf(key) !== -1)) add(item.name, duration || item.minutes);
  }
  const hairOther = /(saç kesimi|sac kesimi|kesim|boya|röfle|rofle|perma|keratin|ombre|gelin|çocuk|cocuk|fön|fon|maşa|masa)/;
  if (/(^|\s)(saç|sac)(\s|$)/.test(folded) && !hairOther.test(folded)) add("Saç Kesimi", duration || 45);
  const chunks = folded.split(/,| ve | ile /).map(part => part.replace(/[^a-zçğıöşü0-9\s]/g, " ").trim()).filter(Boolean);
  for (const chunk of chunks) {
    if (chunk.length < 3 || chunk.length > 28) continue;
    if (/^(adı|adi|ekle|olsun|sıcak|sicak|kiremit|yeşil|yesil|doğal|dogal|ferah|koyu|lacivert|gece|modern|mavi|mor|siyah|salon|kuaför|kuafor|mint|lila)$/.test(chunk)) continue;
    if (knownService(chunk)) continue;
    if (KNOWN_SERVICES.some(item => item.keys.some(key => chunk.indexOf(key) !== -1))) continue;
    if (/(kaldır|çıkar|sms|ödeme|odeme|kapalı|kapali)/.test(chunk)) continue;
    if (found.length && /(ekle|olsun)/.test(fold(text))) add(titleCaseTr(chunk), duration || 45);
    else if (!found.length && /(ekle|olsun|hizmet|işlem|islem)/.test(fold(text))) add(titleCaseTr(chunk), duration || 45);
  }
  if (duration && found.length === 1) found[0].minutes = duration;
  return found;
}

function isOutOfScope(text) {
  const folded = fold(text);
  return /(sms|whatsapp|ödeme|odeme|kapora|kapalı gün|kapali gun|pazar|instagram|harita|konum|bildirim|çalışma saati|calisma saati|sabah\s*\d|akşam|aksam)/.test(folded);
}

function parseSetup(text, salon) {
  const raw = String(text || "").trim();
  const result = {
    ok: false,
    name: "",
    color: "",
    add: [],
    remove: [],
    outOfScope: false,
    message: "",
  };
  if (!raw) {
    result.message = "Salonunun adını, işlemlerini veya renk tonunu yazabilirsin.";
    return result;
  }
  result.name = extractSalonName(raw);
  result.color = extractColor(raw);
  result.remove = extractRemovals(raw);
  result.add = extractServices(raw);
  if (result.remove.length) {
    result.add = result.add.filter(item => {
      const nameFold = fold(item.name);
      return !result.remove.some(token => {
        const t = fold(token);
        return nameFold.indexOf(t) !== -1 || t.indexOf(nameFold) !== -1;
      });
    });
  }
  if (isOutOfScope(raw) && !result.name && !result.color) {
    result.add = [];
    result.remove = [];
  }
  const scoped = result.name || result.color || result.add.length || result.remove.length;
  if (!scoped && isOutOfScope(raw)) {
    result.outOfScope = true;
    result.message = OUT_OF_SCOPE;
    return result;
  }
  if (!scoped) {
    result.message = UNRECOGNIZED_SETUP;
    return result;
  }
  result.ok = true;
  if (isOutOfScope(raw)) result.outOfScope = true;
  return result;
}

function applySetup(salon, parsed) {
  const next = {
    name: salon.name,
    color: salon.color,
    services: salon.services.map(item => ({ name: item.name, minutes: item.minutes })),
    ready: salon.ready,
  };
  if (!parsed.ok) return next;
  if (parsed.name) next.name = parsed.name;
  if (parsed.color) next.color = parsed.color;
  parsed.remove.forEach(token => {
    const folded = fold(token);
    next.services = next.services.filter(item => fold(item.name).indexOf(folded) === -1 && folded.indexOf(fold(item.name)) === -1);
  });
  parsed.add.forEach(item => {
    const existing = next.services.find(service => fold(service.name) === fold(item.name));
    if (existing) existing.minutes = item.minutes;
    else next.services.push({ name: item.name, minutes: item.minutes });
  });
  if (!next.name) next.name = "Salonum";
  if (!next.services.length) next.services.push({ name: "Saç Kesimi", minutes: 45 });
  next.ready = true;
  return next;
}

function setupMessage(parsed, salon) {
  if (!parsed.ok) return parsed.message;
  const bits = [];
  if (salon.name) bits.push(salon.name + " kuruldu");
  if (parsed.add.length) bits.push(parsed.add.map(item => item.name).join(" ve ") + " eklendi");
  if (parsed.remove.length) bits.push("istenmeyen işlem çıkarıldı");
  if (parsed.color) bits.push(COLORS[parsed.color].label + " tonu uygulandı");
  let line = "✓ " + bits.join("; ") + ".";
  if (parsed.outOfScope) line += " " + OUT_OF_SCOPE;
  return line;
}

function wantsCancel(text) {
  return /(iptal|sil|vazgeç|vazgec|geri al|kaldır|kaldir)/.test(fold(text));
}
function wantsStylist(text) {
  return /(kuaför|kuafor|berber|personel|çalışan|calisan|usta|uzman|ekip|murat|ece|kim yapsın|kim yapsin|seçim|secim)/.test(fold(text));
}
function wantsChair(text) {
  return /(koltuk|aynı saat|ayni saat|çift|cift|dolu saat|ikinci|çakış|cakis|iki kişi|iki kisi|üst üste|ust uste|doluysa|engelle|kapat|vermesin|yazılmasın|yazilmasin|olmasın|olmasin)/.test(fold(text));
}
function wantsFix(text) {
  return /(düzelt|duzelt|çalışmıyor|calismiyor|olmuyor|bozuk|hata|sorun|silinmiyor|silmiyor|kalkmıyor|kalkmiyor|hâlâ dolu|hala dolu|boşalmıyor|bosalmiyor|açılmıyor|acilmiyor|alınamıyor|alinamiyor|vermiyor|kapalı|kapali|boş saat|bos saat|çöz|coz|tamir)/.test(fold(text));
}

function shareMessage(salon) {
  const name = salon && salon.name ? salon.name : "salonum";
  return "AppLab’de " + name + " için randevu uygulamamı kurup test ettim.";
}

function slotKey(time, stylist) {
  return (stylist || "") + "|" + time;
}

function createGame(options) {
  const opts = options || {};
  const setTimer = opts.setTimer || ((fn, ms) => setTimeout(fn, ms));
  const onChange = opts.onChange || function () {};

  const state = {
    chapter: "cover",
    phase: "cover",
    salon: { name: "", color: "adacayi", services: [], ready: false },
    features: {
      cancel: false,
      cancelWorks: false,
      stylists: false,
      cancelFreesSlot: true,
      chair: "off",
    },
    bookings: [],
    ghosts: [],
    progress: 0,
    confirm: "",
    whisper: "",
    hint: "",
    noteFolded: false,
    feedback: null,
    salonTab: "book",
    pick: { service: "", time: "", name: "", stylist: "" },
    lastBooked: null,
    refuse: "",
    brokenTaps: 0,
    triedBusy: false,
    triedFree: false,
    checkedSlot: false,
    cancelledOnce: false,
    firstBooking: false,
    updateFlash: false,
    hintTimer: null,
    freePlay: false,
  };

  function emit() { onChange(state); }
  function bump(value) { if (value > state.progress) state.progress = value; }

  function times() {
    return state.chapter === "b5" || state.freePlay ? TIMES_B5 : TIMES_DEFAULT;
  }

  function occupying(time, stylist) {
    const key = slotKey(time, state.features.stylists ? stylist : "");
    if (state.ghosts.some(item => slotKey(item.time, state.features.stylists ? item.stylist : "") === key)) return true;
    return state.bookings.some(item => slotKey(item.time, state.features.stylists ? item.stylist : "") === key);
  }

  function anyOccupied(stylist) {
    return times().some(time => occupying(time, stylist));
  }

  function scheduleHint(text) {
    state.hint = "";
    if (state.hintTimer) return;
    state.hintTimer = true;
    setTimer(() => {
      state.hintTimer = null;
      state.hint = text;
      emit();
    }, HINT_DELAY_MS);
  }

  function markBroken() {
    state.brokenTaps += 1;
    if (state.brokenTaps >= 2) state.whisper = WHISPER;
    const hint = state.chapter === "b3" ? EXAMPLES.b3fix[0]
      : state.chapter === "b4" ? EXAMPLES.b4fix[0]
      : EXAMPLES.b5fix[0];
    scheduleHint(hint);
  }

  function start() {
    if (state.chapter !== "cover") return false;
    state.chapter = "b1";
    state.phase = "setup";
    bump(20);
    emit();
    return true;
  }

  function applyInstruction(text) {
    if (state.feedback) return false;
    if (state.chapter === "b1") {
      const parsed = parseSetup(text, state.salon);
      if (!parsed.ok) {
        state.confirm = parsed.message;
        emit();
        return false;
      }
      state.salon = applySetup(state.salon, parsed);
      state.confirm = setupMessage(parsed, state.salon);
      state.updateFlash = true;
      emit();
      return true;
    }
    if (state.phase === "direct" || state.phase === "try" || state.phase === "fixing") {
      return applyFeature(text);
    }
    return false;
  }

  function applyFeature(text) {
    const raw = String(text || "").trim();
    if (!raw) return false;
    if (state.chapter === "b3") {
      if (state.features.cancel && !state.features.cancelWorks && (wantsFix(raw) || wantsCancel(raw))) {
        state.features.cancelWorks = true;
        state.phase = "try";
        state.confirm = COPY.b3fixed;
        state.hint = "";
        state.whisper = "";
        state.updateFlash = true;
        emit();
        return true;
      }
      if (!state.features.cancel && wantsCancel(raw)) {
        state.features.cancel = true;
        state.features.cancelWorks = false;
        state.phase = "try";
        state.noteFolded = true;
        state.confirm = "İptal düğmesi hazır.";
        state.updateFlash = true;
        emit();
        return true;
      }
    }
    if (state.chapter === "b4") {
      if (state.features.stylists && !state.features.cancelFreesSlot && (wantsFix(raw) || /dolu/.test(fold(raw)))) {
        state.features.cancelFreesSlot = true;
        state.ghosts = [];
        state.confirm = COPY.b4fixed;
        state.hint = "";
        state.whisper = "";
        state.updateFlash = true;
        emit();
        return true;
      }
      if (!state.features.stylists && wantsStylist(raw)) {
        state.features.stylists = true;
        state.features.cancelFreesSlot = false;
        state.phase = "try";
        state.noteFolded = true;
        state.confirm = "Kuaför seçimi hazır.";
        state.updateFlash = true;
        emit();
        return true;
      }
    }
    if (state.chapter === "b5") {
      if (state.features.chair === "broken" && (wantsFix(raw) || /boş|bos|11:00/.test(fold(raw)))) {
        state.features.chair = "fixed";
        state.confirm = COPY.b5fixed;
        state.hint = "";
        state.whisper = "";
        state.updateFlash = true;
        emit();
        return true;
      }
      if (state.features.chair === "off" && wantsChair(raw)) {
        state.features.chair = "broken";
        state.phase = "try";
        state.noteFolded = true;
        state.confirm = "Tek koltuk kuralı hazır.";
        state.updateFlash = true;
        emit();
        return true;
      }
    }
    state.confirm = "Bu adımda başka bir iş üzerindeyiz. Aşağıdaki örnek cümleye dokunabilir veya aynı anlamda kendi cümleni yazabilirsin.";
    emit();
    return false;
  }

  function goTry() {
    if (state.chapter !== "b1" || !state.salon.ready) return false;
    state.chapter = "b2";
    state.phase = "play";
    state.salonTab = "book";
    state.confirm = "";
    state.pick = { service: state.salon.services[0] ? state.salon.services[0].name : "", time: "", name: "", stylist: "" };
    bump(40);
    emit();
    return true;
  }

  function nextFeature() {
    if (state.chapter !== "b2" || !state.firstBooking) return false;
    state.chapter = "b3";
    state.phase = "direct";
    state.noteFolded = false;
    state.confirm = "";
    state.salonTab = "mine";
    state.lastBooked = null;
    state.pick = { service: state.salon.services[0] ? state.salon.services[0].name : "", time: "", name: "", stylist: "" };
    if (!state.bookings.some(item => item.customer === "Ayşe")) {
      state.bookings.push({
        id: "ayse",
        service: state.salon.services[0].name,
        minutes: state.salon.services[0].minutes,
        time: "15:30",
        customer: "Ayşe",
        stylist: "",
      });
    }
    bump(60);
    emit();
    return true;
  }

  function setTab(tab) {
    if (tab !== "book" && tab !== "mine") return false;
    state.salonTab = tab;
    state.lastBooked = tab === "book" ? state.lastBooked : null;
    if (state.chapter === "b4" && state.cancelledOnce && tab === "book") state.checkedSlot = true;
    emit();
    return true;
  }

  function pick(field, value) {
    if (!hasOwn(state.pick, field)) return false;
    state.pick[field] = value;
    state.refuse = "";
    emit();
    return true;
  }

  function book() {
    const service = state.salon.services.find(item => item.name === state.pick.service) || state.salon.services[0];
    const time = state.pick.time;
    const name = clipCustomer(state.pick.name);
    const stylist = state.features.stylists ? state.pick.stylist : "";
    if (!service || !time || !name) return false;
    if (state.features.stylists && !stylist) return false;
    if (state.chapter === "b5" && time === BUSY_B5) state.triedBusy = true;
    if (state.chapter === "b5" && time === FREE_B5) state.triedFree = true;

    const taken = occupying(time, stylist);
    if (state.features.chair === "broken") {
      state.refuse = taken || anyOccupied(stylist)
        ? "Bu saat şu an kapalı görünüyor."
        : "Bu saat şu an kapalı görünüyor.";
      markBroken();
      emit();
      return false;
    }
    if ((state.features.chair === "fixed" || state.chapter !== "b5") && taken) {
      state.refuse = "Bu saat dolu.";
      emit();
      return false;
    }
    const booking = {
      id: "b" + (state.bookings.length + 1) + "-" + time,
      service: service.name,
      minutes: service.minutes,
      time,
      customer: name,
      stylist,
    };
    state.bookings.push(booking);
    state.lastBooked = booking;
    state.refuse = "";
    if (state.chapter === "b2") state.firstBooking = true;
    emit();
    return true;
  }

  function cancel(id) {
    if (!state.features.cancel) return false;
    const booking = state.bookings.find(item => item.id === id);
    if (!booking) return false;
    if (!state.features.cancelWorks) {
      markBroken();
      emit();
      return false;
    }
    state.bookings = state.bookings.filter(item => item.id !== id);
    state.cancelledOnce = true;
    if (!state.features.cancelFreesSlot) {
      state.ghosts.push({ time: booking.time, stylist: booking.stylist });
      markBroken();
    }
    emit();
    return true;
  }

  function openToCustomers() {
    if (state.phase !== "try" && state.phase !== "fixing") return false;
    if (state.chapter === "b3") {
      if (!state.features.cancelWorks) {
        state.feedback = FEEDBACK.b3;
        state.phase = "feedback";
        emit();
        return true;
      }
      enterChapter("b4", 80);
      return true;
    }
    if (state.chapter === "b4") {
      if (!state.features.cancelFreesSlot) {
        state.feedback = FEEDBACK.b4;
        state.phase = "feedback";
        emit();
        return true;
      }
      enterChapter("b5", 100);
      return true;
    }
    if (state.chapter === "b5") {
      const ready = state.features.chair === "fixed" && state.triedBusy && state.triedFree;
      if (!ready) {
        state.feedback = FEEDBACK.b5;
        state.phase = "feedback";
        emit();
        return true;
      }
      state.chapter = "final";
      state.phase = "final";
      state.freePlay = false;
      state.features.chair = "fixed";
      state.features.cancelWorks = true;
      state.features.cancelFreesSlot = true;
      state.ghosts = [];
      state.confirm = "";
      bump(100);
      emit();
      return true;
    }
    return false;
  }

  function enterChapter(chapter, progress) {
    state.chapter = chapter;
    state.phase = "direct";
    state.noteFolded = false;
    state.feedback = null;
    state.confirm = "";
    state.hint = "";
    state.whisper = "";
    state.brokenTaps = 0;
    state.salonTab = "book";
    state.refuse = "";
    state.lastBooked = null;
    state.pick = { service: state.salon.services[0] ? state.salon.services[0].name : "", time: "", name: "", stylist: state.features.stylists ? "Murat" : "" };
    if (chapter === "b5" && !state.bookings.some(item => item.time === BUSY_B5 && item.customer === "Elif")) {
      state.bookings.push({
        id: "elif",
        service: state.salon.services[0].name,
        minutes: state.salon.services[0].minutes,
        time: BUSY_B5,
        customer: "Elif",
        stylist: state.features.stylists ? "Murat" : "",
      });
    }
    bump(progress);
    emit();
  }

  function resume() {
    if (state.phase !== "feedback") return false;
    state.feedback = null;
    state.phase = "try";
    state.noteFolded = true;
    emit();
    return true;
  }

  function openChange() {
    if (state.phase !== "try") return false;
    state.phase = "fixing";
    emit();
    return true;
  }

  function useApp() {
    if (state.chapter !== "final") return false;
    state.freePlay = true;
    state.phase = "play";
    state.salonTab = "book";
    state.features.cancel = true;
    state.features.cancelWorks = true;
    state.features.stylists = true;
    state.features.cancelFreesSlot = true;
    state.features.chair = "fixed";
    emit();
    return true;
  }

  function restart() {
    state.chapter = "cover";
    state.phase = "cover";
    state.salon = { name: "", color: "adacayi", services: [], ready: false };
    state.features = { cancel: false, cancelWorks: false, stylists: false, cancelFreesSlot: true, chair: "off" };
    state.bookings = [];
    state.ghosts = [];
    state.progress = 0;
    state.confirm = "";
    state.whisper = "";
    state.hint = "";
    state.feedback = null;
    state.firstBooking = false;
    state.freePlay = false;
    state.triedBusy = false;
    state.triedFree = false;
    state.cancelledOnce = false;
    state.checkedSlot = false;
    emit();
    return true;
  }

  function slotState(time, stylist) {
    return occupying(time, stylist || state.pick.stylist) ? "busy" : "free";
  }

  return {
    state,
    start,
    applyInstruction,
    goTry,
    nextFeature,
    setTab,
    pick,
    book,
    cancel,
    openToCustomers,
    resume,
    openChange,
    useApp,
    restart,
    times,
    slotState,
    occupying,
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    APP_VERSION, SETTLE_MS, HINT_DELAY_MS, COLORS, KNOWN_SERVICES, OUT_OF_SCOPE, WHISPER,
    parseSetup, applySetup, parseDuration, extractSalonName, extractColor, extractServices,
    wantsCancel, wantsStylist, wantsChair, wantsFix, shareMessage, createGame, keepLastWords, hasOwn,
    COPY, NOTES, FEEDBACK, EXAMPLES, TIMES_DEFAULT, TIMES_B5,
  };
}

function mountApp(doc) {
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const app = byId("app");
  const cover = byId("cover");
  const stage = byId("stage");
  let settleTimer = null;
  let game = null;
  let flashTimer = null;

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

  function el(tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = keepLastWords(text);
    return node;
  }

  function guideCopy(s) {
    if (s.chapter === "b1") return s.salon.ready ? COPY.b1ready : COPY.b1empty;
    if (s.chapter === "b2") return s.firstBooking ? COPY.b2after : COPY.b2before;
    if (s.chapter === "b3") return s.features.cancelWorks ? COPY.b3fixed : (s.phase === "direct" ? COPY.b3direct : COPY.b3try);
    if (s.chapter === "b4") return s.features.cancelFreesSlot && s.features.stylists ? COPY.b4fixed : (s.phase === "direct" ? COPY.b4direct : COPY.b4try);
    if (s.chapter === "b5") return s.features.chair === "fixed" ? COPY.b5fixed : (s.phase === "direct" ? COPY.b5direct : COPY.b5try);
    if (s.chapter === "final") return COPY.final;
    return COPY.b1empty;
  }

  function stepLabel(s) {
    if (s.chapter === "final") return "Tamamlandı";
    const n = { b1: 1, b2: 2, b3: 3, b4: 4, b5: 5 }[s.chapter] || 1;
    return n + " / 5";
  }

  function renderSalon(s) {
    const root = byId("salon-app");
    const frame = byId("salon-frame");
    frame.dataset.salonColor = s.salon.color || "adacayi";
    frame.dataset.empty = s.salon.ready ? "false" : "true";
    frame.classList.toggle("is-updating", !!s.updateFlash);
    root.replaceChildren();

    const head = el("div", "salon-head");
    const mono = (s.salon.ready && s.salon.name ? s.salon.name : "S").trim().charAt(0).toLocaleUpperCase("tr-TR");
    head.append(el("span", "salon-mono", mono), el("span", "salon-name" + (s.salon.ready ? "" : " is-placeholder"), s.salon.ready ? s.salon.name : "Salonunun Adı"));
    root.append(head);

    if (!s.salon.ready) {
      const empty = el("div", "salon-empty");
      empty.append(el("h2", "", "Uygulaman burada oluşacak"), el("p", "", "Aşağıya salonunun adını, hizmetlerini veya istediğin renk tonunu yaz."));
      const skel = el("div", "skel");
      skel.append(el("span"), el("span"), el("span"), el("span"), el("span"));
      root.append(empty, skel);
      return;
    }

    const showTabs = s.chapter !== "b1";
    if (showTabs) {
      const tabs = el("div", "salon-tabs");
      [["book", "Randevu Al"], ["mine", "Randevularım (" + s.bookings.length + ")"]].forEach(([id, label]) => {
        const btn = el("button", "", label);
        btn.type = "button";
        btn.setAttribute("aria-selected", s.salonTab === id ? "true" : "false");
        btn.dataset.tab = id;
        tabs.append(btn);
      });
      root.append(tabs);
    }

    const body = el("div", "salon-body");
    if (s.chapter === "b1" || s.salonTab === "book") renderBook(body, s);
    else renderMine(body, s);
    root.append(body);
  }

  function renderBook(body, s) {
    if (s.lastBooked && s.chapter !== "b1") {
      const box = el("div", "confirm-box");
      box.append(el("h2", "", "Randevun oluşturuldu"));
      box.append(el("p", "", "İşlem: " + s.lastBooked.service + " (" + s.lastBooked.minutes + " dk)"));
      box.append(el("p", "", "Zaman: Yarın, " + s.lastBooked.time));
      box.append(el("p", "", "Müşteri: " + s.lastBooked.customer));
      if (s.lastBooked.stylist) box.append(el("p", "", "Kuaför: " + s.lastBooked.stylist));
      const mine = el("button", "btn btn-outline", "Randevularıma bak");
      mine.type = "button";
      mine.dataset.tab = "mine";
      const again = el("button", "salon-quiet", "Yeni randevu al");
      again.type = "button";
      again.dataset.action = "again";
      body.append(box, mine, again);
      return;
    }

    if (s.refuse) body.append(el("p", "refuse", s.refuse));

    if (s.features.stylists) {
      body.append(el("p", "salon-label", "Kuaför"));
      const grid = el("div", "stylist-grid");
      STYLISTS.forEach(name => {
        const btn = el("button", "stylist" + (s.pick.stylist === name ? " is-on" : ""), name);
        btn.type = "button";
        btn.dataset.stylist = name;
        grid.append(btn);
      });
      body.append(grid);
    }

    body.append(el("p", "salon-label", s.chapter === "b1" ? "Hangi işlem için randevu istersin?" : "İşlem"));
    s.salon.services.forEach(service => {
      const btn = el("button", "svc" + (s.pick.service === service.name ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.service = service.name;
      btn.append(el("span", "", service.name), el("span", "mins", service.minutes + " dk"));
      if (s.chapter === "b1") btn.disabled = true;
      body.append(btn);
    });

    if (s.chapter === "b1") {
      body.append(el("p", "salon-label", "Yarın için saat"));
      const preview = el("div", "slot-grid");
      ["11:00", "14:00", "16:30"].forEach((time, index) => {
        const chip = el("button", "slot" + (index === 1 ? " is-on" : ""), time);
        chip.type = "button";
        chip.disabled = true;
        preview.append(chip);
      });
      body.append(preview);
      const go = el("button", "salon-go is-preview", "Randevuyu onayla");
      go.type = "button";
      go.disabled = true;
      go.setAttribute("aria-disabled", "true");
      body.append(go);
      return;
    }

    body.append(el("p", "salon-label", "Yarın için saat"));
    const slots = el("div", "slot-grid");
    game.times().forEach(time => {
      const busy = game.slotState(time, s.pick.stylist) === "busy";
      const btn = el("button", "slot" + (s.pick.time === time ? " is-on" : "") + (busy ? " is-busy" : ""), busy ? time + " · Dolu" : time);
      btn.type = "button";
      btn.dataset.time = time;
      slots.append(btn);
    });
    body.append(slots);

    body.append(el("p", "salon-label", "Adın"));
    const names = el("div", "name-grid");
    SAMPLE_NAMES.forEach(name => {
      const btn = el("button", "name-chip" + (s.pick.name === name ? " is-on" : ""), name);
      btn.type = "button";
      btn.dataset.name = name;
      names.append(btn);
    });
    body.append(names);
    const input = el("input", "salon-input");
    input.type = "text";
    input.maxLength = CUSTOMER_LIMIT;
    input.placeholder = "Veya başka bir ad yaz";
    input.value = SAMPLE_NAMES.indexOf(s.pick.name) === -1 ? s.pick.name : "";
    input.dataset.customer = "true";
    input.setAttribute("aria-label", "Adın");
    body.append(input);

    const confirm = el("button", "salon-go", "Randevuyu onayla");
    confirm.type = "button";
    confirm.dataset.action = "book";
    confirm.disabled = !(s.pick.service && s.pick.time && clipCustomer(s.pick.name) && (!s.features.stylists || s.pick.stylist));
    body.append(confirm);
  }

  function renderMine(body, s) {
    if (!s.bookings.length) {
      body.append(el("p", "salon-label", "Henüz randevu yok."));
      return;
    }
    s.bookings.forEach(item => {
      const row = el("div", "book-row");
      row.append(el("strong", "", "Yarın · " + item.time));
      row.append(el("span", "", item.service + " (" + item.minutes + " dk) — " + item.customer + (item.stylist ? " · " + item.stylist : "")));
      if (s.features.cancel) {
        const btn = el("button", "btn-cancel", "İptal et");
        btn.type = "button";
        btn.dataset.cancel = item.id;
        row.append(btn);
      }
      body.append(row);
    });
  }

  function renderShareCard(s) {
    const card = byId("share-card");
    card.dataset.salonColor = s.salon.color;
    card.replaceChildren();
    const bar = el("div", "share-bar");
    const mono = (s.salon.name || "S").trim().charAt(0).toLocaleUpperCase("tr-TR");
    bar.append(el("span", "salon-mono", mono), el("span", "share-kicker", "Senin salonun"));
    const body = el("div", "share-body");
    body.append(el("h2", "", s.salon.name));
    const list = el("ul", "share-services");
    s.salon.services.forEach(service => {
      const item = el("li");
      item.append(el("span", "", service.name), el("span", "", service.minutes + " dk"));
      list.append(item);
    });
    body.append(list);
    card.append(bar, body);
  }

  function fillExamples(host, lines, pair) {
    host.replaceChildren();
    host.classList.toggle("is-pair", !!pair);
    lines.forEach(line => {
      const btn = el("button", "example", line);
      btn.type = "button";
      btn.dataset.example = line;
      host.append(btn);
    });
  }

  function draw() {
    const s = game.state;
    const onCover = s.chapter === "cover";
    cover.hidden = !onCover;
    stage.hidden = onCover;
    app.dataset.mode = onCover ? "cover" : "play";
    if (onCover) {
      byId("cover-title").focus({ preventScroll: true });
      return;
    }

    stage.dataset.phase = s.freePlay ? "play" : s.phase;
    stage.dataset.chapter = s.chapter;
    byId("step-label").textContent = stepLabel(s);
    byId("progress").setAttribute("aria-valuenow", String(s.progress));
    byId("progress-fill").style.width = s.progress + "%";

    const title = byId("guide-title");
    title.textContent = keepLastWords(guideCopy(s));
    const sub = byId("guide-sub");
    if (s.chapter === "b2") {
      sub.hidden = false;
      sub.textContent = s.firstBooking ? COPY.b2afterSub : COPY.b2beforeSub;
    } else sub.hidden = true;

    const whisper = byId("whisper");
    whisper.hidden = !s.whisper;
    whisper.textContent = s.whisper || "";

    const note = byId("note-card");
    const showNote = (s.chapter === "b3" || s.chapter === "b4" || s.chapter === "b5") && s.phase !== "feedback" && !s.freePlay;
    note.hidden = !showNote;
    note.classList.toggle("is-folded", !!s.noteFolded);
    if (showNote) {
      byId("note-from").textContent = NOTES[s.chapter].from;
      byId("note-text").textContent = NOTES[s.chapter].text;
    }

    const feedback = byId("feedback-card");
    feedback.hidden = s.phase !== "feedback";
    byId("salon-frame").hidden = s.phase === "feedback" || (s.chapter === "final" && !s.freePlay);
    byId("final-panel").hidden = !(s.chapter === "final" && !s.freePlay);
    if (s.phase === "feedback" && s.feedback) {
      byId("feedback-from").textContent = s.feedback.from;
      byId("feedback-text").textContent = s.feedback.text;
      byId("feedback-avatar").textContent = (s.feedback.from || "M").trim().charAt(0).toLocaleUpperCase("tr-TR");
    }
    if (!byId("salon-frame").hidden) renderSalon(s);
    if (s.chapter === "final" && !s.freePlay) renderShareCard(s);

    const confirm = byId("confirm-line");
    confirm.hidden = !s.confirm;
    confirm.textContent = s.confirm || "";

    const direct = byId("direct-tools");
    const tryTools = byId("try-tools");
    const primary = byId("primary-btn");
    const b2hint = byId("b2-hint");
    const drawer = byId("drawer");
    drawer.hidden = s.phase === "feedback" || (s.chapter === "final" && !s.freePlay);

    const directing = s.chapter === "b1" || s.phase === "direct";
    direct.hidden = !directing || s.freePlay;
    tryTools.hidden = !(s.phase === "try" || s.phase === "fixing") || s.freePlay;
    byId("change-box").hidden = s.phase !== "fixing";
    b2hint.hidden = !(s.chapter === "b2" && !s.firstBooking);
    primary.hidden = true;

    if (s.chapter === "b1") {
      byId("guide-input").placeholder = s.salon.ready ? "Başka ne değiştirelim?" : "Örn: Adı Defne, kesim ve fön, lacivert";
      fillExamples(byId("examples"), s.salon.ready ? EXAMPLES.b1more : EXAMPLES.b1start, s.salon.ready);
      if (s.salon.ready) {
        primary.hidden = false;
        primary.textContent = "Kendi elimle dene";
        primary.dataset.go = "try";
      }
    } else if (s.phase === "direct") {
      byId("guide-input").placeholder = "Ne ekleyelim?";
      fillExamples(byId("examples"), EXAMPLES[s.chapter] || [], false);
    }

    if (s.phase === "try" || s.phase === "fixing") {
      const lines = [];
      if (s.hint) lines.push(s.hint);
      fillExamples(byId("fix-examples"), lines, false);
      primary.hidden = false;
      primary.textContent = "Müşterilere aç";
      primary.dataset.go = "open";
    }

    if (s.chapter === "b2" && s.firstBooking) {
      primary.hidden = false;
      primary.textContent = "Salonuna yeni özellik ekle";
      primary.dataset.go = "next";
    }

    if (s.freePlay) {
      primary.hidden = false;
      primary.textContent = "Karta dön";
      primary.dataset.go = "card";
    }

    if (s.updateFlash) {
      if (flashTimer) win.clearTimeout(flashTimer);
      flashTimer = win.setTimeout(() => { s.updateFlash = false; byId("salon-frame").classList.remove("is-updating"); }, UPDATE_MS);
    }
  }

  function bindShare() {
    const button = byId("share-button");
    const status = byId("share-status");
    const share = byId("share");
    let mode = win.isSecureContext && win.navigator && typeof win.navigator.share === "function" ? "share" : "copy";
    let pending = false;
    const paint = () => { button.textContent = mode === "share" ? "Kartı paylaş" : "Metni kopyala"; };
    paint();
    button.addEventListener("click", event => {
      if (!accepts(event) || pending || !game) return;
      const run = game;
      const text = shareMessage(game.state.salon);
      const alive = () => game === run && share.isConnected;
      const manual = () => {
        let field = share.querySelector("textarea");
        if (!field) {
          field = el("textarea", "share-text");
          field.readOnly = true;
          field.rows = 2;
          field.setAttribute("aria-label", "Paylaşım metni");
          field.value = text;
          share.append(field);
        }
        status.textContent = "Metni seçip kopyalayabilirsin.";
        field.focus({ preventScroll: true });
        field.select();
      };
      status.textContent = "";
      if (mode === "share") {
        pending = true;
        Promise.resolve(win.navigator.share({ text })).then(() => {}, error => {
          if (!alive() || (error && error.name === "AbortError")) return;
          mode = "copy";
          paint();
        }).then(() => { pending = false; });
        return;
      }
      const clipboard = win.navigator && win.navigator.clipboard;
      if (!clipboard || typeof clipboard.writeText !== "function") return manual();
      pending = true;
      Promise.resolve(clipboard.writeText(text)).then(() => {
        if (alive()) status.textContent = "Kopyalandı.";
      }, () => { if (alive()) manual(); }).then(() => { pending = false; });
    });
  }

  function syncApply() {
    byId("apply-btn").disabled = !byId("guide-input").value.trim();
    byId("change-apply").disabled = !byId("change-input").value.trim();
  }

  cover.querySelector("[data-intro-start]").addEventListener("click", event => {
    if (!accepts(event) || app.dataset.mode !== "cover") return;
    game.start();
    settle();
    byId("guide-title").focus({ preventScroll: true });
  });

  stage.addEventListener("click", event => {
    if (!accepts(event) || !game) return;
    const t = event.target.closest("button, [data-action]");
    if (!t) return;
    if (t.dataset.example) {
      game.applyInstruction(t.dataset.example);
      byId("guide-input").value = "";
      byId("change-input").value = "";
      syncApply();
      return;
    }
    if (t.dataset.action === "apply") {
      game.applyInstruction(byId("guide-input").value);
      byId("guide-input").value = "";
      syncApply();
      return;
    }
    if (t.dataset.action === "apply-change") {
      game.applyInstruction(byId("change-input").value);
      byId("change-input").value = "";
      syncApply();
      return;
    }
    if (t.dataset.action === "open-change") { game.openChange(); return; }
    if (t.dataset.action === "resume") { game.resume(); return; }
    if (t.dataset.action === "use-app") { game.useApp(); return; }
    if (t.dataset.action === "restart") { game.restart(); settle(); return; }
    if (t.dataset.go === "try") { game.goTry(); settle(); byId("guide-title").focus({ preventScroll: true }); return; }
    if (t.dataset.go === "next") { game.nextFeature(); settle(); byId("guide-title").focus({ preventScroll: true }); return; }
    if (t.dataset.go === "open") { game.openToCustomers(); settle(); return; }
    if (t.dataset.go === "card") { game.state.freePlay = false; game.state.phase = "final"; draw(); return; }
    if (t.dataset.tab) { game.setTab(t.dataset.tab); return; }
    if (t.dataset.service) { game.pick("service", t.dataset.service); return; }
    if (t.dataset.time) { game.pick("time", t.dataset.time); return; }
    if (t.dataset.name) { game.pick("name", t.dataset.name); return; }
    if (t.dataset.stylist) { game.pick("stylist", t.dataset.stylist); return; }
    if (t.dataset.action === "book") { game.book(); return; }
    if (t.dataset.action === "again") { game.state.lastBooked = null; game.state.salonTab = "book"; draw(); return; }
    if (t.dataset.cancel) { game.cancel(t.dataset.cancel); return; }
  });

  stage.addEventListener("input", event => {
    if (event.target.id === "guide-input" || event.target.id === "change-input") syncApply();
    if (event.target.dataset.customer && game) game.state.pick.name = clipCustomer(event.target.value);
  });

  stage.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    if (event.target.id === "guide-input") {
      event.preventDefault();
      game.applyInstruction(byId("guide-input").value);
      byId("guide-input").value = "";
      syncApply();
    }
    if (event.target.id === "change-input") {
      event.preventDefault();
      game.applyInstruction(byId("change-input").value);
      byId("change-input").value = "";
      syncApply();
    }
  });

  game = createGame({ onChange: draw });
  bindShare();
  draw();
  settle();
}

if (typeof document !== "undefined") mountApp(document);
