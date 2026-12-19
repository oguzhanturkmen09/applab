"use strict";
// AppLab v5 mantık testleri. Çalıştırma: node tests/logic.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const A = require(path.join(root, "app.js"));

let passed = 0;
let failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("ok  " + name); } catch (e) {
    failed++; process.exitCode = 1;
    console.error("HATA " + name + "\n  " + (e.stack || e.message).split("\n").slice(0, 4).join("\n  "));
  }
}

function newGame() {
  const timers = [];
  const game = A.createGame({ setTimer: fn => timers.push(fn) });
  game.flush = () => { while (timers.length) timers.shift()(); };
  return game;
}

function setupSalon(game, text) {
  game.start();
  assert.ok(game.applyInstruction(text || EXAMPLES_DEFNE));
}

const EXAMPLES_DEFNE = "Adı Defne Saç Stüdyosu olsun, saç kesimi ve fön için randevu alınsın.";

function book(game, time, name, stylist) {
  const service = game.state.salon.services[0].name;
  game.pick("service", service);
  game.pick("time", time);
  game.pick("name", name || "Selin");
  if (stylist) game.pick("stylist", stylist);
  return game.book();
}

function toB2(game) {
  setupSalon(game);
  assert.ok(game.goTry());
}

function toB3(game) {
  toB2(game);
  assert.ok(book(game, "14:00", "Selin"));
  assert.ok(game.nextFeature());
}

function addCancel(game) {
  assert.ok(game.applyInstruction("İptal düğmesi ekle"));
}

function fixCancel(game) {
  assert.ok(game.applyInstruction("İptal düğmesine basınca randevu silinmiyor, düzelt"));
}

function toB4(game) {
  toB3(game);
  addCancel(game);
  fixCancel(game);
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b4");
}

function addStylist(game) {
  assert.ok(game.applyInstruction("Murat veya Ece seçilebilsin"));
}

function fixStylistCancel(game) {
  assert.ok(game.applyInstruction("İptal ettiğim saat hâlâ dolu görünüyor, düzelt"));
}

function toB5(game) {
  toB4(game);
  addStylist(game);
  book(game, "14:00", "Mert", "Murat");
  const id = game.state.bookings.find(b => b.customer === "Mert").id;
  game.cancel(id);
  game.setTab("book");
  fixStylistCancel(game);
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b5");
}

test("sürüm 2026-12-19-v5 ve eski yardımcılar duruyor", () => {
  assert.strictEqual(A.APP_VERSION, "2026-12-19-v5");
  assert.strictEqual(A.SETTLE_MS, 300);
  assert.strictEqual(A.hasOwn({ a: 1 }, "a"), true);
  assert.ok(A.keepLastWords("Bu uzun bir cümle örneğidir burada").includes("\u00a0"));
});

test("B1 özel salon adı, tırnak ve unvan yakalanır", () => {
  assert.strictEqual(A.extractSalonName("Adı Defne Saç Stüdyosu olsun"), "Defne Saç Stüdyosu");
  assert.strictEqual(A.extractSalonName('Salonun adı "Lale Bahçe" olsun'), "Lale Bahçe");
  assert.ok(/Nehir/.test(A.extractSalonName("Adı Nehir Kuaför olsun")));
  assert.ok(A.extractSalonName("Adı Defne Saç Stüdyosu olsun").length <= 28);
});

