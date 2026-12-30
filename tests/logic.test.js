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
  assert.strictEqual(game.state.needsFix, true);
  game.flush();
  assert.strictEqual(game.state.hint, "");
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

test("1.1 uzun veya okunamayan salon adı sessizce Salonum olmaz, kelime ortasından kesilmez", () => {
  const long1 = A.parseSetup("Adı Muhafazakâr Muhsin Muhammet Mustafa, kesim ve fön", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(long1.ok, false);
  assert.strictEqual(long1.message, A.NAME_TOO_LONG);
  const long2 = A.parseSetup("Adı Ayşe Nur Güzellik ve Saç Stüdyosu olsun, kesim ve fön", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(long2.ok, false);
  assert.strictEqual(long2.message, A.NAME_TOO_LONG);
  const ok26 = A.parseSetup("Adı Ayşe Nur Güzellik Stüdyosu, kesim ve fön", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(ok26.ok, true);
  assert.strictEqual(ok26.name, "Ayşe Nur Güzellik Stüdyosu");
  assert.ok(ok26.add.some(s => s.name === "Saç Kesimi"));
  assert.ok(ok26.add.some(s => /Fön/.test(s.name)));
  const unreadable = A.parseSetup("Adı , kesim ve fön", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(unreadable.ok, false);
  assert.strictEqual(unreadable.message, A.NAME_UNREADABLE);
  const generic = A.parseSetup("Adı kadın kuaförü, kesim", { name: "", color: "adacayi", services: [], ready: false });
  assert.strictEqual(generic.ok, false);
  assert.strictEqual(generic.message, A.NAME_UNREADABLE);
  const game = newGame();
  game.start();
  assert.strictEqual(game.applyInstruction("Adı Muhafazakâr Muhsin Muhammet Mustafa, kesim ve fön"), false);
  assert.strictEqual(game.state.salon.ready, false);
  assert.strictEqual(game.state.salon.name, "");
  assert.strictEqual(game.state.confirmError, true);
  assert.strictEqual(game.state.confirm, A.NAME_TOO_LONG);
});

test("1.2 F17 karışık kapsam dışı girdi yalnız geçerli hizmeti ekler ve uyarır", () => {
  const mixed = A.parseSetup("Boya ekle, çalışma saatleri 9-5 olsun", { name: "Defne", color: "adacayi", services: [], ready: true });
  assert.strictEqual(mixed.ok, true);
  assert.strictEqual(mixed.outOfScope, true);
  assert.deepStrictEqual(mixed.add.map(s => s.name), ["Boya"]);
  const game = newGame();
  setupSalon(game);
  assert.strictEqual(game.applyInstruction("Boya ekle, çalışma saatleri 9-5 olsun"), true);
  assert.ok(game.state.salon.services.some(s => s.name === "Boya"));
  assert.ok(!game.state.salon.services.some(s => /Çalışma|Saat/i.test(s.name)));
  assert.ok(game.state.confirm.includes(A.OUT_OF_SCOPE));
  assert.strictEqual(game.state.confirmError, false);
  assert.strictEqual(game.applyInstruction("asdkj qwe"), false);
  assert.strictEqual(game.state.confirmError, true);
});

test("1.2 B3–B5 hatalı istekte bölüme özel yönlendirme ve confirmError", () => {
  const g3 = newGame();
  toB3(g3);
  assert.strictEqual(g3.applyInstruction("hava durumu olsun"), false);
  assert.strictEqual(g3.state.confirmError, true);
  assert.ok(/iptal/i.test(g3.state.confirm));
  const g4 = newGame();
  toB4(g4);
  assert.strictEqual(g4.applyInstruction("hava durumu olsun"), false);
  assert.strictEqual(g4.state.confirmError, true);
  assert.ok(/kuaför/i.test(g4.state.confirm));
  const g5 = newGame();
  toB5(g5);
  assert.strictEqual(g5.applyInstruction("hava durumu olsun"), false);
  assert.strictEqual(g5.state.confirmError, true);
  assert.ok(/dolu saat/i.test(g5.state.confirm));
});

test("1.3 ve KK metinleri: Dolu saatleri kapat, Kendin yaz, Uygulaman hazır.", () => {
  assert.strictEqual(A.EXAMPLES.b4[0], "Kuaför seçimi ekle");
  assert.strictEqual(A.EXAMPLES.b5[0], "Dolu saatleri kapat");
  assert.strictEqual(A.COPY.final, "Uygulaman hazır.");
  assert.ok(A.wantsChair("Dolu saatleri kapat"));
  assert.ok(A.wantsStylist("Kuaför seçimi ekle"));
  const files = ["index.html", "styles.css", "app.js"].map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  assert.ok(!/Kendi cümlen/i.test(files), "hiçbir dosyada Kendi cümlen kalmamalı");
  assert.ok(files.includes("Kendin yaz"));
  assert.ok(files.includes("Dolu saatleri kapat"));
  assert.ok(files.includes("Uygulaman hazır."));
});

test("1.4 ilerleme yalnız finalde 100 olur, B5 100'den küçük ve başlık kısa", () => {
  const game = newGame();
  const seq = [game.state.progress];
  setupSalon(game); seq.push(game.state.progress);
  game.goTry(); seq.push(game.state.progress);
  book(game, "14:00", "Selin");
  game.nextFeature(); seq.push(game.state.progress);
  addCancel(game); fixCancel(game); game.openToCustomers(); seq.push(game.state.progress);
  addStylist(game); book(game, "14:00", "Mert", "Murat");
  const id = game.state.bookings.find(b => b.customer === "Mert").id;
  game.cancel(id); fixStylistCancel(game); game.openToCustomers(); seq.push(game.state.progress);
  assert.strictEqual(game.state.chapter, "b5");
  assert.ok(game.state.progress < 100, "B5 ilerlemesi 100'den küçük olmalı: " + game.state.progress);
  game.applyInstruction("Dolu saatleri kapat");
  book(game, "10:30", "Zeynep", "Murat");
  book(game, "11:00", "Zeynep", "Murat");
  game.applyInstruction("11:00 açılmıyor");
  game.openToCustomers(); seq.push(game.state.progress);
  assert.strictEqual(game.state.chapter, "final");
  assert.strictEqual(game.state.progress, 100);
  for (let i = 1; i < seq.length; i++) assert.ok(seq[i] > seq[i - 1], "ilerleme artmalı: " + seq.join(","));
  assert.ok(/Zeynep/.test(A.COPY.b5direct) && A.COPY.b5direct.length <= 28);
});

test("1.7 hata dokunuşunda görünmeyen ipucu zamanlayıcısı kurulmaz", () => {
  let scheduled = 0;
  let emits = 0;
  const game = A.createGame({
    setTimer: () => { scheduled += 1; },
    onChange: () => { emits += 1; },
  });
  toB3(game);
  addCancel(game);
  const ayse = game.state.bookings.find(b => b.customer === "Ayşe").id;
  const beforeEmits = emits;
  assert.strictEqual(game.cancel(ayse), false);
  assert.strictEqual(scheduled, 0, "iptal hatasında zamanlayıcı kurulmamalı");
  assert.strictEqual(emits, beforeEmits + 1);
  assert.strictEqual(game.state.needsFix, true);
});

test("2.1 ve KK(a): B5 başlangıcında 10:30/14:00 Dolu değil, özellik sonrası kapanır, önizleme ilerletmez", () => {
  const game = newGame();
  toB3(game);
  assert.strictEqual(game.cancel("ayse"), false);
  assert.strictEqual(game.state.cancelledOnce, false);
  assert.strictEqual(game.pick("time", "14:00"), false);
  assert.strictEqual(game.book(), false);

  addCancel(game); fixCancel(game); game.openToCustomers();
  assert.strictEqual(game.state.chapter, "b4");
  assert.strictEqual(game.state.phase, "direct");
  assert.strictEqual(game.pick("time", "14:00"), false);
  assert.strictEqual(game.book(), false);

  addStylist(game); book(game, "14:00", "Mert", "Murat");
  const id = game.state.bookings.find(b => b.customer === "Mert").id;
  game.cancel(id); fixStylistCancel(game); game.openToCustomers();
  assert.strictEqual(game.state.chapter, "b5");
  assert.strictEqual(game.state.phase, "direct");
  assert.strictEqual(game.state.features.chair, "off");
  assert.ok(game.state.bookings.some(b => b.customer === "Elif" && b.time === "10:30"));
  assert.strictEqual(game.slotState("10:30", "Murat"), "free");
  assert.strictEqual(game.slotState("14:00", "Murat"), "free");
  assert.strictEqual(game.pick("time", "10:30"), false);
  assert.strictEqual(game.book(), false);
  assert.strictEqual(game.state.triedBusy, false);
  assert.strictEqual(game.state.triedFree, false);

  assert.strictEqual(game.applyInstruction("Dolu saatleri kapat"), true);
  assert.strictEqual(game.state.features.chair, "broken");
  assert.strictEqual(game.slotState("10:30", "Murat"), "busy");
});

test("B-01: Lale, bakım ve mürdüm ve virgüllü salon adları korunur, sessizce Salonum olmaz", () => {
  const empty = { name: "", color: "adacayi", services: [], ready: false };
  const placeholder = A.parseSetup("Lale, bakım ve mürdüm", empty);
  assert.strictEqual(placeholder.ok, true);
  assert.strictEqual(placeholder.name, "Lale");
  assert.strictEqual(placeholder.color, "murdu");
  assert.deepStrictEqual(placeholder.add.map(s => s.name), ["Bakım"]);
  const applied = A.applySetup(empty, placeholder);
  assert.strictEqual(applied.name, "Lale");
  assert.notStrictEqual(applied.name, "Salonum");

  const pelin = A.parseSetup("Pelin, kesim ve boya", empty);
  assert.strictEqual(pelin.ok, true);
  assert.strictEqual(pelin.name, "Pelin");
  assert.deepStrictEqual(pelin.add.map(s => s.name).sort(), ["Boya", "Saç Kesimi"]);

  const withOlsun = A.parseSetup("Lale, bakım ve mürdüm olsun", empty);
  assert.strictEqual(withOlsun.ok, true);
  assert.strictEqual(withOlsun.name, "Lale");
  assert.strictEqual(withOlsun.color, "murdu");
  assert.deepStrictEqual(withOlsun.add.map(s => s.name), ["Bakım"]);

  const tooLong = A.parseSetup("Muhafazakâr Muhsin Muhammet Mustafa, bakım ve mürdüm", empty);
  assert.strictEqual(tooLong.ok, false);
  assert.strictEqual(tooLong.message, A.NAME_TOO_LONG);

  const numeric = A.parseSetup("1234, bakım ve mürdüm", empty);
  assert.strictEqual(numeric.ok, false);
  assert.strictEqual(numeric.message, A.NAME_UNREADABLE);

  const generic = A.parseSetup("Kadın kuaförü, bakım ve mürdüm", empty);
  assert.strictEqual(generic.ok, false);
  assert.strictEqual(generic.message, A.NAME_UNREADABLE);

  const game = newGame();
  game.start();
  assert.strictEqual(game.applyInstruction("Lale, bakım ve mürdüm"), true);
  assert.strictEqual(game.state.salon.name, "Lale");
  assert.strictEqual(game.state.salon.color, "murdu");
  assert.deepStrictEqual(game.state.salon.services.map(s => s.name), ["Bakım"]);
});

test("B-13: renk adları hizmet listesine eklenmez", () => {
  ["Mürdüm olsun", "Adaçayı olsun", "Kömür olsun", "Bordo ve pembe olsun", "Gece laciverti olsun", "Antrasit olsun"].forEach(input => {
    assert.deepStrictEqual(A.extractServices(input), [], "renk hizmete düşmemeli: " + input);
  });
  const game = newGame();
  setupSalon(game);
  const beforeCount = game.state.salon.services.length;
  assert.strictEqual(game.applyInstruction("Mürdüm olsun"), true);
  assert.strictEqual(game.state.salon.color, "murdu");
  assert.strictEqual(game.state.salon.services.length, beforeCount);
  assert.ok(!game.state.salon.services.some(s => /Mürdüm/i.test(s.name)));
  assert.strictEqual(game.applyInstruction("Adaçayı olsun"), true);
  assert.strictEqual(game.state.salon.color, "adacayi");
  assert.strictEqual(game.state.salon.services.length, beforeCount);
  assert.ok(!game.state.salon.services.some(s => /Adaçayı/i.test(s.name)));
});

test("B-02: B4 başlangıcında hiçbir saat Dolu görünmez; Dolu saatler B5 özelliğiyle kapanır", () => {
  const game = newGame();
  toB3(game);
  // Ayşe'nin 15:30 randevusu silinmeden B4'e geçilse bile B4'te Dolu görünmemeli
  addCancel(game);
  fixCancel(game);
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b4");
  assert.strictEqual(game.state.phase, "direct");
  assert.ok(game.state.bookings.some(b => b.time === "15:30" && b.customer === "Ayşe"));
  A.TIMES_DEFAULT.forEach(t => {
    assert.strictEqual(game.slotState(t), "free", "B4 başlangıcında Dolu olmamalı: " + t);
  });
  addStylist(game);
  A.TIMES_DEFAULT.forEach(t => {
    assert.strictEqual(game.slotState(t, "Murat"), "free", "B4 deneme başlangıcında Dolu olmamalı: " + t);
    assert.strictEqual(game.slotState(t, "Ece"), "free", "B4 deneme başlangıcında Dolu olmamalı: " + t);
  });
  // B4 kasıtlı iptal hatası korunur
  assert.ok(book(game, "14:00", "Mert", "Murat"));
  const mertId = game.state.bookings.find(b => b.customer === "Mert").id;
  assert.ok(game.cancel(mertId));
  assert.strictEqual(game.slotState("14:00", "Murat"), "busy");
  fixStylistCancel(game);
  assert.strictEqual(game.slotState("14:00", "Murat"), "free");
  assert.ok(game.openToCustomers());
  assert.strictEqual(game.state.chapter, "b5");
  A.TIMES_B5.forEach(t => {
    assert.strictEqual(game.slotState(t, "Murat"), "free", "B5 başlangıcında Dolu olmamalı: " + t);
  });
  assert.strictEqual(game.applyInstruction("Dolu saatleri kapat"), true);
  assert.strictEqual(game.slotState("10:30", "Murat"), "busy");
});

test("B-03: B3–B5 önizlemesinde sekmeler çalışır, deneme koşulları tamamlanmaz", () => {
  const game = newGame();
  toB4(game);
  assert.strictEqual(game.state.phase, "direct");
  assert.strictEqual(game.setTab("mine"), true);
  assert.strictEqual(game.state.salonTab, "mine");
  assert.strictEqual(game.cancel("ayse"), false);
  assert.strictEqual(game.setTab("book"), true);
  assert.strictEqual(game.state.checkedSlot, false);
  assert.strictEqual(game.pick("time", "14:00"), false);
  assert.strictEqual(game.book(), false);
  assert.strictEqual(game.state.cancelledOnce, false);
});

test("B-06: B5 özellik adı ve başarı mesajı Dolu saatleri kapat ile hizalı", () => {
  const game = newGame();
  toB5(game);
  assert.strictEqual(A.EXAMPLES.b5[0], "Dolu saatleri kapat");
  assert.strictEqual(game.applyInstruction("Dolu saatleri kapat"), true);
  assert.strictEqual(game.state.confirm, "Dolu saatler kapalı.");
  const files = ["index.html", "styles.css", "app.js"].map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
  assert.ok(!/Tek koltuk kuralı hazır/i.test(files), "eski Tek koltuk kuralı hazır metni kalmamalı");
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
