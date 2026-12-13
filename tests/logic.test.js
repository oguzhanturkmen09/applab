"use strict";
// Oyun mantığı testleri. Çalıştırma: node tests/logic.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const A = require(path.join(root, "app.js"));

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("ok  " + name); } catch (e) { console.error("HATA " + name + "\n  " + e.message); process.exitCode = 1; }
}

function memoryStorage() {
  const data = {};
  return { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
}

function newGame(extra = {}) {
  const timers = [];
  const game = A.createGame({ setTimer: fn => timers.push(fn), storage: memoryStorage(), ...extra });
  game.flush = () => { while (timers.length) timers.shift()(); };
  return game;
}

function setup(game, color = "mor") {
  assert.ok(game.chooseSalon(A.salonNames[0]));
  assert.strictEqual(game.view, "color");
  assert.ok(game.chooseColor(color));
  game.flush();
  assert.strictEqual(game.view, "ready", "hazırlık bitince doğrudan yayın kararı gelmeli");
}

function finishB1(game) {
  game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking("refresh");
  game.bookingAction("inspect"); game.bookingAction("log", 2); game.bookingAction("compose");
  game.bookingAction("toggle", "refresh"); game.bookingAction("toggle", "device"); game.bookingAction("fix");
  game.bookingAction("repeat"); game.bookingAction("test", "refresh"); game.bookingAction("test", "device");
  assert.ok(game.bookingAction("approve")); assert.ok(game.next());
}

function finishB2(game) {
  game.cancelAction("cancel"); game.cancelAction("day", "tomorrow");
  assert.ok(game.cancelAction("approve")); assert.ok(game.next());
}

test("Kurulum: ısınma yok, hazırlık → yayın kararı; ilk yayın kararı boş kalır", () => {
  const game = newGame();
  assert.strictEqual(game.chooseSalon("Bilinmeyen Salon"), false);
  assert.strictEqual(game.chooseColor("mor"), false, "ad seçilmeden renk seçilememeli");
  assert.ok(!("previewAction" in game), "ısınma eylemi kalmamalı");
  assert.deepStrictEqual(A.setupViews, ["order", "color", "making"]);
  setup(game);
  assert.strictEqual(game.appName, A.salonNames[0]);
  game.checkpoint();
  assert.strictEqual(game.summary.surum, "2026-12-13-v3");
  assert.strictEqual(game.summary.ilkYayinKarari, null);
  assert.strictEqual(game.summary.ilkKontrolSaniye, null, "karar verilmeden süre ölçülmemeli");
  assert.strictEqual(game.summary.ipucuSayisi, 0);
  assert.strictEqual(game.chapters[0].decisions.length, 0, "kurulum B1 kararlarına yazılmamalı");
});

test("Kurulum: ad → renk iki adım, renk yalnız iç uygulamayı seçer, kayıt ve ölçüm değişmez", () => {
  const game = newGame();
  assert.deepStrictEqual(A.salonColors.map(c => c.label), ["Mor", "Lacivert", "Zümrüt"]);
  assert.strictEqual(game.order.color, "mor", "varsayılan renk Mor");
  assert.ok(game.chooseSalon("Makas Atölyesi"));
  assert.strictEqual(game.view, "color");
  assert.strictEqual(game.appName, "Makas Atölyesi");
  assert.strictEqual(game.chooseSalon("Saç Durağı"), false, "renk adımında ad yeniden seçilmemeli");
  assert.strictEqual(game.chooseColor("kirmizi"), false);
  assert.strictEqual(game.view, "color");
  const before = A.progressRatio(newGame());
  assert.ok(A.progressRatio(game) > before, "renk adımı ilerlemeyi ilerletmeli");
  assert.ok(game.chooseColor("zumrut"));
  assert.strictEqual(game.view, "making");
  assert.strictEqual(game.order.color, "zumrut");
  game.flush();
  assert.strictEqual(game.view, "ready");
  game.checkpoint();
  assert.strictEqual(game.summary.ilkYayinKarari, null);
  const record = JSON.stringify(game.summary);
  assert.ok(!record.includes("zumrut") && !record.includes("Makas"), "ad ve renk pilot kaydına yazılmamalı");
});

test("B1 yeniden oynanınca ad ve renk korunur, oyun doğrudan yayın kararına döner", () => {
  const game = newGame();
  assert.ok(game.chooseSalon("Saç Durağı"));
  assert.ok(game.chooseColor("lacivert"));
  game.flush();
  game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking("refresh");
  game.bookingAction("inspect"); game.bookingAction("log", 2); game.bookingAction("compose");
  game.bookingAction("toggle", "refresh"); game.bookingAction("toggle", "device"); game.bookingAction("fix");
  game.bookingAction("repeat"); game.bookingAction("test", "refresh"); game.bookingAction("test", "device");
  assert.ok(game.bookingAction("approve"));
  assert.ok(game.replay());
  assert.strictEqual(game.view, "ready");
  assert.strictEqual(game.order.salon, "Saç Durağı");
  assert.strictEqual(game.order.color, "lacivert");
  assert.strictEqual(game.order.name, "", "deneme adı temizlenmeli");
  assert.strictEqual(game.launchedBlind, false);
});

test("ilkKontrolSaniye: Başla → ilk yayın kararı (dene ya da yayına al), sonraki adımlar değiştirmez", () => {
  for (const first of ["tryFirst", "launch"]) {
    let clock = Date.parse("2026-12-13T10:00:00Z");
    const game = newGame({ now: () => new Date(clock) });
    clock += 5000; game.chooseSalon(A.salonNames[0]);
    clock += 3000; game.chooseColor("mor"); game.flush();
    clock += 4000; game.checkpoint();
    assert.strictEqual(game.summary.ilkKontrolSaniye, null);
    assert.ok(game[first]());
    clock += 30000;
    if (first === "launch") game.tryFirst();
    game.addBooking("Ayşe");
    if (first === "tryFirst") game.launch();
    game.checkpoint();
    assert.strictEqual(game.summary.ilkKontrolSaniye, 12, first);
  }
});

test("B1 bitişi 'Uygulamayı yayına al' adımı ilk yayın kararını değiştirmez", () => {
  const game = newGame(); setup(game);
  finishB1(game); game.checkpoint();
  assert.strictEqual(game.summary.ilkYayinKarari, "doğruladı");
  assert.strictEqual(game.current.id, "b2-start");
  assert.ok(!game.chapters[0].decisions.some(d => d.adim === "yayın"), "bölüm sonu yayın kararı yazmamalı");
});

test("İlerleme çubuğu bölüm içinde geri gitmez (B2 yarın → bugün, B3 geri), B1 geri sarma yeni tur sayılır", () => {
  const game = newGame(); setup(game);
  assert.ok(game.launch());
  const launched = game.progress();
  assert.ok(game.tryFirst());
  assert.ok(game.progress() < launched, "geri sarma bilinçli olarak geri gider");
  game.addBooking("Kerem"); game.checkBooking("refresh");
  game.bookingAction("inspect"); game.bookingAction("log", 2); game.bookingAction("compose");
  game.bookingAction("toggle", "refresh"); game.bookingAction("toggle", "device"); game.bookingAction("fix");
  game.bookingAction("repeat"); game.bookingAction("test", "refresh"); game.bookingAction("test", "device");
  game.bookingAction("approve"); game.next();
  const start = game.progress();
  game.cancelAction("day", "tomorrow");
  const tomorrow = game.progress();
  assert.ok(tomorrow > start);
  game.cancelAction("day", "today");
  assert.strictEqual(game.progress(), tomorrow, "B2 bugüne dönünce çubuk geri gitmemeli");
  finishB2(game);
  game.slotAction("try", "10:30"); game.slotAction("report"); game.slotAction("fix");
  game.slotAction("try", "10:30"); game.slotAction("try", "11:00"); game.slotAction("report");
  const report = game.progress();
  assert.ok(game.slotAction("back"));
  assert.strictEqual(game.progress(), report, "B3 geri tuşu çubuğu geri götürmemeli");
});

test("İlk yayın kararı: önce deneyen 'doğruladı', kör yayın 'hiç denemedi' ve geri sarma kararı değiştirmez", () => {
  const a = newGame(); setup(a); finishB1(a); a.checkpoint();
  assert.strictEqual(a.summary.ilkYayinKarari, "doğruladı");
  const b = newGame(); setup(b); assert.ok(b.launch()); assert.ok(b.tryFirst());
  b.addBooking("Kerem"); b.checkBooking("device"); b.checkpoint();
  assert.strictEqual(b.summary.ilkYayinKarari, "hiç denemedi");
});

test("B1 isteği: çeldirici seçilirse düzeltme istenemez ve hata sayılır", () => {
  const game = newGame(); setup(game);
  game.tryFirst(); game.addBooking("Ayşe"); game.checkBooking("refresh");
  game.bookingAction("inspect"); game.bookingAction("log", 2); game.bookingAction("compose");
  ["refresh", "device", "screen"].forEach(k => game.bookingAction("toggle", k));
  assert.ok(game.bookingAction("fix"));
  assert.strictEqual(game.current.kind, "request");
  assert.match(game.state.feedback, /Onaylandı/);
  game.bookingAction("toggle", "screen"); game.bookingAction("fix");
  assert.strictEqual(game.current.kind, "verify");
});

test("İpucu yalnız İpucu tuşuyla sayılır (yanlış deneme ve geri sarma saymaz)", () => {
  const game = newGame(); setup(game);
  game.launch(); game.tryFirst();
  game.addBooking("Selin"); game.checkBooking("refresh"); game.bookingAction("inspect");
  game.bookingAction("log", 0); game.checkpoint();
  assert.strictEqual(game.summary.ipucuSayisi, 0);
  assert.ok(game.showHint()); game.checkpoint();
  assert.strictEqual(game.summary.ipucuSayisi, 1);
});

function toB3() { const g = newGame(); setup(g); finishB1(g); finishB2(g); assert.strictEqual(g.current.id, "b3-start"); return g; }

test("B3: Elif baştan kayıtlı, gizli takvim şartı yok, hatasız yol 11 dokunuş (main ≈16)", () => {
  const game = toB3();
  let taps = 0; const t = (a, v) => { taps++; return game.slotAction(a, v); };
  assert.deepStrictEqual(game.state.schedule.slots["10:30"], ["Elif"]);
  t("try", "10:30"); t("report"); assert.strictEqual(game.state.schedule.marked, "10:30", "tek denemede liste atlanır");
  t("fix"); assert.strictEqual(game.state.version, 1);
  t("try", "10:30"); t("try", "11:00"); t("report"); t("mark", "11:00"); t("fix");
  assert.strictEqual(game.state.version, 2);
  t("try", "10:30"); t("try", "11:00");
  assert.ok(t("approve")); assert.strictEqual(game.current.kind, "complete");
  assert.ok(taps <= 11, "dokunuş: " + taps);
  assert.ok(!("tab" in game.state.schedule));
});

test("B3: hatalı onayda müşteri bildirimi, v1'de iki saat denenmeden bildirim yok", () => {
  const game = toB3();
  game.slotAction("try", "10:30"); game.slotAction("approve");
  assert.strictEqual(game.state.schedule.notice[0], "Elif");
  game.slotAction("report"); game.slotAction("fix");
  game.slotAction("try", "10:30"); game.slotAction("report");
  assert.strictEqual(game.state.schedule.report, false);
  game.slotAction("try", "11:00"); game.slotAction("approve");
  assert.strictEqual(game.state.schedule.notice[0], "Can");
});

test("Gönüllü tekrar: v1 hatasını bildirmek doğru karar (eski app.js:570 kilidi yok), taze isim/saat", () => {
  for (const version of [1, 2]) {
    const game = toB3();
    ["try|10:30", "report", "fix", "try|10:30", "try|11:00", "report", "mark|11:00", "fix", "try|10:30", "try|11:00", "approve"]
      .forEach(x => { const [a, v] = x.split("|"); game.slotAction(a, v); });
    assert.ok(game.next());
    const random = Math.random; Math.random = () => (version === 1 ? 0.1 : 0.9);
    assert.ok(game.gateAction("continue", "tekrar")); Math.random = random;
    const cast = game.state.schedule.cast;
    assert.strictEqual(cast.first, A.practiceCast.first);
    game.gateAction("try", cast.busy); game.gateAction("try", cast.free);
    game.gateAction(version === 1 ? "report" : "approve");
    assert.strictEqual(game.view, "verdict");
    game.checkpoint();
    assert.strictEqual(game.summary.devamKararlari.slice(-1)[0].basarili, true, "sürüm " + version);
    assert.strictEqual(game.summary.bolumler[2].tamamlandi, true, "ana B3 kaydı korunur");
  }
});

test("Kapı fiyatsız ve şema alanları yerinde", () => {
  const game = toB3();
  ["try|10:30", "report", "fix", "try|10:30", "try|11:00", "report", "mark|11:00", "fix", "try|10:30", "try|11:00", "approve"]
    .forEach(x => { const [a, v] = x.split("|"); game.slotAction(a, v); });
  game.next(); game.gateAction("continue", "gec"); game.gateAction("interest", "evet"); game.checkpoint();
  const s = game.summary;
  for (const key of ["surum", "oturum", "ilkKontrolSaniye", "ipucuSayisi", "ilkYayinKarari", "bolumler", "anaOyunSaniye",
    "devamTercihi", "devamBasladi", "devamTamamlandi", "devamYaridaGecti", "yeniVakaSorusuGoruldu", "yeniVakaIlgisi"]) {
    assert.ok(key in s, key);
  }
  assert.strictEqual(s.yeniVakaIlgisi, "evet");
  assert.strictEqual(s.bolumler.length, 3);
});

test("Statik kurallar: Object.hasOwn ve :has() yok, dış adres yok, fiyat yok, 3 dosya", () => {
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(!/Object\.hasOwn\b/.test(js));
  assert.ok(!/:has\(/.test(css));
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(js + html), "html/js dış adres");
  assert.ok(!/url\(\s*["']?https?:/.test(css), "css dış adres");
  assert.ok(!/(₺|\bTL\b|fiyat|ücret)/i.test(js + html));
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map(m => m[1]).filter(r => !r.startsWith("data:"));
  assert.deepStrictEqual(refs.sort(), ["app.js", "styles.css"]);
});

console.log(`\n${passed} test geçti`);