test("B1 kısa çipler salon adını kurar", () => {
  const defne = A.parseSetup("Defne, kesim ve fön", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(defne.name, "Defne");
  assert.ok(defne.add.some(s => s.name === "Saç Kesimi"));
  const nehir = A.parseSetup("Nehir, kiremit", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(nehir.name, "Nehir");
  assert.strictEqual(nehir.color, "kiremit");
});

test("B1 doğal salon adı olsun olmadan ve genel unvan tek başına değil", () => {
  assert.strictEqual(A.extractSalonName("Kadın kuaförü açıyorum, adı Melis"), "Melis");
  assert.strictEqual(A.extractSalonName("Adı Defne, kesim ekle"), "Defne");
  assert.strictEqual(A.extractSalonName("İsmi Nehir"), "Nehir");
  assert.strictEqual(A.extractSalonName("Salonun adı Lale"), "Lale");
  assert.strictEqual(A.extractSalonName("Benim adım Ahmet, erkek kuaförüyüm"), "Ahmet");
  assert.strictEqual(A.extractSalonName("Kadın kuaförü"), "");
  assert.strictEqual(A.extractSalonName("Erkek kuaförü"), "");
});

test("B1 yeni renk tonları ve eşanlamlılar", () => {
  assert.strictEqual(A.extractColor("Mavi olsun"), "gece");
  assert.strictEqual(A.extractColor("Mor olsun"), "murdu");
  assert.strictEqual(A.extractColor("Siyah olsun"), "komur");
  assert.ok(A.COLORS.murdu && A.COLORS.komur);
});

test("B1 saç sakal yıkama ve olumsuzlama ile karma düzenleme", () => {
  const setup = A.parseSetup("Benim adım Ahmet, erkek kuaförüyüm, saç sakal yıkama", { name: "", color: "adacayi", services: [], ready: false });
  assert.ok(setup.ok);
  assert.strictEqual(setup.name, "Ahmet");
  const names = setup.add.map(s => s.name);
  assert.ok(names.includes("Saç Kesimi"));
  assert.ok(names.includes("Sakal"));
  assert.ok(names.includes("Yıkama"));
  const game = newGame();
  setupSalon(game);
  game.applyInstruction("boya ekle");
  game.applyInstruction("Boya istemiyorum, bakım olsun");
  assert.ok(!game.state.salon.services.some(s => s.name === "Boya"));
  assert.ok(game.state.salon.services.some(s => s.name === "Bakım"));
  setupSalon(newGame());
  const swap = newGame();
  setupSalon(swap);
  swap.applyInstruction("Fönü çıkar, röfle ekle");
  assert.ok(!swap.state.salon.services.some(s => /Fön/.test(s.name)));
  assert.ok(swap.state.salon.services.some(s => s.name === "Röfle"));
});

test("B1 kapsam dışı çalışma saati ve yönlendirici mesajlar", () => {
  const hours = A.parseSetup("Pazarları kapalı olsun, sabah 9 akşam 8", { ready: false, services: [] });
  assert.strictEqual(hours.ok, false);
  assert.strictEqual(hours.outOfScope, true);
  assert.strictEqual(hours.message, A.OUT_OF_SCOPE);
  const vague = A.parseSetup("şunu bir düzenle", { ready: false, services: [] });
  assert.strictEqual(vague.ok, false);
  assert.ok(vague.message.includes("kesim, boya, yıkama"));
});

test("B1 açık uçlu hizmet, süre ve fiyatın yok sayılması", () => {
  const services = A.extractServices("saç kesimi 50 dk, keratin bakımı ekle ve ombre 1 saat");
  const names = services.map(s => s.name);
  assert.ok(names.includes("Saç Kesimi"));
  assert.ok(names.some(n => /Keratin|Ombre/.test(n)));
  const priced = A.parseSetup("saç kesimi 400 TL ekle", { name: "", color: "adacayi", services: [], ready: false });
  assert.ok(priced.ok);
  assert.ok(priced.add.some(s => s.name === "Saç Kesimi"));
  assert.ok(!JSON.stringify(priced).includes("400"));
});

test("B1 renk tonları ve çıkarma", () => {
  assert.strictEqual(A.extractColor("renkler sıcak kiremit olsun"), "kiremit");
  assert.strictEqual(A.extractColor("doğal ferah yeşil"), "adacayi");
  assert.strictEqual(A.extractColor("koyu lacivert gece modern"), "gece");
  const game = newGame();
  setupSalon(game);
  assert.ok(game.state.salon.services.some(s => s.name === "Fön & Şekillendirme"));
  game.applyInstruction("fönü kaldır");
  assert.ok(!game.state.salon.services.some(s => /Fön/.test(s.name)));
});

test("B1 kapsam dışı istek sahte ekleme yapmaz", () => {
  const parsed = A.parseSetup("SMS bildirimi ve online ödeme ekle", { ready: false, services: [] });
  assert.strictEqual(parsed.ok, false);
  assert.strictEqual(parsed.outOfScope, true);
  assert.strictEqual(parsed.message, A.OUT_OF_SCOPE);
  const game = newGame();
  game.start();
  assert.strictEqual(game.applyInstruction("SMS bildirimi ekle"), false);
  assert.strictEqual(game.state.salon.ready, false);
  assert.strictEqual(game.state.confirm, A.OUT_OF_SCOPE);
});

test("B1 kişiselleştirme B2 ve final paylaşımında korunur", () => {
  const game = newGame();
  setupSalon(game, "Adı Nehir Kuaför olsun; saç kesimi, boya ve bakım olsun, sıcak kiremit tonunda görünsün.");
  assert.ok(/Nehir/.test(game.state.salon.name));
  assert.strictEqual(game.state.salon.color, "kiremit");
  assert.ok(game.state.salon.services.some(s => s.name === "Boya"));
  game.goTry();
  assert.strictEqual(game.state.salon.color, "kiremit");
  assert.ok(A.shareMessage(game.state.salon).includes(game.state.salon.name));
});

test("B2 ilk randevu Dolu ve erken müşteriye aç yok", () => {
  const game = newGame();
  toB2(game);
  assert.strictEqual(game.openToCustomers(), false);
  assert.ok(book(game, "14:00", "Selin"));
  assert.strictEqual(game.slotState("14:00"), "busy");
  assert.strictEqual(game.state.bookings.length, 1);
  assert.ok(game.nextFeature());
  assert.strictEqual(game.state.chapter, "b3");
});

test("B3 önce dene: iptal tepkisiz, düzelt, aç", () => {
  const game = newGame();
  toB3(game);
  addCancel(game);
  const id = game.state.bookings.find(b => b.customer === "Ayşe").id;
  assert.strictEqual(game.cancel(id), false);
  assert.ok(game.state.bookings.some(b => b.id === id));
  game.flush();
  assert.ok(game.state.hint);
  game.cancel(id);
  assert.strictEqual(game.state.whisper, A.WHISPER);
  fixCancel(game);
  assert.ok(game.cancel(id));
  assert.ok(!game.state.bookings.some(b => b.customer === "Ayşe"));
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b4");
});

test("B3 erken açılış yargısız müşteri notuyla döner", () => {
  const game = newGame();
  toB3(game);
  addCancel(game);
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.phase, "feedback");
  assert.ok(/Ayşe/.test(game.state.feedback.from));
  assert.ok(game.resume());
  fixCancel(game);
  const id = game.state.bookings.find(b => b.customer === "Ayşe").id;
  assert.ok(game.cancel(id));
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b4");
});

test("B4 kuaför seçimi çalışır, iptal saati Dolu bırakır", () => {
  const game = newGame();
  toB4(game);
  addStylist(game);
  assert.ok(book(game, "14:00", "Mert", "Murat"));
  const id = game.state.bookings.find(b => b.customer === "Mert").id;
  assert.ok(game.cancel(id));
  assert.ok(!game.state.bookings.some(b => b.id === id));
  assert.strictEqual(game.slotState("14:00", "Murat"), "busy");
  assert.strictEqual(game.slotState("14:00", "Ece"), "free");
  game.setTab("book");
  assert.strictEqual(game.state.checkedSlot, true);
  fixStylistCancel(game);
  assert.strictEqual(game.slotState("14:00", "Murat"), "free");
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b5");
});

test("B4 erken açılış Mert mesajı", () => {
  const game = newGame();
  toB4(game);
  addStylist(game);
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.phase, "feedback");
  assert.ok(/hâlâ dolu/.test(game.state.feedback.text));
  game.resume();
  fixStylistCancel(game);
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b5");
});

