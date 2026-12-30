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
const UNRECOGNIZED_SETUP = "Bunu anlayamadım. Salon adı, işlem (kesim, boya, yıkama) veya renk yaz.";
const NAME_TOO_LONG = "Salon adı en fazla 28 karakter olabilir.";
const NAME_UNREADABLE = "Salon adını okuyamadım. En fazla 28 karakterlik bir salon adı yazabilirsin.";
const WHISPER = "Beklediğin gibi çalışmadıysa aşağıdan düzeltmesini isteyebilirsin.";

const COPY = {
  b1empty: "Salonunu tarif et.",
  b1ready: "Salonun hazır.",
  b2before: "İlk randevunu al.",
  b2after: "Randevun alındı.",
  b3direct: "Ayşe iptal istiyor.",
  b3try: "İptali dene.",
  b3fixed: "İptal çalışıyor.",
  b4direct: "Mert kuaför seçmek istiyor.",
  b4try: "Seçimi dene.",
  b4fixed: "Saat yeniden boşalıyor.",
  b5direct: "Zeynep çakışma istemiyor.",
  b5try: "İki saati dene.",
  b5fixed: "Dolu saat kapalı, boş saat açık.",
  final: "Uygulaman hazır.",
  lockB3: "İptal çalışmadı.",
  lockB4: "Saat boşalmadı.",
  lockB5: "Boş saat kapandı.",
};

const NOTES = {
  b3: { from: "Ayşe", text: "Ayşe iptal istiyor." },
  b4: { from: "Mert", text: "Mert kuaför seçmek istiyor." },
  b5: { from: "Zeynep", text: "Zeynep çakışma istemiyor." },
};

const FEEDBACK = {
  b3: { from: "Ayşe", text: "Düğmeye bastım, bir şey olmadı." },
  b4: { from: "Mert", text: "İptal ettim, saat hâlâ dolu görünüyor." },
  b5: { from: "Zeynep", text: "11:00 boştu ama randevu alamadım." },
};

const EXAMPLES = {
  b1start: [
    "Defne, kesim ve fön",
    "Nehir, kiremit",
  ],
  b1more: ["Boya ve bakım ekle", "Kiremit tonuna geç"],
  b3: ["İptal ekle"],
  b3fix: ["Düğme bozuk"],
  b4: ["Kuaför seçimi ekle"],
  b4fix: ["Saat boşalmıyor"],
  b5: ["Dolu saatleri kapat"],
  b5fix: ["11:00 açılmıyor"],
};

