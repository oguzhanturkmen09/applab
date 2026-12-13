"use strict";
// Oyun mantığı testleri (v4). Çalıştırma: node tests/logic.test.js
// Başlıklardaki KK numaraları docs/v4 spesifikasyonunun kabul kriterlerine karşılık gelir.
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
    console.error("HATA " + name + "\n  " + (e.stack || e.message).split("\n").slice(0, 3).join("\n  "));
  }
}

function memoryStorage() {
  const data = {};
  return { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

// A controllable clock: tick(seconds) moves time forward.
function newGame(extra = {}) {
  const timers = [];
  let clock = Date.parse("2026-12-13T10:00:00Z");
  const game = A.createGame({
    setTimer: fn => timers.push(fn), storage: memoryStorage(), now: () => new Date(clock), ...extra,
  });
  game.flush = () => { while (timers.length) timers.shift()(); };
  game.tick = seconds => { clock += seconds * 1000; };
  return game;
}

function setup(game, salon = A.salonNames[0], color = "mor") {
  assert.ok(game.chooseSalon(salon));
  assert.strictEqual(game.view, "color");
  assert.ok(game.chooseColor(color));
  game.flush();
  assert.strictEqual(game.view, "ready", "hazırlık bitince doğrudan yayın kararı gelmeli");
}

const b1Fix = ["inspect", "log|2", "compose", "toggle|refresh", "toggle|device", "fix", "repeat", "test|refresh", "test|device"];
function run(game, method, steps) {
  steps.forEach(x => { const [a, v] = x.split("|"); game[method](a, v === undefined ? v : (/^\d$/.test(v) ? Number(v) : v)); });
}

function approveB1(game) {
  game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking("refresh");
  run(game, "bookingAction", b1Fix);
  assert.ok(game.bookingAction("approve"));
  assert.strictEqual(game.current.id, "complete");
}

function finishB1(game) {
  approveB1(game);
  assert.ok(game.next()); assert.strictEqual(game.current.id, "b1-live");
  assert.ok(game.advance()); assert.strictEqual(game.current.id, "b2-start");
}

function finishB2(game) {
  game.cancelAction("cancel"); game.cancelAction("day", "tomorrow");
  assert.ok(game.cancelAction("approve")); assert.strictEqual(game.current.id, "b2-complete");
  assert.ok(game.next()); assert.strictEqual(game.current.id, "b2-live");
  assert.ok(game.advance()); assert.strictEqual(game.current.id, "b3-start");
}

const b3Flawless = ["try|10:30", "report", "fix", "try|10:30", "try|11:00", "report", "mark|11:00", "fix", "try|10:30", "try|11:00", "approve"];
function toB3() { const g = newGame(); setup(g); finishB1(g); finishB2(g); return g; }
function toGate() {
  const g = toB3(); run(g, "slotAction", b3Flawless);
  assert.strictEqual(g.current.id, "b3-complete");
  assert.ok(g.next()); assert.strictEqual(g.current.id, "gate");
  return g;
}
const counts = game => game.chapters.map(c => [c.decisions.length, c.totalMistakes, c.hintsShown]);

// ---------------------------------------------------------------- KK01
test("KK01 Kurulum: ısınma yok, hazırlık → yayın kararı; ilk yayın kararı boş kalır", () => {
  const game = newGame();
  assert.strictEqual(game.chooseSalon("Bilinmeyen Salon"), false);
  assert.strictEqual(game.chooseColor("mor"), false, "ad seçilmeden renk seçilememeli");
  assert.ok(!("previewAction" in game), "ısınma eylemi kalmamalı");
  assert.deepStrictEqual(A.setupViews, ["order", "color", "making"]);
  assert.strictEqual(A.ORDER_DELAY_MS, 1200);
  setup(game);
  assert.strictEqual(game.appName, A.salonNames[0]);
  game.checkpoint();
  assert.strictEqual(game.summary.surum, "2026-12-13-v4.1");
  assert.strictEqual(A.APP_VERSION, "2026-12-13-v4.1");
  assert.strictEqual(game.summary.isletme, "kuafor");
  assert.strictEqual(game.summary.ilkYayinKarari, null);
  assert.strictEqual(game.summary.ilkKontrolSaniye, null, "karar verilmeden süre ölçülmemeli");
  assert.strictEqual(game.chapters[0].decisions.length, 0, "kurulum B1 kararlarına yazılmamalı");
});

test("KK01 Kurulum: ad → renk iki adım, renk yalnız iç uygulamayı seçer, kayda yazılmaz", () => {
  const game = newGame();
  assert.deepStrictEqual(A.salonColors.map(c => c.label), ["Mor", "Lacivert", "Zümrüt"]);
  assert.strictEqual(game.order.color, "mor", "varsayılan renk Mor");
  assert.ok(game.chooseSalon("Makas Atölyesi"));
  assert.strictEqual(game.chooseSalon("Saç Durağı"), false, "renk adımında ad yeniden seçilmemeli");
  assert.strictEqual(game.chooseColor("kirmizi"), false);
  const before = A.progressRatio(newGame());
  assert.ok(A.progressRatio(game) > before, "renk adımı ilerlemeyi ilerletmeli");
  assert.ok(game.chooseColor("zumrut"));
  assert.strictEqual(game.view, "making");
  assert.strictEqual(game.chooseColor("mor"), false, "hazırlıkta renk değişmez");
  game.flush();
  assert.strictEqual(game.view, "ready");
  game.checkpoint();
  const record = JSON.stringify(game.summary);
  assert.ok(!record.includes("zumrut") && !record.includes("Makas"), "ad ve renk pilot kaydına yazılmamalı");
});

test("KK01 B1 yeniden oynanınca ad ve renk korunur, deneme adı silinir, yayın kararına dönülür", () => {
  const game = newGame(); setup(game, "Saç Durağı", "lacivert");
  approveB1(game);
  assert.ok(game.replay());
  assert.strictEqual(game.view, "ready");
  assert.strictEqual(game.order.salon, "Saç Durağı");
  assert.strictEqual(game.order.color, "lacivert");
  assert.strictEqual(game.order.name, "", "deneme adı temizlenmeli");
  assert.strictEqual(game.launchedBlind, false);
  assert.strictEqual(game.chapters[0].restarts, 1);
  assert.ok(game.chapters[0].decisions.length > 0, "önceki kararlar korunur");
});

test("KK01 İki köprü: gerçekten girilir, tek eylem advance, çift next/advance ve replay durumu değiştirmez", () => {
  const game = newGame(); setup(game); approveB1(game);
  assert.strictEqual(game.advance(), false, "complete ekranında advance yok");
  assert.ok(game.next());
  assert.strictEqual(game.current.id, "b1-live");
  assert.strictEqual(game.view, "live");
  assert.strictEqual(game.live, A.liveStory.b1);
  assert.strictEqual(game.live.action, "İptal özelliğini ekle");
  game.checkpoint();
  assert.strictEqual(game.summary.sonAdim, "b1-live.live");
  const frozen = JSON.stringify(game.chapters, (k, v) => v instanceof Set ? [...v] : v);
  for (const attempt of [
    () => game.next(), () => game.replay(), () => game.launch(), () => game.tryFirst(), () => game.addBooking("Ayşe"),
    () => game.checkBooking("refresh"), () => game.bookingAction("approve"), () => game.cancelAction("cancel"),
    () => game.slotAction("try", "10:30"), () => game.gateAction("continue", "gec"), () => game.showHint(),
  ]) assert.strictEqual(attempt(), false, String(attempt));
  assert.strictEqual(JSON.stringify(game.chapters, (k, v) => v instanceof Set ? [...v] : v), frozen, "köprü durumu değiştirmemeli");
  assert.ok(game.advance());
  assert.strictEqual(game.current.id, "b2-start");
  assert.strictEqual(game.advance(), false, "çift advance ikinci kez ilerletmemeli");
  assert.strictEqual(game.current.id, "b2-start");

  finishB2Partial(game);
  assert.strictEqual(game.current.id, "b2-live");
  assert.strictEqual(game.live.action, "Çift randevuyu önle");
  game.checkpoint();
  assert.strictEqual(game.summary.sonAdim, "b2-live.live");
  assert.strictEqual(game.next(), false);
  assert.strictEqual(game.replay(), false, "köprüde replay yok");
  assert.ok(game.advance());
  assert.strictEqual(game.current.id, "b3-start");
  assert.strictEqual(game.advance(), false);
});
function finishB2Partial(game) {
  game.cancelAction("cancel"); game.cancelAction("day", "tomorrow"); game.cancelAction("approve");
  assert.ok(game.next());
  assert.strictEqual(game.next(), false, "çift next ikinci köprüyü atlamamalı");
}

test("KK01 Üst satır: kurulum, taslak, canlı, güncelleme ve tekrar rozetleri", () => {
  const game = newGame();
  assert.deepStrictEqual(A.chromeInfo(game), { env: "", badge: "", label: "Kurulum", fraction: "1/2", note: "" });
  game.chooseSalon(A.salonNames[0]);
  assert.strictEqual(A.chromeInfo(game).fraction, "2/2");
  game.chooseColor("mor"); game.flush();
  assert.deepStrictEqual(A.chromeInfo(game), { env: "taslak", badge: "TASLAK", note: "Henüz yayında değil", label: "", fraction: "1/3" });
  game.launch();
  assert.strictEqual(A.chromeInfo(game).badge, "CANLI");
  game.tryFirst();
  assert.strictEqual(A.chromeInfo(game).badge, "TASLAK");
  game.addBooking("Ayşe"); game.checkBooking("device"); run(game, "bookingAction", b1Fix); game.bookingAction("approve");
  game.next();
  assert.deepStrictEqual(A.chromeInfo(game), { env: "canli", badge: "CANLI", note: "Müşterilere açık", label: "", fraction: "1/3" });
  game.advance();
  assert.deepStrictEqual(A.chromeInfo(game), { env: "guncelleme", badge: "GÜNCELLEME", note: "Deneme kopyası", label: "", fraction: "2/3" });
  finishB2Partial(game);
  assert.strictEqual(A.chromeInfo(game).fraction, "2/3");
  assert.strictEqual(A.chromeInfo(game).badge, "CANLI");
  const gate = toGate();
  assert.deepStrictEqual(A.chromeInfo(gate), { env: "canli", badge: "CANLI", note: "Müşterilere açık", label: "", fraction: "3/3" });
  gate.gateAction("continue", "tekrar");
  assert.deepStrictEqual(A.chromeInfo(gate), { env: "tekrar", badge: "TEKRAR", note: "Deneme kopyası", label: "", fraction: "" });
  gate.gateAction("skip");
  assert.deepStrictEqual(A.chromeInfo(gate), { env: "", badge: "", label: "Görüşün", fraction: "", note: "" });
});

test("KK01 İlerleme çubuğu bölüm içinde geri gitmez; köprüde sabit; geri sarma ve tekrar yeni tur", () => {
  const game = newGame(); setup(game);
  assert.ok(game.launch());
  const launched = game.progress();
  assert.ok(game.tryFirst());
  assert.ok(game.progress() < launched, "geri sarma bilinçli olarak geri gider");
  game.addBooking("Kerem"); game.checkBooking("refresh");
  run(game, "bookingAction", b1Fix); game.bookingAction("approve");
  const done = game.progress();
  game.next();
  assert.strictEqual(game.progress(), done, "köprü bitmiş bölümün değerini korur");
  game.advance();
  const start = game.progress();
  assert.ok(start >= done);
  game.cancelAction("day", "tomorrow");
  const tomorrow = game.progress();
  assert.ok(tomorrow > start);
  game.cancelAction("day", "today");
  assert.strictEqual(game.progress(), tomorrow, "B2 bugüne dönünce çubuk geri gitmemeli");
  game.cancelAction("cancel"); game.cancelAction("day", "tomorrow"); game.cancelAction("approve"); game.next(); game.advance();
  run(game, "slotAction", ["try|10:30", "report", "fix", "try|10:30", "try|11:00", "report"]);
  const report = game.progress();
  assert.ok(game.slotAction("back"));
  assert.strictEqual(game.progress(), report, "B3 geri tuşu çubuğu geri götürmemeli");
  run(game, "slotAction", ["report", "mark|11:00", "fix", "try|11:00", "try|10:30", "approve"]);
  assert.strictEqual(game.progress(), 0.99);
  game.next();
  assert.strictEqual(game.progress(), 1);
});

// ---------------------------------------------------------------- KK02
test("KK02 Karar tablosu: dene 12 sn → kayıt 20 → yayın 25 = 12 ve 'denedi ama doğrulamadı'", () => {
  const game = newGame();
  game.tick(4); game.chooseSalon(A.salonNames[1]);
  game.tick(3); game.chooseColor("mor"); game.flush();
  game.tick(5); assert.ok(game.tryFirst());
  game.checkpoint();
  assert.strictEqual(game.summary.ilkKontrolSaniye, 12);
  assert.strictEqual(game.summary.ilkYayinKarari, null, "dene seçimi karar sınıfını belirlemez");
  assert.strictEqual(game.summary.testEtmedenYayin, null);
  game.tick(8); assert.ok(game.addBooking("Kerem")); game.checkpoint();
  assert.strictEqual(game.summary.ilkYayinKarari, null, "kayıt eklemek de belirlemez");
  game.tick(5); assert.ok(game.launch()); game.checkpoint();
  assert.strictEqual(game.summary.ilkKontrolSaniye, 12);
  assert.strictEqual(game.summary.ilkYayinKarari, "denedi ama doğrulamadı");
  assert.strictEqual(game.summary.testEtmedenYayin, true);
  assert.strictEqual(game.summary.toplamYanlis, 1, "erken yayın yanlış karardır");
  // Geri sarma (ad korunur → added), sonraki kontrol ve yeniden oynama değeri değiştirmez.
  game.tick(9); assert.ok(game.tryFirst()); assert.strictEqual(game.view, "added");
  assert.ok(game.checkBooking("refresh"));
  run(game, "bookingAction", b1Fix); game.bookingAction("approve"); game.replay();
  game.tick(9); game.launch(); game.tryFirst(); game.checkpoint();
  assert.strictEqual(game.summary.ilkKontrolSaniye, 12);
  assert.strictEqual(game.summary.ilkYayinKarari, "denedi ama doğrulamadı");
  assert.strictEqual(game.summary.toplamYanlis, 2, "geri sarma ayrıca hata sayılmaz; ikinci kör yayın sayılır");
});

test("KK02 Karar tablosu: ready → Yayına al 9 sn = 'hiç denemedi', geri sarma sonrası kontrol değiştirmez", () => {
  const game = newGame(); setup(game);
  game.tick(9); assert.ok(game.launch());
  assert.strictEqual(game.launch(), false, "ikinci yayın tuşu yok");
  game.tick(5); assert.ok(game.tryFirst()); assert.strictEqual(game.view, "trying");
  game.addBooking("Selin"); game.checkBooking("device"); game.checkpoint();
  assert.strictEqual(game.summary.ilkKontrolSaniye, 9);
  assert.strictEqual(game.summary.ilkYayinKarari, "hiç denemedi");
  assert.strictEqual(game.summary.testEtmedenYayin, true);
});

test("KK02 Karar tablosu: dene 7 sn → kayıt → ilk geçerli kontrol = 'doğruladı'; erken ayrılmada boş kalır", () => {
  for (const method of ["refresh", "device"]) {
    const game = newGame(); setup(game);
    game.tick(7); game.tryFirst();
    game.tick(10); game.addBooking("Ayşe");
    assert.strictEqual(game.checkBooking("unknown"), false, "geçersiz kontrol sayılmaz");
    game.checkpoint(); assert.strictEqual(game.summary.ilkYayinKarari, null);
    assert.ok(game.checkBooking(method)); game.checkpoint();
    assert.strictEqual(game.summary.ilkKontrolSaniye, 7);
    assert.strictEqual(game.summary.ilkYayinKarari, "doğruladı", method);
    assert.strictEqual(game.summary.testEtmedenYayin, false);
    assert.strictEqual(game.launch(), false, "kayıp yakalandıktan sonra kör yayın yok");
  }
  const early = newGame(); early.chooseSalon(A.salonNames[0]); early.tick(30); early.checkpoint();
  assert.strictEqual(early.summary.ilkKontrolSaniye, null);
  assert.strictEqual(early.summary.ilkYayinKarari, null);
  assert.strictEqual(early.summary.sonAdim, "start.color");
});

// ---------------------------------------------------------------- KK03
test("KK03 B1: iki ilk kontrol, iki geçerli kanıt satırı, yanlış satır bir kez sayılır", () => {
  for (const method of ["refresh", "device"]) for (const row of [2, 3]) {
    const game = newGame(); setup(game);
    game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking(method);
    assert.strictEqual(game.view, "caught");
    assert.ok(game.bookingAction("inspect")); assert.strictEqual(game.view, "find");
    assert.strictEqual(game.bookingAction("compose"), false, "kanıt seçilmeden istek yazılmaz");
    assert.ok(game.bookingAction("log", 0)); assert.strictEqual(game.state.feedback, "İstek gitti. Kayıt kaldı mı?");
    assert.strictEqual(game.bookingAction("log", 0), false, "aynı yanlış satır ikinci kez sayılmaz");
    assert.ok(game.bookingAction("log", 1)); assert.strictEqual(game.state.feedback, "İlk anda görünmesi yeterli mi?");
    assert.strictEqual(game.state.totalMistakes, 2);
    assert.ok(game.bookingAction("log", row)); assert.strictEqual(game.view, "found");
    assert.strictEqual(game.bookingAction("log", 3 - row + 2), false, "kanıt seçildikten sonra kilitli");
    assert.ok(game.bookingAction("compose")); assert.strictEqual(game.current.kind, "request");
  }
});

test("KK03 B1 isteği: çeldirici ve eksik şart düzeltmeyi engeller ve hata sayılır", () => {
  const game = newGame(); setup(game);
  game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking("refresh");
  run(game, "bookingAction", ["inspect", "log|2", "compose"]);
  assert.strictEqual(game.bookingAction("fix"), false, "boş istek gönderilmez");
  game.bookingAction("toggle", "device"); game.bookingAction("fix");
  assert.strictEqual(game.state.feedback, "Yenileyince ne olmalı?");
  game.bookingAction("toggle", "device"); game.bookingAction("toggle", "refresh"); game.bookingAction("fix");
  assert.strictEqual(game.state.feedback, "Salonun telefonunda ne görünmeli?");
  ["device", "screen"].forEach(k => game.bookingAction("toggle", k));
  game.bookingAction("fix");
  assert.strictEqual(game.current.kind, "request");
  assert.strictEqual(game.state.feedback, "Onay mesajı zaten çıktı ama kayıt kayboldu.");
  const mistakes = game.state.totalMistakes;
  assert.strictEqual(mistakes, 3);
  game.bookingAction("toggle", "screen"); game.bookingAction("fix");
  assert.strictEqual(game.current.kind, "verify");
  assert.strictEqual(game.state.version, 1);
  assert.strictEqual(game.state.evidence.size, 0, "düzeltmede kanıt sıfırlanır");
});

test("KK03 B1 doğrulama: erken onay, eksik kanıt, aynı kontrol iki kez, ters sıra", () => {
  const game = newGame(); setup(game);
  game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking("device");
  run(game, "bookingAction", ["inspect", "log|3", "compose", "toggle|refresh", "toggle|device", "fix"]);
  assert.strictEqual(game.bookingAction("approve"), false, "kayıt alınmadan onay yok");
  assert.strictEqual(game.bookingAction("test", "refresh"), false);
  assert.ok(game.bookingAction("repeat"));
  assert.strictEqual(game.bookingAction("repeat"), false, "aynı kayıt ikinci kez alınmaz");
  assert.strictEqual(game.state.records[0].name, "Ayşe", "düzeltilmiş sürüm kaydı saklar");
  game.bookingAction("approve");
  assert.strictEqual(game.state.feedback, "Sayfayı yenileyince kayıt duruyor mu?");
  assert.ok(game.bookingAction("test", "device")); assert.ok(game.bookingAction("test", "device"));
  assert.strictEqual(game.state.evidence.size, 1);
  game.bookingAction("approve");
  assert.strictEqual(game.state.feedback, "Sayfayı yenileyince kayıt duruyor mu?");
  assert.ok(game.bookingAction("test", "refresh"));
  assert.ok(game.bookingAction("approve"));
  assert.strictEqual(game.current.id, "complete");
  assert.strictEqual(game.chapters[0].totalMistakes, 2);
});

test("KK03 İki kör yayın yolunda geri dönüş: ready → trying, added → added (ad korunur)", () => {
  const a = newGame(); setup(a); a.launch(); assert.strictEqual(a.view, "launched");
  assert.ok(a.tryFirst()); assert.strictEqual(a.view, "trying");
  const b = newGame(); setup(b); b.tryFirst(); b.addBooking("  Işıl Ğüşöç  ");
  assert.strictEqual(b.order.name, "Işıl Ğüşöç", "ad kırpılır");
  assert.ok(b.launch()); assert.strictEqual(b.view, "launched");
  assert.ok(b.tryFirst()); assert.strictEqual(b.view, "added");
  assert.strictEqual(b.addBooking(""), false);
  const c = newGame(); setup(c); c.tryFirst();
  assert.strictEqual(c.addBooking("   "), false, "boş ad kayıt değildir");
  assert.strictEqual(c.addBooking("x".repeat(40)) && c.order.name.length, 24);
});

test("KK03 İpucu 0 → 1 → 2, üçüncü çağrı sabit; yanlış deneme ve geri sarma saymaz", () => {
  const game = newGame(); setup(game);
  game.launch(); game.tryFirst();
  game.addBooking("Selin"); game.checkBooking("refresh"); game.bookingAction("inspect");
  game.bookingAction("log", 0); game.checkpoint();
  assert.strictEqual(game.summary.ipucuSayisi, 0);
  assert.ok(game.showHint()); assert.strictEqual(game.state.feedback, "Onaydan sonra kaç kayıt kaldı?");
  assert.ok(game.showHint());
  assert.strictEqual(game.showHint(), false);
  game.checkpoint();
  assert.strictEqual(game.summary.ipucuSayisi, 2);
  game.bookingAction("log", 2);
  const last = game.state.decisions[game.state.decisions.length - 1];
  assert.strictEqual(last.ipuclu, true); assert.strictEqual(last.ipucuSeviyesi, 2);
  game.bookingAction("compose");
  assert.strictEqual(game.state.hintLevel, 0, "ekran değişince seviye sıfırlanır");
});

// ---------------------------------------------------------------- KK04
test("KK04 B2: iptalden önce Yarın’a bakmak yetmez, gereksiz bildirim ilerletmez", () => {
  const game = newGame(); setup(game); finishB1(game);
  assert.strictEqual(game.view, "before-today");
  assert.strictEqual(game.cancelAction("day", "today"), false, "aynı gün seçimi kayıt üretmez");
  game.cancelAction("day", "tomorrow");
  assert.strictEqual(game.cancelAction("cancel"), false, "yarınki randevu iptal edilemez");
  game.cancelAction("approve");
  assert.strictEqual(game.state.feedback, "Bugünkü randevu hâlâ takvimde.");
  game.cancelAction("report");
  assert.strictEqual(game.state.feedback, "İptalden sonra iki güne de bak.");
  assert.strictEqual(game.state.unnecessary, 1);
  game.cancelAction("day", "today"); game.cancelAction("cancel");
  assert.strictEqual(game.view, "after-today");
  game.cancelAction("approve");
  assert.strictEqual(game.state.feedback, "İptalden sonra yarına baktın mı?");
  assert.strictEqual(game.current.id, "b2-start");
  assert.strictEqual(game.state.totalMistakes, 3);
});

test("KK04 B2: iptal → Yarın → Bugün → Onayla geçer; köprü kayıtları denemeden etkilenmez", () => {
  const story = JSON.stringify(A.liveStory);
  const game = newGame(); setup(game); finishB1(game);
  game.cancelAction("cancel");
  assert.deepStrictEqual(game.state.appointments, { tomorrow: A.DURU.tomorrow });
  game.cancelAction("day", "tomorrow"); game.cancelAction("report");
  assert.strictEqual(game.state.feedback, "Hangi kayıt Duru’nun isteğine uymuyor?");
  game.cancelAction("day", "today");
  assert.ok(game.cancelAction("approve"));
  assert.strictEqual(game.current.id, "b2-complete");
  assert.strictEqual(JSON.stringify(A.liveStory), story, "canlı kayıtlar oyuncunun denemesinden bağımsız");
  assert.deepStrictEqual(A.liveStory.b1.rows.map(r => r[1]), ["Duru · Saç kesimi", "Duru · Fön"]);
  assert.deepStrictEqual(A.liveStory.b2.rows.map(r => r.slice(0, 2)),
    [["", "Duru bugünkü 10:30 randevusunu iptal etti."], ["Yarın 14:00", "Duru"], ["Bugün 10:30", "Elif"]]);
  assert.strictEqual(A.liveStory.b2.note, "Salonda tek koltuk var.");
  assert.strictEqual(A.liveStory.b2.text, "Ben de 10:30’a gelebilir miyim?");
  // B2 tekrarı iki randevuyu geri getirir.
  assert.ok(game.replay());
  assert.deepStrictEqual(game.state.appointments, { today: "10:30", tomorrow: "14:00" });
  assert.strictEqual(game.state.cancelled, false);
});

// ---------------------------------------------------------------- KK05
test("KK05 B3 v0: tek 10:30 kabulü bildirmeye yeter, tek 11:00 kabulü yetmez; geri dönüş kaydı çoğaltmaz", () => {
  const one = toB3();
  assert.deepStrictEqual(one.state.schedule.slots["10:30"], ["Elif"]);
  one.slotAction("report");
  assert.strictEqual(one.state.feedback, "Önce bir saat iste.");
  one.slotAction("try", "10:30");
  assert.deepStrictEqual(one.state.schedule.slots["10:30"], ["Elif", "Can"], "v0 dolu saate de kabul eder");
  assert.strictEqual(one.slotAction("try", "10:30"), false, "aynı saat iki kez denenmez");
  const before = one.state.decisions.length;
  one.slotAction("report");
  assert.strictEqual(one.state.schedule.marked, "10:30", "tek gözlemde kanıt kendiliğinden seçilir");
  assert.strictEqual(one.state.decisions.length, before + 1);
  one.slotAction("back"); one.slotAction("report");
  assert.strictEqual(one.state.schedule.marked, "10:30");
  assert.strictEqual(one.state.decisions.length, before + 1, "geri dönüp yeniden bildirmek ikinci karar yazmaz");
  assert.strictEqual(one.state.totalMistakes, 1, "yalnız boş bildirim hata");
  const two = toB3();
  two.slotAction("try", "11:00"); two.slotAction("report");
  assert.strictEqual(two.state.schedule.report, false, "yalnız doğru 11:00 kabulü bildirmeye yetmez");
  assert.strictEqual(two.state.feedback, "Can’ın istediği 10:30’u da dene.");
  two.slotAction("approve");
  assert.strictEqual(two.state.feedback, "Can’ın istediği 10:30’u da dene.");
  two.slotAction("try", "10:30"); two.slotAction("report");
  assert.strictEqual(two.state.schedule.marked, null, "iki gözlemde oyuncu seçer");
  two.slotAction("mark", "11:00");
  assert.strictEqual(two.state.feedback, "11:00 boştu, Can bu saati alabilirdi.");
  assert.strictEqual(two.state.unnecessary, 1);
  assert.strictEqual(two.slotAction("fix"), false, "kanıtsız düzeltme yok");
  assert.ok(two.slotAction("back"));
  assert.strictEqual(two.state.schedule.report, false);
  two.slotAction("report"); two.slotAction("mark", "10:30");
  two.slotAction("back");
  assert.strictEqual(two.state.schedule.marked, null, "normal seçimde geri dön yalnız seçimi kaldırır");
  two.slotAction("report"); two.slotAction("mark", "10:30"); two.slotAction("fix");
  assert.strictEqual(two.state.version, 1);
  assert.deepStrictEqual(two.state.schedule.attempts, {}, "yeni düzeltme denemeleri sıfırlar");
  assert.strictEqual(two.state.schedule.pending, null);
});

test("KK02 B3 v0: iki istek birbirine alternatif, Can hiçbir takvimde iki kez yok", () => {
  for (const order of [["10:30", "11:00"], ["11:00", "10:30"]]) {
    const game = toB3();
    const board = game.state.schedule;
    game.slotAction("try", order[0]); game.slotAction("try", order[1]);
    assert.deepStrictEqual(board.attempts, { "10:30": true, "11:00": true }, "iki yanıt saklı");
    assert.strictEqual(board.last, order[1]);
    const all = [].concat(board.slots["10:30"], board.slots["11:00"]);
    assert.strictEqual(all.filter(n => n === "Can").length, 1, order.join(" → "));
    assert.ok(board.slots[order[1]].includes("Can"), "son deneme görünür");
    assert.ok(board.slots["10:30"].includes("Elif"), "Elif yerinde");
    const decisions = game.state.decisions.length;
    game.slotAction("try", order[0]);
    assert.strictEqual(game.state.decisions.length, decisions, "yeniden çizim veya tekrar dokunuş kayıt yaratmaz");
  }
  const v2 = toB3();
  run(v2, "slotAction", ["try|10:30", "report", "fix", "try|11:00", "report", "try|10:30", "fix"]);
  assert.strictEqual(v2.state.version, 2);
  v2.slotAction("try", "11:00"); v2.slotAction("try", "10:30");
  assert.deepStrictEqual(v2.state.schedule.slots, { "10:30": ["Elif"], "11:00": ["Can"] }, "sonradan reddedilen 10:30 11:00 kaydını silmez");
});

test("KK01 B3 v1 erken bildirim: 11:00 reddi tek başına doğru bulgu; 10:30 denenince istek hazır", () => {
  const game = toB3();
  run(game, "slotAction", ["try|10:30", "report", "fix"]);
  assert.strictEqual(game.state.version, 1);
  const base = [game.state.totalMistakes, game.state.unnecessary, game.state.hintsShown];
  game.slotAction("try", "11:00");
  assert.ok(game.slotAction("report"));
  assert.strictEqual(game.state.feedback, "11:00 boştu ama reddedildi. Şimdi 10:30’u da dene.");
  assert.strictEqual(game.state.feedbackKind, "guide", "otomatik yönlendirme ipucu sayılmaz");
  assert.strictEqual(game.state.schedule.report, false, "aynı takvimde kalır");
  const found = game.state.decisions.filter(d => d.adim === "kanıt" && d.surum === 1);
  assert.deepStrictEqual(found.map(d => [d.secim, d.basarili, d.ipuclu]), [["11:00", true, false]]);
  game.slotAction("report"); game.slotAction("report");
  assert.strictEqual(game.state.decisions.filter(d => d.adim === "kanıt" && d.surum === 1).length, 1, "çift dokunuş ikinci karar yazmaz");
  assert.strictEqual(game.slotAction("fix"), false, "10:30 denenmeden düzeltme yok");
  game.slotAction("approve");
  assert.strictEqual(game.state.feedback, "11:00 boştu ama Can randevu alamadı.");
  assert.strictEqual(game.current.id, "b3-start");
  assert.strictEqual(game.state.schedule.pending, "11:00", "yanlış onay kanıtı silmez");
  const mistakes = game.state.totalMistakes;
  assert.strictEqual(mistakes, base[0] + 1, "yalnız yanlış onay sayılır");
  game.slotAction("try", "10:30");
  assert.strictEqual(game.state.schedule.report, true, "ek bildirim istemeden isteğe geçer");
  assert.strictEqual(game.state.schedule.marked, "11:00");
  game.slotAction("back");
  assert.deepStrictEqual(game.state.schedule.attempts, { "10:30": false, "11:00": false }, "geri dön iki sonucu korur");
  const decisions = game.state.decisions.length;
  game.slotAction("report");
  assert.strictEqual(game.state.schedule.marked, "11:00");
  assert.strictEqual(game.state.decisions.length, decisions, "geri gelince bulgu yeniden yazılmaz");
  assert.deepStrictEqual([game.state.totalMistakes, game.state.unnecessary, game.state.hintsShown], [mistakes, base[1], base[2]]);
  assert.ok(game.slotAction("fix"));
  assert.strictEqual(game.state.version, 2);
  assert.deepStrictEqual([game.state.schedule.pending, game.state.schedule.waiting, game.state.hintLevel, game.state.evidence.size],
    [null, false, 0, 0], "yeni düzeltme bekleyen bulguyu ve ipucu seviyesini sıfırlar");
  run(game, "slotAction", ["try|10:30", "try|11:00", "approve"]);
  assert.strictEqual(game.current.id, "b3-complete");
  game.next(); game.checkpoint();
  assert.strictEqual(A.resultNotes(game.summary)[2], "Boş saatin de kapandığını buldun.");
});

test("KK03 B3 v1: iki ret, yanlış kanıt Elif’in saati; tek 10:30 reddi bildirmeye yetmez; v2 iki sıra", () => {
  const game = toB3();
  run(game, "slotAction", ["try|10:30", "report", "fix", "try|10:30"]);
  assert.strictEqual(game.state.schedule.attempts["10:30"], false);
  game.slotAction("report");
  assert.strictEqual(game.state.schedule.report, false, "yalnız doğru 10:30 reddi hata değil");
  assert.strictEqual(game.state.feedback, "Boş saatte ne oluyor?");
  game.slotAction("approve");
  assert.strictEqual(game.state.feedback, "Boş saatte ne oluyor?");
  game.slotAction("try", "11:00");
  assert.strictEqual(game.state.schedule.attempts["11:00"], false, "v1 boş saati de reddeder");
  game.slotAction("report");
  assert.strictEqual(game.state.schedule.marked, null, "önceden bildirim yoksa iki satır karşılaştırılır");
  game.slotAction("mark", "10:30");
  assert.strictEqual(game.state.feedback, "10:30 zaten Elif’e ayrılmıştı.");
  game.slotAction("mark", "11:00"); game.slotAction("fix");
  assert.strictEqual(game.state.version, 2);
  game.slotAction("try", "11:00");
  game.slotAction("approve");
  assert.strictEqual(game.state.feedback, "10:30’u da dene.");
  game.slotAction("try", "10:30");
  assert.ok(game.slotAction("approve"));
  assert.strictEqual(game.current.id, "b3-complete");
  assert.strictEqual(game.slotAction("fix"), false);
  const forward = toB3();
  run(forward, "slotAction", ["try|10:30", "report", "fix", "try|10:30", "try|11:00", "report", "mark|11:00", "fix", "try|10:30"]);
  forward.slotAction("report");
  assert.strictEqual(forward.state.feedback, "11:00’i de dene.");
  forward.slotAction("try", "11:00"); forward.slotAction("report");
  assert.strictEqual(forward.state.feedback, "İki müşterinin saatlerini karşılaştır.", "v2'de hata yok, ilerletmez");
  assert.ok(forward.slotAction("approve"));
});

test("KK03 B3: eksik, fazla ya da yanlış kayıt onaylanmaz; hatalı onayda müşteri yazar", () => {
  const broken = [s => { s.slots["10:30"] = ["Can"]; }, s => { s.slots["11:00"] = []; }, s => { s.slots["10:30"].push("Selin"); },
    s => { s.slots["11:00"] = ["Deniz"]; }, s => { s.slots["11:00"].push("Can"); }, s => { s.slots["12:00"] = ["Can"]; }];
  for (const breakIt of broken) {
    const game = toB3();
    run(game, "slotAction", b3Flawless.slice(0, -1));
    breakIt(game.state.schedule);
    const snapshot = JSON.stringify(game.state.schedule.slots);
    game.slotAction("approve");
    assert.strictEqual(game.current.id, "b3-start", String(breakIt));
    assert.strictEqual(game.state.feedback, "Saatler doğru ama kayıtlar uyuşmuyor.");
    game.slotAction("report");
    assert.strictEqual(game.state.feedback, "Saatler doğru ama kayıtlar uyuşmuyor.");
    assert.strictEqual(JSON.stringify(game.state.schedule.slots), snapshot, "yanlış kayıt kendiliğinden düzelmez");
  }
  const missing = toB3();
  run(missing, "slotAction", b3Flawless.slice(0, 8)); missing.slotAction("try", "10:30");
  missing.slotAction("approve");
  assert.strictEqual(missing.current.id, "b3-start", "eksik yanıtla onay yok");
  const game = toB3();
  game.slotAction("approve");
  assert.strictEqual(game.state.feedback, "Önce bir saat iste.");
  game.slotAction("try", "10:30"); game.slotAction("approve");
  assert.deepStrictEqual(game.state.schedule.notice, ["Elif", "10:30’da geldim ama koltukta Can var."]);
  game.slotAction("report"); game.slotAction("fix");
  game.slotAction("try", "10:30"); game.slotAction("try", "11:00"); game.slotAction("approve");
  assert.deepStrictEqual(game.state.schedule.notice, ["Can", "11:00 boştu ama randevu alamadım."]);
  assert.strictEqual(game.state.totalMistakes, 3, "boş onay + iki hatalı onay");
  assert.deepStrictEqual(A.inspectBoard({ cast: A.mainCast, attempts: {}, slots: { "10:30": ["Elif"], "11:00": [] } }),
    { tried: [], errors: [], both: false, records: false, ready: false }, "denenmeyen saat ret sayılmaz");
});

test("KK05 B3 hatasız yol en fazla 11 dokunuş (yayın tuşu hariç)", () => {
  const game = toB3();
  let taps = 0;
  b3Flawless.forEach(x => { const [a, v] = x.split("|"); taps++; assert.ok(game.slotAction(a, v), x); });
  assert.strictEqual(game.current.id, "b3-complete");
  assert.ok(taps <= 11, "dokunuş: " + taps);
  assert.ok(!("tab" in game.state.schedule), "gizli takvim sekmesi yok");
});

// ---------------------------------------------------------------- KK06
test("KK06 Süre köprüleri kapsar; B3 complete'te null, son yayında tek yazım; sayaçlar köprüde sabit", () => {
  const game = newGame(); setup(game);
  game.tick(10); approveB1(game);
  const before = counts(game);
  game.next(); game.tick(40); game.advance();
  assert.deepStrictEqual(counts(game), before, "ilk köprü karar/hata/ipucu yazmaz");
  game.tick(20); game.cancelAction("cancel"); game.cancelAction("day", "tomorrow"); game.cancelAction("approve");
  const mid = counts(game);
  game.next(); game.tick(30); game.advance();
  assert.deepStrictEqual(counts(game), mid, "ikinci köprü karar/hata/ipucu yazmaz");
  game.tick(15); run(game, "slotAction", b3Flawless); game.checkpoint();
  assert.strictEqual(game.summary.anaOyunSaniye, null, "son yayından önce süre yok");
  const decisions = counts(game);
  game.tick(5); game.next(); game.checkpoint();
  assert.strictEqual(game.summary.anaOyunSaniye, 120);
  assert.deepStrictEqual(counts(game), decisions, "son yayın tuşu karar yazmaz");
  game.tick(60); game.gateAction("continue", "gec"); game.gateAction("interest", "hayir"); game.checkpoint();
  assert.strictEqual(game.summary.anaOyunSaniye, 120, "sonrası süreyi değiştirmez");
  assert.strictEqual(game.summary.sureSaniye, 180);
});

function toPractice(version) {
  const game = toGate();
  const random = Math.random; Math.random = () => (version === 1 ? 0.1 : 0.9);
  assert.ok(game.gateAction("continue", "tekrar")); Math.random = random;
  return game;
}

test("KK06 Tekrarın iki sonucu ve yanlış karar ana B3 kaydını değiştirmez", () => {
  for (const [version, decision, ok] of [[1, "report", true], [2, "approve", true], [1, "approve", false], [2, "report", false]]) {
    for (const order of ["busy", "free"]) {
      const game = toPractice(version);
      assert.strictEqual(game.view, "practice");
      const cast = game.state.schedule.cast;
      assert.strictEqual(cast.first, A.practiceCast.first);
      assert.strictEqual(game.state.hintLevel, 0);
      assert.deepStrictEqual(game.hints, [], "tekrarda ipucu yok");
      game.gateAction(decision);
      assert.strictEqual(game.state.feedback, "Karar vermeden önce iki saati de dene.");
      const times = order === "busy" ? [cast.busy, cast.free] : [cast.free, cast.busy];
      game.gateAction("try", times[0]);
      if (version === 2 || times[0] === cast.busy) {
        game.gateAction(decision);
        assert.strictEqual(game.view, "practice", "tek doğru yanıtla karar tamamlanmaz");
      }
      game.gateAction("try", times[1]);
      game.gateAction(decision);
      assert.strictEqual(game.view, "verdict");
      game.checkpoint();
      const s = game.summary;
      assert.strictEqual(s.devamTercihi, "tekrar");
      assert.strictEqual(s.devamSurumu, version);
      assert.strictEqual(s.devamBasladi, true);
      assert.strictEqual(s.devamTamamlandi, true);
      assert.strictEqual(s.devamKararlari.slice(-1)[0].basarili, ok, version + decision);
      const verdict = A.practiceVerdict(s);
      assert.strictEqual(verdict.title, ok ? "Doğru karar verdin" : "Bir ayrıntı gözden kaçtı");
      assert.strictEqual(verdict.text, version === 1 ? "15:00 boştu ama Deniz randevu alamadı."
        : "Selin’in 14:00 randevusu duruyor. Deniz 15:00’i aldı.");
      assert.strictEqual(s.bolumler[2].tamamlandi, true, "ana B3 kaydı korunur");
      assert.strictEqual(s.toplamYanlis, 0, "tekrar hataları ana toplamı değiştirmez");
      assert.ok(game.gateAction("finish")); assert.strictEqual(game.view, "question");
    }
  }
});

test("KK06 Tekrar v1: yalnız 15:00 reddi bildirmeye yeter; yalnız hatalı yanıtla onay bitmez", () => {
  const early = toPractice(1);
  const main = JSON.stringify(early.chapters.map(c => [c.decisions, c.totalMistakes, c.hintsShown]));
  early.gateAction("try", "15:00"); early.gateAction("report"); early.checkpoint();
  let s = early.summary;
  assert.strictEqual(early.view, "verdict");
  assert.deepStrictEqual([s.devamBasladi, s.devamTamamlandi, s.devamYaridaGecti], [true, true, false]);
  assert.deepStrictEqual(s.devamKararlari.map(d => d.adim), ["deneme", "karar"], "öncesinde sahte eksik kontrol yok");
  assert.deepStrictEqual([s.devamKararlari[1].secim, s.devamKararlari[1].basarili], ["report", true]);
  assert.strictEqual(A.practiceVerdict(s).text, "15:00 boştu ama Deniz randevu alamadı.");
  assert.strictEqual(JSON.stringify(early.chapters.map(c => [c.decisions, c.totalMistakes, c.hintsShown])), main);
  const onlyBusy = toPractice(1);
  onlyBusy.gateAction("try", "14:00"); onlyBusy.gateAction("report");
  assert.strictEqual(onlyBusy.view, "practice", "yalnız 14:00 reddi tamamlamaz");
  assert.strictEqual(onlyBusy.state.decisions.slice(-1)[0].adim, "eksik kontrol");
  const wrongApprove = toPractice(1);
  wrongApprove.gateAction("try", "15:00"); wrongApprove.gateAction("approve");
  assert.strictEqual(wrongApprove.view, "practice");
  assert.strictEqual(wrongApprove.state.feedback, "15:00 boştu ama randevu verilmedi.");
  wrongApprove.gateAction("report"); wrongApprove.checkpoint();
  s = wrongApprove.summary;
  assert.strictEqual(wrongApprove.view, "verdict", "karar yeniden verilebilir");
  assert.deepStrictEqual(s.devamKararlari.slice(-1)[0], { ...s.devamKararlari.slice(-1)[0], adim: "karar", secim: "report", basarili: true });
  assert.strictEqual(A.practiceVerdict(s).title, "Doğru karar verdin");
  const v2 = toPractice(2);
  v2.gateAction("try", "15:00"); v2.gateAction("approve");
  assert.strictEqual(v2.view, "practice", "v2'de tek kabul onayı tamamlamaz");
  v2.gateAction("skip"); v2.checkpoint();
  assert.deepStrictEqual([v2.view, v2.summary.devamYaridaGecti, v2.summary.devamTamamlandi], ["question", true, false]);
});

test("KK06 Geç: sonuçta, tekrar başında ve yarıda; yanıtsız soru ve üç yanıt", () => {
  const atResult = toGate(); atResult.gateAction("continue", "gec"); atResult.checkpoint();
  assert.deepStrictEqual([atResult.summary.devamTercihi, atResult.summary.devamBasladi, atResult.summary.devamYaridaGecti,
    atResult.summary.yeniVakaSorusuGoruldu, atResult.summary.yeniVakaIlgisi], ["gec", false, false, true, null]);
  const atStart = toGate(); atStart.gateAction("continue", "tekrar"); atStart.gateAction("skip"); atStart.checkpoint();
  assert.deepStrictEqual([atStart.summary.devamTercihi, atStart.summary.devamBasladi, atStart.summary.devamYaridaGecti,
    atStart.summary.devamTamamlandi], ["tekrar", false, true, false]);
  const midway = toGate(); midway.gateAction("continue", "tekrar");
  midway.gateAction("try", midway.state.schedule.cast.busy); midway.gateAction("skip"); midway.checkpoint();
  assert.deepStrictEqual([midway.summary.devamBasladi, midway.summary.devamYaridaGecti, midway.summary.devamTamamlandi],
    [true, true, false]);
  assert.strictEqual(midway.view, "question");
  const before = toGate(); before.checkpoint();
  assert.strictEqual(before.summary.yeniVakaSorusuGoruldu, false);
  assert.strictEqual(before.gateAction("interest", "evet"), false, "soru görülmeden yanıt yok");
  for (const answer of ["evet", "hayir", "gec"]) {
    const game = toGate(); game.gateAction("continue", "gec");
    assert.strictEqual(game.gateAction("interest", "belki"), false);
    assert.ok(game.gateAction("interest", answer)); game.checkpoint();
    const s = game.summary;
    assert.strictEqual(game.view, "end");
    assert.strictEqual(s.yeniVakaIlgisi, answer);
    assert.strictEqual(s.kapiCevabi, answer);
    assert.strictEqual(s.kapiCevabiMetni, { evet: "Evet, oynamak isterim", hayir: "Hayır, istemem", gec: "Geç" }[answer]);
    assert.strictEqual(game.gateAction("interest", "evet"), false, "yanıt bir kez verilir");
  }
});

test("KK06 Sonuç notları yapılanı anlatır, kişiyi etiketlemez", () => {
  const game = toGate(); game.checkpoint();
  assert.deepStrictEqual(A.resultNotes(game.summary),
    ["Kaybı yayından önce buldun.", "Yarınki randevunun korunduğunu gördün.", "Boş saatin de kapandığını buldun."]);
  const blind = newGame(); setup(blind); blind.launch(); blind.tryFirst(); blind.addBooking("Kerem"); blind.checkBooking("refresh");
  run(blind, "bookingAction", b1Fix); blind.bookingAction("approve"); blind.next(); blind.advance();
  blind.cancelAction("cancel"); blind.cancelAction("day", "tomorrow"); blind.cancelAction("report"); blind.cancelAction("approve");
  blind.next(); blind.advance();
  run(blind, "slotAction", ["try|10:30", "report", "fix", "try|10:30", "try|11:00"]);
  blind.showHint(); blind.slotAction("report"); blind.slotAction("mark", "11:00");
  run(blind, "slotAction", ["fix", "try|10:30", "try|11:00", "approve"]); blind.next(); blind.checkpoint();
  const notes = A.resultNotes(blind.summary);
  assert.strictEqual(notes[0], "Geri sarıp kaybı buldun.");
  assert.strictEqual(notes[1], "Tekrar bakıp yarınki randevuyu onayladın.");
  assert.strictEqual(notes[2], "İpucuyla boş saatin kapandığını buldun.");
  assert.ok(notes.every(n => !/(dikkatli|aceleci|tip|kişilik)/i.test(n)));
});

// ---------------------------------------------------------------- KK07
test("KK07 Sabit alan kümesi ve türler", () => {
  const game = toGate(); game.gateAction("continue", "gec"); game.gateAction("interest", "evet"); game.checkpoint();
  const s = game.summary;
  assert.deepStrictEqual(Object.keys(s), ["surum", "oturum", "baslangic", "zaman", "sureSaniye", "sonAdim", "anaOyunSaniye",
    "ilkKontrolSaniye", "devamTercihi", "devamBasladi", "devamTamamlandi", "devamYaridaGecti", "devamSurumu",
    "devamKararlari", "yeniVakaSorusuGoruldu", "yeniVakaIlgisi", "kapiCevabi", "kapiCevabiMetni", "isletme",
    "ilkYayinKarari", "testEtmedenYayin", "toplamYanlis", "ipucuSayisi", "bolumler"]);
  assert.strictEqual(s.bolumler.length, 3);
  assert.deepStrictEqual(Object.keys(s.bolumler[0]), ["bolum", "tamamlandi", "yanlis", "yenidenBaslatma", "ipucuSayisi",
    "kararlar", "yapilanKontroller", "uygulamaSurumu", "gereksizHataBildirimi"]);
  assert.deepStrictEqual(Object.keys(s.bolumler[0].kararlar[0]), ["adim", "secim", "basarili", "ipuclu", "ipucuSeviyesi", "tekrar", "surum"]);
  for (const key of ["sureSaniye", "anaOyunSaniye", "ilkKontrolSaniye", "toplamYanlis", "ipucuSayisi"]) assert.strictEqual(typeof s[key], "number", key);
  assert.strictEqual(s.isletme, "kuafor");
});

test("KK07 Kayıt geçmişi: son 50, aynı oturum güncellenir, bozuk veya engelli depolama oyunu durdurmaz", () => {
  const storage = memoryStorage();
  for (let i = 0; i < 55; i++) assert.ok(A.saveTestSummary(storage, { oturum: "o" + i, n: i }));
  let list = JSON.parse(storage.data["applab-test-ozetleri"]);
  assert.strictEqual(list.length, 50);
  assert.strictEqual(list[0].oturum, "o5");
  A.saveTestSummary(storage, { oturum: "o54", n: 99 });
  list = JSON.parse(storage.data["applab-test-ozetleri"]);
  assert.strictEqual(list.length, 50);
  assert.strictEqual(list[49].n, 99);
  assert.strictEqual(JSON.parse(storage.data["applab-test-ozeti"]).n, 99);

  const game = newGame(); setup(game); game.tryFirst(); game.checkpoint(); game.addBooking("Ayşe"); game.checkpoint();
  const own = JSON.parse(game.summary && JSON.stringify(game.summary));
  assert.strictEqual(own.sonAdim, "start.added");

  const broken = memoryStorage(); broken.data["applab-test-ozetleri"] = "{bozuk";
  assert.ok(A.saveTestSummary(broken, { oturum: "x" }));
  assert.strictEqual(JSON.parse(broken.data["applab-test-ozetleri"]).length, 1);
  broken.data["applab-test-ozetleri"] = "{\"a\":1}";
  assert.ok(A.saveTestSummary(broken, { oturum: "y" }));
  assert.strictEqual(JSON.parse(broken.data["applab-test-ozetleri"]).length, 1, "dizi olmayan veri yok sayılır");
  assert.strictEqual(A.saveTestSummary(null, { oturum: "z" }), false);
  const blocked = { getItem() { throw new Error("engelli"); }, setItem() { throw new Error("engelli"); } };
  assert.strictEqual(A.saveTestSummary(blocked, { oturum: "z" }), false);
  const offline = newGame({ storage: blocked }); setup(offline); offline.launch(); offline.checkpoint();
  assert.strictEqual(offline.summarySaved, false);
  assert.strictEqual(offline.summary.ilkYayinKarari, "hiç denemedi", "oyun bellekte sürer");
});

test("KK07 Kişisel veri yok: salon adı, renk ve serbest ad iki anahtarda da geçmez", () => {
  const storage = memoryStorage();
  const game = newGame({ storage }); setup(game, "Makas Atölyesi", "zumrut");
  game.tryFirst(); game.addBooking("Işıl Ğüşöç 390"); game.checkBooking("refresh");
  run(game, "bookingAction", b1Fix); game.bookingAction("approve"); game.next(); game.checkpoint();
  game.advance(); finishB2(game); run(game, "slotAction", b3Flawless); game.next();
  game.gateAction("continue", "gec"); game.gateAction("interest", "evet"); game.checkpoint();
  const stored = Object.values(storage.data).join("\n");
  for (const secret of ["Makas", "Atölyesi", "zumrut", "Zümrüt", "Işıl", "Ğüşöç", "AppLab’de", "paylaş"]) {
    assert.ok(!stored.includes(secret), secret);
  }
  assert.strictEqual(A.shareMessage("Makas Atölyesi"), "AppLab’de Makas Atölyesi için randevu uygulamamı kurup yayına aldım!");
});

test("KK03 B1 isteği mesajı: seçim sırası fark etmez, iki doğru şart tek cümlede birleşir", () => {
  const all = ["refresh", "screen", "device"];
  const subsets = [[], ["refresh"], ["screen"], ["device"], ["refresh", "screen"], ["refresh", "device"], ["screen", "device"], all];
  ["refresh", "device"].forEach(method => {
    const start = method === "device" ? "10:30’a randevu ekledim. Salonun telefonunda görünmedi."
      : "10:30’a randevu ekledim. Sayfayı yenileyince kayboldu.";
    subsets.forEach(subset => {
      const text = A.requestMessage(method, new Set(subset));
      const reversed = A.requestMessage(method, new Set(subset.slice().reverse()));
      assert.strictEqual(text, reversed, "sıra bağımsız");
      assert.ok(text.startsWith(start));
    });
    assert.strictEqual(A.requestMessage(method, new Set(["device", "refresh"])),
      start + " Yenileyince kayıt kalsın ve salonun telefonunda da görünsün.");
    assert.strictEqual(A.requestMessage(method, new Set(all)),
      start + " Yenileyince kayıt kalsın. Ekranda ‘Onaylandı’ yazsın. Salonun telefonunda da görünsün.");
    assert.strictEqual(A.requestMessage(method, new Set()), start);
  });
  // Davranış satırları: sıra korunur, saniye yok, 0–3 dizini değişmez.
  const rows = A.logRows("refresh");
  assert.strictEqual(rows.length, 4);
  assert.deepStrictEqual(rows.map(r => r[2]), [false, false, true, true]);
  assert.ok(rows.every(r => !/\d\d:\d\d:\d\d/.test(r.join(" "))));
});

test("KK07 Statik kurallar: Object.hasOwn ve :has() yok, dış adres ve ağ çağrısı yok, fiyat yok, 3 dosya", () => {
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!/Object\.hasOwn\b/.test(js));
  assert.ok(/Object\.prototype\.hasOwnProperty\.call/.test(js), "eski tarayıcı yardımcısı korunur");
  assert.ok(!/:has\(/.test(css + html));
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(js + html), "html/js dış adres");
  assert.ok(!/url\(\s*["']?https?:/.test(css), "css dış adres");
  assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)\b/.test(js), "ağ çağrısı");
  assert.ok(!/(₺|\bTL\b|fiyat|ücret|ödeme|satın al|abonelik)/i.test(js + html));
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map(m => m[1]).filter(r => !r.startsWith("data:"));
  assert.deepStrictEqual(refs.sort(), ["app.js", "styles.css"]);
  assert.ok(!/@import/.test(css), "css içe aktarma yok");
  assert.ok(/<title>[^<]*<\/title>/.test(html));
});

console.log(`\n${passed} test geçti${failed ? ", " + failed + " test kaldı" : ""}`);