test("B5 dolu 10:30 ve boş 11:00 birlikte denenir", () => {
  const game = newGame();
  toB5(game);
  assert.ok(game.applyInstruction("Aynı kuaförde dolu saate ikinci randevu yazılmasın."));
  assert.strictEqual(game.state.features.chair, "broken");
  game.pick("stylist", "Murat");
  assert.strictEqual(book(game, "10:30", "Zeynep", "Murat"), false);
  assert.strictEqual(book(game, "11:00", "Zeynep", "Murat"), false);
  assert.strictEqual(game.state.triedBusy, true);
  assert.strictEqual(game.state.triedFree, true);
  assert.ok(game.applyInstruction("Boş saate de randevu alınamıyor, düzelt"));
  assert.strictEqual(game.state.features.chair, "fixed");
  assert.strictEqual(book(game, "10:30", "Zeynep", "Murat"), false);
  assert.ok(book(game, "11:00", "Can", "Murat"));
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "final");
});

test("B5 yalnız bir saat veya denemeden açılış Zeynep notu", () => {
  const game = newGame();
  toB5(game);
  game.applyInstruction("tek koltuk kuralı ekle, dolu saate ikinci randevu yazılmasın");
  game.pick("stylist", "Murat");
  book(game, "10:30", "Zeynep", "Murat");
  game.applyInstruction("Boş saate de randevu alınamıyor, düzelt");
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.phase, "feedback");
  assert.ok(/11:00/.test(game.state.feedback.text));
  game.resume();
  book(game, "11:00", "Can", "Murat");
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "final");
});