const CHIP_SETUP = {
  "Defne, kesim ve fön": "Adı Defne, kesim ve fön",
  "Nehir, kiremit": "Adı Nehir, kiremit",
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

function normalizeSpaces(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function formatSalonCandidate(value) {
  const clean = normalizeSpaces(String(value || "").replace(/["“”']/g, ""));
  if (!clean) return "";
  if (/[A-ZÇĞİÖŞÜ]/.test(clean)) return clean;
  return titleCaseTr(clean);
}

function trimTrailingServiceClause(candidate) {
  const out = normalizeSpaces(candidate);
  if (/(kuaför|kuaförü|kuafor|kuaforu|salon|salonu|stüdyo|stüdyosu|studyo|studyosu|berber)$/i.test(out)) {
    return out;
  }
  const parts = out.split(/\s+ve\s+/i);
  if (parts.length > 1) {
    const tail = parts.slice(1).join(" ve ");
    if (knownService(tail) || extractColor(tail)) return normalizeSpaces(parts[0]);
  }
  return out;
}

function parseSalonName(raw) {
  const text = String(raw || "").trim();
  if (!text) return { name: "", error: "" };

  const explicitPatterns = [
    { re: /[“"']([^“"']*)[”"']/, quoted: true },
    { re: /salonun\s+[Aa]d[ıiİI]\s+([^,;.!?\n]+?)(?:\s+olsun\b|,|;|\s*$)/i },
    { re: /benim\s+[Aa]d[ıiİI]m\s+([^,;.!?\n]+?)(?:\s+olsun\b|,|;|\s*$)/i },
    { re: /(?:^|[\s,;])[Aa]d[ıiİI]\s+([^,;.!?\n]+?)\s+olsun\b/i },
    { re: /(?:^|[\s,;])[İIıi]smi\s+([^,;.!?\n]+?)(?:\s+olsun\b|,|;|\s*$)/i },
    { re: /(?:^|[\s,;])[Aa]d[ıiİI]\s+([^,;.!?\n]+?)(?:\s+olsun\b|,|;|\s*$)/i },
  ];

  for (const item of explicitPatterns) {
    const m = text.match(item.re);
    if (!m) continue;
    let cand = formatSalonCandidate(m[1]);
    if (!item.quoted) cand = trimTrailingServiceClause(cand);
    if (!cand || cand.length < 2 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(cand) || isGenericSalonLabel(cand)) {
      return { name: "", error: NAME_UNREADABLE };
    }
    if (cand.length > NAME_LIMIT) {
      return { name: "", error: NAME_TOO_LONG };
    }
    return { name: cand, error: "" };
  }

  if (/(?:^|[\s,;])(?:salonun\s+[Aa]d[ıiİI]|benim\s+[Aa]d[ıiİI]m|[Aa]d[ıiİI]|[İIıi]smi)(?:\s+olsun\b|\s*[,;.]|\s*$)/i.test(text)) {
    return { name: "", error: NAME_UNREADABLE };
  }

  const titled = text.match(/([A-Za-zÇĞİÖŞÜçğıöşü0-9][A-Za-zÇĞİÖŞÜçğıöşü0-9\s]{0,60}?)\s+(Kuaför|Kuaförü|Salon|Salonu|Stüdyo|Stüdyosu|Berber)\b/);
  if (titled) {
    const full = normalizeSpaces(titled[1] + " " + titled[2]);
    if (!isGenericSalonLabel(full)) {
      if (full.length > NAME_LIMIT) return { name: "", error: NAME_TOO_LONG };
      return { name: full, error: "" };
    }
  }
  const titledFold = fold(text).match(/([a-zçğıöşü0-9][a-zçğıöşü0-9\s]{0,60}?)\s+(kuaför|kuafor|salon|stüdyo|studyo|berber)\b/);
  if (titledFold) {
    const kind = { kuafor: "Kuaför", kuaför: "Kuaför", salon: "Salon", studyo: "Stüdyo", stüdyo: "Stüdyo", berber: "Berber" }[titledFold[2]] || titleCaseTr(titledFold[2]);
    const full = normalizeSpaces(titleCaseTr(titledFold[1]) + " " + kind);
    if (!isGenericSalonLabel(full)) {
      if (full.length > NAME_LIMIT) return { name: "", error: NAME_TOO_LONG };
      return { name: full, error: "" };
    }
  }

  const commaMatch = text.match(/^([^,;\n]+)[,;]\s*(.+)$/);
  if (commaMatch) {
    const headRaw = normalizeSpaces(commaMatch[1]);
    const tailRaw = normalizeSpaces(commaMatch[2]);
    const headClean = normalizeSpaces(headRaw.replace(/\s+olsun$/iu, ""));
    const headFold = fold(headClean);
    const headIsCommand = !headClean
      || extractRemovals(headRaw).length > 0
      || !!knownService(headClean)
      || /^(saç|sac)$/u.test(headFold)
      || !!extractColor(headClean)
      || parseDuration(headRaw) !== null
      || isOutOfScope(headRaw)
      || /\b(ekle|kaldır|kaldir|çıkar|cikar|sil|istemiyorum|olmasın|olmasin|yok|hariç|haric|değiştir|degistir|geç|gec|hizmet|işlem|islem|fiyat|tl|lira|randevu|renk|ton)\b/u.test(headFold);
    const tailHasIntent = !!knownService(tailRaw)
      || !!extractColor(tailRaw)
      || extractRemovals(tailRaw).length > 0
      || /\b(saç|sac|ekle|hizmet|işlem|islem)\b/u.test(fold(tailRaw));
    if (!headIsCommand && tailHasIntent) {
      const cand = trimTrailingServiceClause(formatSalonCandidate(headClean));
      if (!cand || cand.length < 2 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(cand) || isGenericSalonLabel(cand)) {
        return { name: "", error: NAME_UNREADABLE };
      }
      if (cand.length > NAME_LIMIT) return { name: "", error: NAME_TOO_LONG };
      return { name: cand, error: "" };
    }
  }
  return { name: "", error: "" };
}

function extractSalonName(raw) {
  return parseSalonName(raw).name;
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

function isOutOfScope(text) {
  const folded = fold(text);
  return /(sms|whatsapp|ödeme|odeme|kapora|kapalı gün|kapali gun|pazar|cumartesi|hafta sonu|instagram|harita|konum|bildirim|çalışma saat|calisma saat|mesai|açılış|acilis|kapanış|kapanis|sabah\s*\d|akşam|aksam|\b\d{1,2}\s*[-–]\s*\d{1,2}\b|online|kredi kart|iban)/.test(folded);
}

function isOutOfScopeChunk(chunk) {
  const folded = fold(chunk);
  if (isOutOfScope(folded)) return true;
  return /(kaldır|çıkar|çalışma|calisma|saatleri|mesai|açılış|acilis|kapanış|kapanis|sabah|akşam|aksam|sms|whatsapp|ödeme|odeme|kapora|bildirim|kapalı|kapali|pazar|cumartesi|harita|konum|instagram|online|kredi|iban|\b\d{1,2}\s+\d{1,2}\b)/.test(folded);
}

function extractServices(text) {
  let cleaned = stripRemovalPhrases(text);
  const nameParsed = parseSalonName(text);
  if (nameParsed.name) {
    const escaped = fold(nameParsed.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(new RegExp("(?:salonun\\s+ad[ıi]|benim\\s+ad[ıi]m|ad[ıi]|ismi)\\s+[“\"']?" + escaped + "[”\"']?(?:\\s+olsun\\b)?", "g"), " ");
    cleaned = cleaned.replace(new RegExp("(^|[^a-zçğıöşü0-9])" + escaped + "(?=$|[^a-zçğıöşü0-9])", "g"), "$1 ");
  }
  const folded = cleaned
    .replace(/ad[ıi]\s+.+?\s+olsun/g, " ")
    .replace(/salonun\s+ad[ıi]\s+[^,;]+/g, " ")
    .replace(/benim\s+ad[ıi]m\s+[^,;]+/g, " ")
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
    if (extractColor(chunk)) continue;
    if (knownService(chunk)) continue;
    if (KNOWN_SERVICES.some(item => item.keys.some(key => chunk.indexOf(key) !== -1))) continue;
    if (isOutOfScopeChunk(chunk)) continue;
    if (found.length && /(ekle|olsun)/.test(fold(text))) add(titleCaseTr(chunk), duration || 45);
    else if (!found.length && /(ekle|olsun|hizmet|işlem|islem)/.test(fold(text))) add(titleCaseTr(chunk), duration || 45);
  }
  if (duration && found.length === 1) found[0].minutes = duration;
  return found;
}

function parseSetup(text, salon) {
  const typed = String(text || "").trim();
  const raw = CHIP_SETUP[typed] || typed;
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
  const nameParsed = parseSalonName(raw);
  if (nameParsed.error) {
    result.message = nameParsed.error;
    return result;
  }
  result.name = nameParsed.name;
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
    confirmError: false,
    whisper: "",
    hint: "",
    noteFolded: false,
    feedback: null,
    salonTab: "book",
    pick: { service: "", time: "", name: "", stylist: "" },
    lastBooked: null,
    refuse: "",
    brokenTaps: 0,
    needsFix: false,
    nameFresh: false,
    triedBusy: false,
    triedFree: false,
    checkedSlot: false,
    cancelledOnce: false,
    firstBooking: false,
    updateFlash: false,
    freePlay: false,
  };

  function emit() { onChange(state); }
  function bump(value) { if (value > state.progress) state.progress = value; }

  function times() {
    return state.chapter === "b5" || state.freePlay ? TIMES_B5 : TIMES_DEFAULT;
  }

  function hasGhost(time, stylist) {
    const key = slotKey(time, state.features.stylists ? stylist : "");
    return state.ghosts.some(item => slotKey(item.time, state.features.stylists ? item.stylist : "") === key);
  }

  function occupying(time, stylist) {
    if (hasGhost(time, stylist)) return true;
    const key = slotKey(time, state.features.stylists ? stylist : "");
    return state.bookings.some(item => slotKey(item.time, state.features.stylists ? item.stylist : "") === key);
  }

  function anyOccupied(stylist) {
    return times().some(time => occupying(time, stylist));
  }

  function markBroken() {
    state.brokenTaps += 1;
    state.needsFix = true;
    state.phase = "fixing";
    if (state.brokenTaps >= 2) state.whisper = WHISPER;
  }

  function start() {
    if (state.chapter !== "cover") return false;
    state.chapter = "b1";
    state.phase = "setup";
    state.confirmError = false;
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
        state.confirmError = true;
        emit();
        return false;
      }
      state.salon = applySetup(state.salon, parsed);
      state.confirm = setupMessage(parsed, state.salon);
      state.confirmError = false;
      state.updateFlash = true;
      state.nameFresh = !!parsed.name;
      emit();
      return true;
    }
    if (state.phase === "direct" || state.phase === "try" || state.phase === "fixing") {
      return applyFeature(text);
    }
    return false;
  }

  function featureMismatchMessage() {
    if (state.phase === "direct") {
      if (state.chapter === "b3") return "Bu adımda iptal ekliyoruz. Aşağıdaki örneğe dokunabilir ya da yazdığını düzeltebilirsin.";
      if (state.chapter === "b4") return "Bu adımda kuaför seçimi ekliyoruz. Aşağıdaki örneğe dokunabilir ya da yazdığını düzeltebilirsin.";
      if (state.chapter === "b5") return "Bu adımda dolu saatleri kapatıyoruz. Aşağıdaki örneğe dokunabilir ya da yazdığını düzeltebilirsin.";
    }
    return "Bu adımda hatayı düzeltiyoruz. Aşağıdaki örneğe dokunabilir ya da yazdığını düzeltebilirsin.";
  }

  function applyFeature(text) {
    const raw = String(text || "").trim();
    if (!raw) return false;
    if (state.chapter === "b3") {
      if (state.features.cancel && !state.features.cancelWorks && (wantsFix(raw) || wantsCancel(raw))) {
        state.features.cancelWorks = true;
        state.phase = "try";
        state.needsFix = false;
        state.confirm = COPY.b3fixed;
        state.confirmError = false;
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
        state.salonTab = "mine";
        state.noteFolded = true;
        state.confirm = "İptal düğmesi hazır.";
        state.confirmError = false;
        state.updateFlash = true;
        emit();
        return true;
      }
    }
    if (state.chapter === "b4") {
      if (state.features.stylists && !state.features.cancelFreesSlot && (wantsFix(raw) || /dolu/.test(fold(raw)))) {
        state.features.cancelFreesSlot = true;
        state.ghosts = [];
        state.needsFix = false;
        state.phase = "try";
        state.confirm = COPY.b4fixed;
        state.confirmError = false;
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
        state.salonTab = "book";
        state.noteFolded = true;
        state.confirm = "Kuaför seçimi hazır.";
        state.confirmError = false;
        state.updateFlash = true;
        emit();
        return true;
      }
    }
    if (state.chapter === "b5") {
      if (state.features.chair === "broken" && (wantsFix(raw) || /boş|bos|11:00/.test(fold(raw)))) {
        state.features.chair = "fixed";
        state.needsFix = false;
        state.phase = "try";
        state.confirm = COPY.b5fixed;
        state.confirmError = false;
        state.hint = "";
        state.whisper = "";
        state.updateFlash = true;
        emit();
        return true;
      }
      if (state.features.chair === "off" && wantsChair(raw)) {
        state.features.chair = "broken";
        state.phase = "try";
        state.salonTab = "book";
        state.noteFolded = true;
        state.confirm = "Dolu saatler kapalı.";
        state.confirmError = false;
        state.updateFlash = true;
        emit();
        return true;
      }
    }
    state.confirm = featureMismatchMessage();
    state.confirmError = true;
    emit();
    return false;
  }

  function goTry() {
    if (state.chapter !== "b1" || !state.salon.ready) return false;
    state.chapter = "b2";
    state.phase = "play";
    state.salonTab = "book";
    state.confirm = "";
    state.confirmError = false;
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
    state.confirmError = false;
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
    if (state.phase !== "direct" && state.chapter === "b4" && state.cancelledOnce && tab === "book") state.checkedSlot = true;
    emit();
    return true;
  }

  function pick(field, value) {
    if (state.phase === "direct") return false;
    if (!hasOwn(state.pick, field)) return false;
    state.pick[field] = value;
    state.refuse = "";
    emit();
    return true;
  }

  function book() {
    if (state.phase === "direct") return false;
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
    if ((state.features.chair === "fixed" || state.chapter === "b2" || hasGhost(time, stylist)) && taken) {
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
    if (state.chapter === "b2") {
      state.firstBooking = true;
      state.salonTab = "mine";
    }
    emit();
    return true;
  }

  function cancel(id) {
    if (state.phase === "direct") return false;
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
      enterChapter("b4", 75);
      return true;
    }
    if (state.chapter === "b4") {
      if (!state.features.cancelFreesSlot) {
        state.feedback = FEEDBACK.b4;
        state.phase = "feedback";
        emit();
        return true;
      }
      enterChapter("b5", 85);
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
      state.confirmError = false;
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
    state.confirmError = false;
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
    state.phase = state.needsFix ? "fixing" : "try";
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
    state.refuse = "";
    state.pick = { service: state.salon.services[0] ? state.salon.services[0].name : "", time: "", name: "", stylist: "Murat" };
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
    state.confirmError = false;
    state.whisper = "";
    state.hint = "";
    state.feedback = null;
    state.firstBooking = false;
    state.freePlay = false;
    state.triedBusy = false;
    state.triedFree = false;
    state.cancelledOnce = false;
    state.checkedSlot = false;
    state.needsFix = false;
    state.nameFresh = false;
    emit();
    return true;
  }

  function slotState(time, stylist) {
    const who = stylist || state.pick.stylist;
    if (state.chapter === "b3") return "free";
    if (state.chapter === "b4") return hasGhost(time, who) ? "busy" : "free";
    if (state.chapter === "b5" && state.features.chair === "off") return "free";
    return occupying(time, who) ? "busy" : "free";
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
    APP_VERSION, SETTLE_MS, HINT_DELAY_MS, COLORS, KNOWN_SERVICES, OUT_OF_SCOPE, NAME_TOO_LONG, NAME_UNREADABLE, WHISPER,
    parseSetup, applySetup, parseDuration, parseSalonName, extractSalonName, extractColor, extractServices,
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
    if (s.phase === "feedback") {
      if (s.chapter === "b4") return COPY.lockB4;
      if (s.chapter === "b5") return COPY.lockB5;
      return COPY.lockB3;
    }
    if (s.chapter === "b1") return s.salon.ready ? COPY.b1ready : COPY.b1empty;
    if (s.chapter === "b2") return s.firstBooking ? COPY.b2after : COPY.b2before;
    if (s.chapter === "b3") return s.features.cancelWorks ? COPY.b3fixed : (s.phase === "direct" ? COPY.b3direct : COPY.b3try);
    if (s.chapter === "b4") return s.features.cancelFreesSlot && s.features.stylists ? COPY.b4fixed : (s.phase === "direct" ? COPY.b4direct : COPY.b4try);
    if (s.chapter === "b5") return s.features.chair === "fixed" ? COPY.b5fixed : (s.phase === "direct" ? COPY.b5direct : COPY.b5try);
    if (s.chapter === "final") return COPY.final;
    return COPY.b1empty;
  }

  function stepLabel(s) {
    if (s.chapter === "final") return "Hazır";
    if (s.chapter === "b1") return "Kuruluyor";
    return "Deniyorsun";
  }

  function renderSalon(s) {
    const root = byId("salon-app");
    const frame = byId("salon-frame");
    frame.dataset.salonColor = s.salon.color || "adacayi";
    frame.dataset.empty = s.salon.ready ? "false" : "true";
    root.replaceChildren();

    const head = el("div", "salon-head");
    const name = el("span", "salon-name" + (s.salon.ready ? "" : " is-placeholder") + (s.nameFresh ? " is-fresh" : ""), s.salon.ready ? s.salon.name : "Salonun");
    head.append(name);
    root.append(head);

    if (!s.salon.ready) {
      root.append(el("p", "phone-empty", "Salon adın burada görünecek."));
      return;
    }

    const previewOnly = (s.chapter === "b3" || s.chapter === "b4" || s.chapter === "b5") && s.phase === "direct";
    root.dataset.preview = previewOnly ? "true" : "false";
    const showTabs = s.chapter !== "b1";
    if (showTabs) {
      const tabs = el("div", "salon-tabs");
      [["book", "Randevu al"], ["mine", "Randevularım"]].forEach(([id, label]) => {
        const btn = el("button", "", label);
        btn.type = "button";
        btn.setAttribute("aria-selected", s.salonTab === id ? "true" : "false");
        btn.dataset.tab = id;
        tabs.append(btn);
      });
      root.append(tabs);
    }

    const body = el("div", "salon-body");
    if (s.chapter === "b1" || s.salonTab === "book") renderBook(body, s, previewOnly);
    else renderMine(body, s, previewOnly);
    root.append(body);

    if (s.chapter !== "b1" && s.salonTab === "book") {
      const confirm = el("button", "salon-go", "Randevuyu al");
      confirm.type = "button";
      confirm.dataset.action = "book";
      if ((s.chapter === "b2" && !s.firstBooking) || s.freePlay) confirm.dataset.primary = "";
      confirm.disabled = previewOnly || !(s.pick.service && s.pick.time && clipCustomer(s.pick.name) && (!s.features.stylists || s.pick.stylist));
      root.append(confirm);
    }
  }

  function renderBook(body, s, previewOnly) {
    if (s.chapter === "b1") {
      s.salon.services.forEach(service => {
        const row = el("div", "svc");
        row.append(el("span", "", service.name), el("span", "mins", service.minutes + " dk"));
        body.append(row);
      });
      return;
    }

    const b5Preview = s.chapter === "b5" && s.phase === "direct";
    if (s.refuse) body.append(el("p", "refuse", s.refuse));

    if (b5Preview) {
      const activeService = s.salon.services.find(item => item.name === s.pick.service) || s.salon.services[0];
      const activeStylist = s.pick.stylist || STYLISTS[0];
      const summary = el("div", "pick-summary");
      summary.append(
        el("span", "", activeStylist + " · " + (activeService ? activeService.name : "")),
        el("span", "mins", activeService ? activeService.minutes + " dk" : "")
      );
      body.append(summary);
    } else {
      if (s.features.stylists) {
        body.append(el("p", "salon-label", "Kuaför"));
        const grid = el("div", "stylist-grid");
        STYLISTS.forEach(name => {
          const on = !previewOnly && s.pick.stylist === name;
          const node = el(previewOnly ? "div" : "button", "stylist" + (on ? " is-on" : "") + (previewOnly ? " is-preview" : ""));
          if (!previewOnly) {
            node.type = "button";
            node.dataset.stylist = name;
            node.setAttribute("aria-pressed", on ? "true" : "false");
            if (on) node.append(choiceCheck());
          }
          node.append(el("span", "", name));
          grid.append(node);
        });
        body.append(grid);
      }

      body.append(el("p", "salon-label", "İşlem"));
      s.salon.services.forEach(service => {
        if (previewOnly) {
          const row = el("div", "svc is-preview");
          row.append(el("span", "", service.name), el("span", "mins", service.minutes + " dk"));
          body.append(row);
          return;
        }
        const on = s.pick.service === service.name;
        const btn = el("button", "svc" + (on ? " is-on" : ""));
        btn.type = "button";
        btn.dataset.service = service.name;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        const label = el("span", "svc-label");
        if (on) label.append(checkMark());
        label.append(el("span", "", service.name));
        btn.append(label, el("span", "mins", service.minutes + " dk"));
        body.append(btn);
      });
    }

    body.append(el("p", "salon-label", "Yarın için saat"));
    const slots = el("div", "slot-grid");
    game.times().forEach(time => {
      const busy = game.slotState(time, s.pick.stylist) === "busy";
      const on = !previewOnly && s.pick.time === time;
      const node = el(previewOnly ? "div" : "button", "slot" + (on ? " is-on" : "") + (busy ? " is-busy" : "") + (previewOnly ? " is-preview" : ""));
      node.dataset.time = time;
      if (!previewOnly) {
        node.type = "button";
        node.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) node.append(choiceCheck());
      }
      node.append(el("span", "", busy ? time + " Dolu" : time));
      slots.append(node);
    });
    body.append(slots);

    if (previewOnly) return;

    body.append(el("p", "salon-label", "Adın"));
    const names = el("div", "name-grid");
    SAMPLE_NAMES.forEach(name => {
      const on = s.pick.name === name;
      const btn = el("button", "name-chip" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.name = name;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) btn.append(choiceCheck());
      btn.append(el("span", "", name));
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
  }

  function renderMine(body, s, previewOnly) {
    if (!s.bookings.length) {
      body.append(el("p", "salon-label", "Henüz randevu yok."));
      return;
    }
    body.append(el("p", "salon-label", "Yarın"));
    const sorted = s.bookings.slice().sort((a, b) => String(a.time).localeCompare(String(b.time)));
    sorted.forEach(item => {
      const row = el("div", "book-row");
      row.append(el("span", "book-time", item.time));
      const info = el("div", "book-info");
      info.append(el("strong", "book-customer", item.customer));
      info.append(el("span", "book-service", item.service));
      if (item.stylist) info.append(el("span", "book-stylist", item.stylist));
      row.append(info);
      if (s.features.cancel) {
        const btn = el("button", "btn-cancel", "İptal et");
        btn.type = "button";
        btn.dataset.cancel = item.id;
        if (previewOnly) btn.disabled = true;
        row.append(btn);
      }
      body.append(row);
    });
  }

  function checkMark() {
    const mark = el("span", "svc-check");
    mark.setAttribute("aria-hidden", "true");
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    const use = doc.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#icon-check");
    svg.append(use);
    mark.append(svg);
    return mark;
  }

  function choiceCheck() {
    const mark = el("span", "choice-check");
    mark.setAttribute("aria-hidden", "true");
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    const use = doc.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#icon-check");
    svg.append(use);
    mark.append(svg);
    return mark;
  }

  function renderShareCard(s) {
    const frame = byId("salon-frame");
    frame.dataset.salonColor = s.salon.color || "adacayi";
    frame.dataset.empty = "false";
    const root = byId("salon-app");
    root.replaceChildren();
    const head = el("div", "salon-head");
    head.append(el("span", "salon-name", s.salon.name));
    const card = el("div", "share-card");
    card.id = "share-card";
    const body = el("div", "share-body");

    const svcSection = el("div", "final-section");
    svcSection.append(el("h2", "final-heading", "Hizmetler"));
    const list = el("ul", "share-services");
    s.salon.services.forEach(service => {
      const item = el("li");
      item.append(el("span", "", service.name), el("span", "mins", service.minutes + " dk"));
      list.append(item);
    });
    svcSection.append(list);
    body.append(svcSection);

    if (s.features.stylists) {
      const stSection = el("div", "final-section");
      stSection.append(el("h2", "final-heading", "Kuaförler"));
      const stylists = el("ul", "final-stylists");
      STYLISTS.forEach(name => {
        stylists.append(el("li", "", name));
      });
      stSection.append(stylists);
      body.append(stSection);
    }

    const added = [];
    if (s.features.cancel) added.push("Randevu iptali");
    if (s.features.stylists) added.push("Kuaför seçimi");
    if (s.features.chair === "fixed") added.push("Dolu saatler kapalı");
    if (added.length) {
      const featSection = el("div", "final-section");
      featSection.append(el("h2", "final-heading", "Eklediklerin"));
      const featList = el("ul", "final-features");
      added.forEach(label => {
        const item = el("li");
        item.append(checkMark(), el("span", "", label));
        featList.append(item);
      });
      featSection.append(featList);
      body.append(featSection);
    }

    card.append(body);
    root.append(head, card);
  }

  function fillExamples(host, lines) {
    host.replaceChildren();
    lines.forEach(line => {
      const btn = el("button", "example", line);
      btn.type = "button";
      btn.dataset.example = line;
      host.append(btn);
    });
  }

  function setPrimary(node, on) {
    if (!node) return;
    if (on) node.setAttribute("data-primary", "");
    else node.removeAttribute("data-primary");
  }

  let changeOpen = false;
  let needOpen = false;

  function draw() {
    const s = game.state;
    const onCover = s.chapter === "cover";
    const onLock = s.phase === "feedback";
    cover.hidden = !onCover;
    stage.hidden = onCover;
    app.dataset.mode = onCover ? "cover" : (onLock ? "lock" : "play");
    const theme = doc.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", onCover ? "#FFDA4A" : (onLock ? "#17191F" : "#F4F5F7"));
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
    title.hidden = !!s.freePlay;
    byId("guide-sub").hidden = true;

    const whisper = byId("whisper");
    whisper.hidden = !s.whisper || onLock;
    whisper.textContent = s.whisper || "";

    byId("need-line").hidden = true;

    const feedback = byId("feedback-card");
    feedback.hidden = !onLock;
    const onFinal = s.chapter === "final" && !s.freePlay;
    const showPhone = !onLock && (s.chapter === "b1" || s.chapter === "b2" || s.freePlay || onFinal || s.phase === "direct" || s.phase === "try" || s.phase === "fixing");
    byId("salon-frame").hidden = !showPhone;
    byId("final-panel").hidden = !onFinal;
    if (onLock && s.feedback) {
      byId("feedback-from").textContent = s.feedback.from;
      byId("feedback-text").textContent = s.feedback.text;
      byId("feedback-card").querySelector(".phone").dataset.salonColor = s.salon.color || "adacayi";
    }
    if (onFinal) renderShareCard(s);
    else if (!byId("salon-frame").hidden) renderSalon(s);

    const confirm = byId("confirm-line");
    confirm.hidden = !s.confirm || onLock || s.chapter === "final";
    confirm.textContent = s.confirm || "";
    confirm.classList.toggle("is-error", !!s.confirmError);

    const direct = byId("direct-tools");
    const readyTools = byId("ready-tools");
    const needTools = byId("need-tools");
    const tryTools = byId("try-tools");
    const primary = byId("primary-btn");
    const shareBtn = byId("share-button");
    const againBtn = byId("again-btn");
    const restartBtn = byId("restart-btn");
    const cardBtn = byId("card-btn");
    const drawer = byId("drawer");
    drawer.hidden = false;

    direct.hidden = true;
    readyTools.hidden = true;
    needTools.hidden = true;
    tryTools.hidden = true;
    primary.hidden = true;
    shareBtn.hidden = true;
    againBtn.hidden = true;
    restartBtn.hidden = true;
    cardBtn.hidden = true;
    primary.className = "btn btn-action";
    setPrimary(byId("apply-btn"), false);
    setPrimary(byId("change-apply"), false);
    setPrimary(byId("need-apply"), false);
    setPrimary(byId("fix-apply"), false);
    setPrimary(primary, false);

    if (onLock) {
      primary.hidden = false;
      primary.textContent = "Uygulamaya dön";
      primary.dataset.go = "resume";
      setPrimary(primary, true);
      return;
    }

    if (s.freePlay) {
      byId("card-btn").hidden = false;
      return;
    }

    if (s.chapter === "b1" && !s.salon.ready) {
      direct.hidden = false;
      byId("guide-input").placeholder = "Lale, bakım ve mürdüm";
      byId("apply-btn").textContent = "Kur";
      fillExamples(byId("examples"), EXAMPLES.b1start);
      setPrimary(byId("apply-btn"), true);
    } else if (s.chapter === "b1" && s.salon.ready) {
      readyTools.hidden = false;
      byId("change-box").hidden = !changeOpen;
      if (changeOpen) {
        byId("change-apply").textContent = "Güncelle";
        setPrimary(byId("change-apply"), true);
      } else {
        primary.hidden = false;
        primary.textContent = "Dene";
        primary.dataset.go = "try";
        setPrimary(primary, true);
      }
    } else if (s.chapter === "b2" && !s.firstBooking) {
      drawer.hidden = true;
    } else if (s.chapter === "b2" && s.firstBooking) {
      primary.hidden = false;
      primary.textContent = "Devam";
      primary.dataset.go = "next";
      setPrimary(primary, true);
      againBtn.hidden = false;
    } else if (s.phase === "direct") {
      needTools.hidden = false;
      byId("need-box").hidden = !needOpen;
      if (needOpen) {
        const lines = s.chapter === "b3" ? EXAMPLES.b3 : s.chapter === "b4" ? EXAMPLES.b4 : EXAMPLES.b5;
        fillExamples(byId("need-examples"), lines);
        setPrimary(byId("need-apply"), true);
      } else {
        primary.hidden = false;
        primary.textContent = s.chapter === "b3" ? "İptali ekle"
          : s.chapter === "b4" ? "Kuaför seçimi ekle"
          : "Dolu saatleri kapat";
        primary.dataset.go = "add";
        setPrimary(primary, true);
      }
    } else if (s.phase === "try" || s.phase === "fixing") {
      tryTools.hidden = false;
      byId("fix-box").hidden = !s.needsFix;
      primary.hidden = false;
      primary.textContent = "Müşterilere aç";
      primary.dataset.go = "open";
      if (s.needsFix) {
        const lines = s.chapter === "b3" ? EXAMPLES.b3fix : s.chapter === "b4" ? EXAMPLES.b4fix : EXAMPLES.b5fix;
        fillExamples(byId("fix-examples"), lines);
        setPrimary(byId("fix-apply"), true);
        primary.className = "btn btn-outline";
        setPrimary(primary, false);
      } else {
        setPrimary(primary, true);
      }
    } else if (s.chapter === "final") {
      primary.hidden = false;
      primary.textContent = "Uygulamayı aç";
      primary.dataset.go = "use";
      setPrimary(primary, true);
      shareBtn.hidden = false;
      restartBtn.hidden = false;
    }

    if (s.updateFlash) {
      if (flashTimer) win.clearTimeout(flashTimer);
      flashTimer = win.setTimeout(() => { s.updateFlash = false; s.nameFresh = false; }, UPDATE_MS);
    }
  }

  function bindShare() {
    const button = byId("share-button");
    const status = byId("share-status");
    const share = byId("share");
    let mode = win.isSecureContext && win.navigator && typeof win.navigator.share === "function" ? "share" : "copy";
    let pending = false;
    const paint = () => { button.textContent = "Paylaş"; };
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
    byId("need-apply").disabled = !byId("need-input").value.trim();
    byId("fix-apply").disabled = !byId("fix-input").value.trim();
  }

  function featureLine(chapter) {
    if (chapter === "b3") return "İptal ekle";
    if (chapter === "b4") return "Kuaför seçimi ekle";
    return "Dolu saatleri kapat";
  }

  function clearInputs() {
    ["guide-input", "change-input", "need-input", "fix-input"].forEach(id => {
      const node = byId(id);
      if (!node) return;
      node.value = "";
      node.removeAttribute("aria-invalid");
    });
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
      const ok = game.applyInstruction(t.dataset.example);
      if (ok) {
        clearInputs();
        changeOpen = false;
        needOpen = false;
        draw();
      }
      syncApply();
      return;
    }
    if (t.dataset.action === "apply") {
      const input = byId("guide-input");
      const ok = game.applyInstruction(input.value);
      if (ok) {
        input.value = "";
        input.removeAttribute("aria-invalid");
      } else {
        input.setAttribute("aria-invalid", "true");
        input.focus({ preventScroll: true });
      }
      syncApply();
      return;
    }
    if (t.dataset.action === "apply-change") {
      const input = byId("change-input");
      const ok = game.applyInstruction(input.value);
      if (ok) {
        input.value = "";
        input.removeAttribute("aria-invalid");
        changeOpen = false;
        draw();
      } else {
        input.setAttribute("aria-invalid", "true");
        input.focus({ preventScroll: true });
      }
      syncApply();
      return;
    }
    if (t.dataset.action === "apply-need") {
      const input = byId("need-input");
      const ok = game.applyInstruction(input.value);
      if (ok) {
        input.value = "";
        input.removeAttribute("aria-invalid");
        needOpen = false;
        draw();
      } else {
        input.setAttribute("aria-invalid", "true");
        input.focus({ preventScroll: true });
      }
      syncApply();
      return;
    }
    if (t.dataset.action === "apply-fix") {
      const input = byId("fix-input");
      const ok = game.applyInstruction(input.value);
      if (ok) {
        input.value = "";
        input.removeAttribute("aria-invalid");
      } else {
        input.setAttribute("aria-invalid", "true");
        input.focus({ preventScroll: true });
      }
      syncApply();
      return;
    }
    if (t.dataset.action === "open-change") { changeOpen = !changeOpen; draw(); return; }
    if (t.dataset.action === "open-need") { needOpen = !needOpen; draw(); return; }
    if (t.dataset.action === "resume" || t.dataset.go === "resume") { game.resume(); return; }
    if (t.dataset.action === "use-app" || t.dataset.go === "use") { game.useApp(); return; }
    if (t.dataset.action === "restart") { changeOpen = false; needOpen = false; clearInputs(); game.restart(); settle(); return; }
    if (t.dataset.go === "try") { game.goTry(); settle(); byId("guide-title").focus({ preventScroll: true }); return; }
    if (t.dataset.go === "next") { game.nextFeature(); settle(); byId("guide-title").focus({ preventScroll: true }); return; }
    if (t.dataset.go === "open") { game.openToCustomers(); settle(); return; }
    if (t.dataset.go === "add") { needOpen = false; clearInputs(); game.applyInstruction(featureLine(game.state.chapter)); settle(); return; }
    if (t.dataset.go === "card") { game.state.freePlay = false; game.state.phase = "final"; draw(); return; }
    if (t.dataset.tab) { game.setTab(t.dataset.tab); return; }
    if (t.dataset.service) { game.pick("service", t.dataset.service); return; }
    if (t.dataset.time) { game.pick("time", t.dataset.time); return; }
    if (t.dataset.name) { game.pick("name", t.dataset.name); return; }
    if (t.dataset.stylist) { game.pick("stylist", t.dataset.stylist); return; }
    if (t.dataset.action === "book") { game.book(); return; }
    if (t.dataset.action === "again") { game.state.lastBooked = null; game.state.salonTab = "book"; game.state.firstBooking = true; draw(); return; }
    if (t.dataset.cancel) { game.cancel(t.dataset.cancel); return; }
  });

  stage.addEventListener("input", event => {
    if (["guide-input", "change-input", "need-input", "fix-input"].indexOf(event.target.id) !== -1) {
      event.target.removeAttribute("aria-invalid");
      syncApply();
    }
    if (event.target.dataset.customer && game) {
      if (game.state.phase === "direct") return;
      const value = clipCustomer(event.target.value);
      game.state.pick.name = value;
      stage.querySelectorAll(".name-chip.is-on").forEach(chip => {
        chip.classList.remove("is-on");
        chip.setAttribute("aria-pressed", "false");
        const mark = chip.querySelector(".choice-check");
        if (mark) mark.remove();
      });
      const go = stage.querySelector(".salon-go");
      if (go && game.state.phase !== "direct") {
        const s = game.state;
        go.disabled = !(s.pick.service && s.pick.time && value && (!s.features.stylists || s.pick.stylist));
      }
    }
  });

  stage.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    const map = { "guide-input": "apply", "change-input": "apply-change", "need-input": "apply-need", "fix-input": "apply-fix" };
    const action = map[event.target.id];
    if (!action) return;
    event.preventDefault();
    const btn = stage.querySelector('[data-action="' + action + '"]');
    if (btn) btn.click();
  });

  game = createGame({ onChange: draw });
  bindShare();
  draw();
  settle();
}

if (typeof document !== "undefined") mountApp(document);