test("ilerleme geri gitmez, finalde karne yok, paylaşım metni salon adını taşır", () => {
  const game = newGame();
  const marks = [];
  const watch = () => marks.push(game.state.progress);
  toB5(game);
  watch();
  game.applyInstruction("dolu saate ikinci randevu yazılmasın");
  game.pick("stylist", "Murat");
  book(game, "10:30", "A", "Murat");
  book(game, "11:00", "B", "Murat");
  game.applyInstruction("düzelt boş saat");
  game.openToCustomers();
  watch();
  for (let i = 1; i < marks.length; i++) assert.ok(marks[i] >= marks[i - 1]);
  assert.strictEqual(game.state.chapter, "final");
  assert.ok(!/puan|skor|anket/.test(JSON.stringify(A.COPY)));
});

test("özellik cümleleri benzer anlamda tetiklenir", () => {
  assert.ok(A.wantsCancel("iptal tuşu ekle"));
  assert.ok(A.wantsCancel("Müşteri randevusunu geri alabilsin"));
  assert.ok(A.wantsStylist("Personel seçimi ekle"));
  assert.ok(A.wantsChair("Saatler çakışmasın"));
  assert.ok(A.wantsFix("Düğme bozuk"));
  assert.ok(A.wantsFix("Saat boşalmıyor"));
  assert.ok(A.wantsFix("11:00 açılmıyor"));
});

test("paylaşım metni dürüst kur ve dene vaadi", () => {
  const game = newGame();
  setupSalon(game);
  assert.match(A.shareMessage(game.state.salon), /kurup test ettim/);
  assert.ok(!A.shareMessage(game.state.salon).includes("sözlerimle"));
});

test("statik kurallar: Object.hasOwn ve :has() yok, dış ağ yok, 3 dosya", () => {
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!/Object\.hasOwn\b/.test(js));
  assert.ok(/Object\.prototype\.hasOwnProperty\.call/.test(js));
  assert.ok(!/:has\(/.test(css + html));
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(js + html));
  assert.ok(!/url\(\s*["']?https?:/.test(css));
  assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)\b/.test(js));
  assert.ok(/font-family: "Jakarta"/.test(css) && /font-family: "Bricolage"/.test(css), "gömülü Jakarta ve Bricolage durmalı");
  assert.ok(/--display: "Bricolage"/.test(css) && /--font: "Jakarta"/.test(css));
  assert.ok(!/#F4F1EC|#1B4D3E|#FFFAEF/.test(css + html), "eski soluk palet kalmamalı");
  assert.ok(/#FFDA4A/.test(css) && /#F4F5F7/.test(css));
  assert.ok(!/\.vitrine|\.skel/.test(html + css));
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map(m => m[1]).filter(r => !r.startsWith("data:"));
  assert.deepStrictEqual(refs.sort(), ["app.js", "styles.css"]);
});

console.log(`\n${passed} test geçti${failed ? ", " + failed + " test kaldı" : ""}`);
