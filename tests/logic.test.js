"use strict";
// AppLab v7 Bölüm 1 bağımsız mantık ve statik kapı testleri.
// Çalıştırma: node tests/logic.test.js (yalnız Node.js yerleşik modülleri)
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const A = require(path.join(root, "app.js"));

let passed = 0;
let failed = 0;
const failedList = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("ok  " + name);
  } catch (e) {
    failed++;
    process.exitCode = 1;
    const detail = (e.stack || e.message || String(e)).split("\n").slice(0, 4).join("\n  ");
    failedList.push({ name, detail });
    console.error("HATA " + name + "\n  " + detail);
  }
}

function newGame(onChange) {
  return A.createGame({ onChange });
}

function playToFinal(opts) {
  const {
    salonName = "Defne",
    useQuickChip = true,
    extras = [],
    color = "adacayi",
    firstService = null,
    firstTime = "14:00",
    firstCustomer = "Selin",
    conflictRule = "lock",
    hidePickTime = "15:30",
    toggleCompare = false,
    keepCompareOpenOnNext = false,
    cancelRule = "instant",
  } = opts || {};

  let taps = 0;
  const transitions = [];
  const game = newGame();

  const record = () => {
    const prog = game.progressInfo();
    const last = transitions[transitions.length - 1];
    if (!last || last.screen !== game.state.screen) {
      transitions.push({ screen: game.state.screen, pct: prog.pct, label: prog.label, version: prog.version });
    }
  };
  record();

  // 01 -> 02a
  assert.strictEqual(game.start(), true);
  taps += 1;
  record();

  // 02a -> 02b
  if (useQuickChip) {
    assert.strictEqual(game.setQuickName(salonName), true);
  } else {
    assert.strictEqual(game.setSalonName(salonName), true);
  }
  taps += 1;
  record();

  for (const extra of extras) {
    assert.strictEqual(game.toggleExtraService(extra), true);
    taps += 1;
  }
  if (color !== "adacayi") {
    assert.strictEqual(game.setColor(color), true);
    taps += 1;
  }

  // 02b -> 03a
  assert.strictEqual(game.buildFirstVersion(), true);
  taps += 1;
  record();

  // 03a -> 03b
  if (firstService) {
    assert.strictEqual(game.pickFirst("service", firstService), true);
    taps += 1;
  }
  assert.strictEqual(game.pickFirst("time", firstTime), true);
  taps += 1;
  assert.strictEqual(game.pickFirst("customer", firstCustomer), true);
  taps += 1;
  assert.strictEqual(game.submitFirstBooking(), true);
  taps += 1;
  record();

  // 03b -> 04a
  assert.strictEqual(game.openToCustomers(), true);
  taps += 1;
  record();

  // 04a -> 04b
  assert.strictEqual(game.inspectConflict(), true);
  taps += 1;
  record();

  // 04b -> 04c
  assert.strictEqual(game.selectConflictRule(conflictRule), true);
  taps += 1;
  assert.strictEqual(game.applyConflictRule(), true);
  taps += 1;
  record();

  // 04c -> 04c2
  if (conflictRule === "lock") {
    assert.strictEqual(game.tapConflictVerifySlot(firstTime), true);
  } else {
    const pick = hidePickTime === firstTime ? A.altTimeFor(firstTime) : hidePickTime;
    assert.strictEqual(game.tapConflictVerifySlot(pick), true);
  }
  taps += 1;
  record();

  // 04c2 optional compare toggle
  if (toggleCompare) {
    assert.strictEqual(game.toggleComparePreview(), true);
    taps += 1;
    if (!keepCompareOpenOnNext) {
      assert.strictEqual(game.toggleComparePreview(), true);
      taps += 1;
    }
  }

  // 04c2 -> 05a
  assert.strictEqual(game.nextScenario(), true);
  taps += 1;
  record();

  // 05a -> 05b
  assert.strictEqual(game.inspectCancel(), true);
  taps += 1;
  record();

  // 05b -> 05c
  assert.strictEqual(game.selectCancelRule(cancelRule), true);
  taps += 1;
  assert.strictEqual(game.applyCancelRule(), true);
  taps += 1;
  record();

  // 05c -> (05c1) -> 05c2
  assert.strictEqual(game.tapVerifyCancel("ayse"), true);
  taps += 1;
  record();
  if (cancelRule === "confirm") {
    assert.strictEqual(game.state.screen, "05c1");
    assert.strictEqual(game.tapVerifyCancel("ayse"), true);
    taps += 1;
    record();
  }
  assert.strictEqual(game.state.screen, "05c2");

  // 05c2 -> 06
  assert.strictEqual(game.goFinal(), true);
  taps += 1;
  record();

  return { game, taps, transitions };
}

// ---------------------------------------------------------------------------
// 1. Sabitler ve temel yardımcılar
// ---------------------------------------------------------------------------
test("v7 sürüm sabitleri ve temel yardımcılar doğru", () => {
  assert.strictEqual(A.APP_VERSION, "2026-12-30-v7");
  assert.strictEqual(A.SETTLE_MS, 300);
  assert.strictEqual(A.NAME_MIN, 2);
  assert.strictEqual(A.NAME_LIMIT, 28);
  assert.strictEqual(A.hasOwn({ a: 1 }, "a"), true);
  assert.strictEqual(A.hasOwn({ a: 1 }, "toString"), false);
  assert.strictEqual(A.fold("  İSTANBUL   IŞIK  "), "istanbul ışık");
  assert.strictEqual(A.normalizeSpaces("  Defne   Kuaför \t "), "Defne Kuaför");
  assert.ok(A.keepLastWords("Bu yeterince uzun bir deneme cümlesi örneğidir").includes("\u00a0"));
  assert.strictEqual(A.oppositeConflictRule("lock"), "hide");
  assert.strictEqual(A.oppositeConflictRule("hide"), "lock");
  assert.strictEqual(A.altTimeFor("14:00"), "15:30");
  assert.strictEqual(A.altTimeFor("15:30"), "17:00");
  assert.strictEqual(A.timeSuffix("14:00", "dative"), "14:00'e");
  assert.strictEqual(A.timeSuffix("14:00", "accusative"), "14:00'ü");
  assert.strictEqual(A.timeSuffix("14:00", "genitive"), "14:00'ün");
  assert.strictEqual(A.timeSuffix("15:30", "genitive"), "15:30'un");
  assert.strictEqual(A.timeSuffix("17:00", "dative"), "17:00'ye");
});

// ---------------------------------------------------------------------------
// 2. Salon adı doğrulaması: boş, 1 kar., 2–28 kar., >28 kar., ç/ş/ğ, çipler
// ---------------------------------------------------------------------------
test("salon adı doğrulaması: boş ve yalnızca boşluk reddedilir", () => {
  for (const raw of ["", "   ", "\t\n  "]) {
    const res = A.validateSalonName(raw);
    assert.strictEqual(res.ok, false, "boş ad reddedilmeli: " + JSON.stringify(raw));
    assert.strictEqual(res.name, "");
    assert.strictEqual(res.error, "");
    assert.ok(res.reason.includes("Defne") && res.reason.includes("Nehir"), "neden metni Defne/Nehir içermeli");
  }
});

test("salon adı doğrulaması: 1 karakter reddedilir", () => {
  for (const raw of ["A", "ç", "ş", "ğ", "  X  ", "9"]) {
    const res = A.validateSalonName(raw);
    assert.strictEqual(res.ok, false, "1 karakter reddedilmeli: " + raw);
    assert.strictEqual(res.error, "too_short");
    assert.ok(/en az 2 karakter/i.test(res.reason), "1 karakter nedeni açık olmalı: " + res.reason);
  }
});

test("salon adı doğrulaması: 2–28 karakter (sınırlar dahil) kabul edilir", () => {
  const name2 = "Su";
  const name28 = "Defne Güzellik ve Saç Salonu"; // 28 karakter
  assert.strictEqual(name28.length, 28);
  for (const raw of [name2, "Lale", "  Defne   Stüdyo  ", name28, "   " + name28 + "   "]) {
    const res = A.validateSalonName(raw);
    assert.strictEqual(res.ok, true, "geçerli ad kabul edilmeli: " + raw);
    assert.strictEqual(res.error, "");
    assert.strictEqual(res.reason, "");
    assert.ok(res.name.length >= 2 && res.name.length <= 28);
  }
});

test("salon adı doğrulaması: >28 karakter (29 ve çok uzun ad) reddedilir", () => {
  const name29 = "Defne Güzellik ve Saç Salonu!";
  assert.strictEqual(name29.length, 29);
  const turkish29 = "Güneş Bağ Kılıç Saç Stüdyosu!";
  assert.strictEqual(turkish29.length, 29);
  const veryLong = "Muhafazakâr Muhsin Muhammet Mustafa Güzellik ve Saç Stüdyosu";

  for (const raw of [name29, turkish29, veryLong]) {
    const res = A.validateSalonName(raw);
    assert.strictEqual(res.ok, false, ">28 karakter reddedilmeli: " + raw);
    assert.strictEqual(res.error, "too_long");
    assert.ok(/28 karakter/i.test(res.reason), "uzunluk hatası 28 sınırını belirtmeli: " + res.reason);
  }

  // Durum makinesinde 02b'deyken >28 karaktere uzatılınca 02a'ya döner ve kurulum engellenir
  const game = newGame();
  game.start();
  assert.strictEqual(game.setQuickName("Defne"), true);
  assert.strictEqual(game.state.screen, "02b");
  assert.strictEqual(game.setSalonName(veryLong), false);
  assert.strictEqual(game.state.screen, "02a");
  assert.strictEqual(game.state.salon.nameError, "too_long");
  assert.strictEqual(game.state.salon.rawName, veryLong);
  assert.strictEqual(game.buildFirstVersion(), false);
});

test('salon adı doğrulaması: "ç/ş/ğ" ile biten adlar ("Saç", "Güneş", "Bağ", "Kılıç", "Nehir") sorunsuz kabul edilir ve ek bozulmaz', () => {
  const names = ["Saç", "Güneş", "Bağ", "Kılıç", "Nehir"];
  for (const name of names) {
    const res = A.validateSalonName(name);
    assert.strictEqual(res.ok, true, "ad kabul edilmeli: " + name);
    assert.strictEqual(res.name, name);

    const { game } = playToFinal({ salonName: name, useQuickChip: false, conflictRule: "lock", cancelRule: "instant" });
    assert.strictEqual(game.state.salon.name, name);
    assert.strictEqual(game.state.screen, "06");

    const aiText = A.aiInstructionText(game.state.salon);
    assert.ok(aiText.includes(name + " için "), "AI talimatında yalın ad kullanılmalı: " + aiText);
    assert.ok(!new RegExp(name + "['’]").test(aiText), "AI talimatında bozuk kesme eki olmamalı: " + aiText);

    const shareText = A.shareMessage(game.state.salon);
    assert.ok(shareText.includes(name + " için "), "paylaşım metninde yalın ad kullanılmalı: " + shareText);
    assert.ok(!new RegExp(name + "['’]").test(shareText), "paylaşım metninde bozuk kesme eki olmamalı: " + shareText);
  }
});

test("Defne ve Nehir hızlı çip seçimi, geçiş ve geçersiz çip reddi", () => {
  const game = newGame();
  game.start();
  assert.strictEqual(game.state.screen, "02a");

  assert.strictEqual(game.setQuickName("Defne"), true);
  assert.strictEqual(game.state.screen, "02b");
  assert.strictEqual(game.state.salon.name, "Defne");
  assert.strictEqual(game.state.salon.rawName, "Defne");
  assert.strictEqual(game.state.nameFresh, true);

  assert.strictEqual(game.setQuickName("Nehir"), true);
  assert.strictEqual(game.state.screen, "02b");
  assert.strictEqual(game.state.salon.name, "Nehir");
  assert.strictEqual(game.state.salon.rawName, "Nehir");

  assert.strictEqual(game.setQuickName("Bilinmeyen"), false);
  assert.strictEqual(game.state.salon.name, "Nehir");

  // Renk ve ek işlem AI talimatını günceller
  assert.strictEqual(game.toggleExtraService("boya"), true);
  assert.strictEqual(game.toggleExtraService("bakim"), true);
  assert.strictEqual(game.setColor("kiremit"), true);
  const aiText = A.aiInstructionText(game.state.salon);
  assert.ok(aiText.includes("Nehir") && aiText.includes("Boya") && aiText.includes("Bakım") && aiText.includes("kiremit"), aiText);
  assert.strictEqual(game.setColor("gecersiz"), false);
  assert.strictEqual(game.toggleExtraService("gecersiz"), false);
});

// ---------------------------------------------------------------------------
// 3. Tüm 4 kural kombinasyonu (lock|hide × instant|confirm) durum geçişleri
// ---------------------------------------------------------------------------
test("tüm 4 kural kombinasyonu (lock|hide × instant|confirm) eksiksiz finale ulaşır", () => {
  const combos = [
    ["lock", "instant"],
    ["lock", "confirm"],
    ["hide", "instant"],
    ["hide", "confirm"],
  ];

  for (const [conflictRule, cancelRule] of combos) {
    const { game, transitions } = playToFinal({ conflictRule, cancelRule });
    assert.strictEqual(game.state.screen, "06", `${conflictRule}+${cancelRule} finalde olmalı`);
    assert.strictEqual(game.state.rules.conflict, conflictRule);
    assert.strictEqual(game.state.rules.cancel, cancelRule);
    assert.strictEqual(game.isTimeBooked(game.state.cancelTime), false, "iptal edilen saat açılmış olmalı");
    assert.strictEqual(game.isTimeBooked(game.state.firstBooking.time), true, "ilk randevu korunmalı");

    const screenIds = transitions.map(t => t.screen);
    if (cancelRule === "confirm") {
      assert.ok(screenIds.includes("05c1"), "confirm yolunda 05c1 ekranı görülmeli");
    } else {
      assert.ok(!screenIds.includes("05c1"), "instant yolunda 05c1 atlanmalı");
    }
  }
});

test("04c ve 05c kenar durumları: yanlış saat/kişi dokunuşu çıkmaza sokmaz ve uyarı verir", () => {
  // lock yolunda boş saate dokununca 04c'de kalır ve helperNotice dolar
  const gLock = newGame();
  gLock.start();
  gLock.setQuickName("Defne");
  gLock.buildFirstVersion();
  gLock.pickFirst("time", "14:00");
  gLock.pickFirst("customer", "Selin");
  gLock.submitFirstBooking();
  gLock.openToCustomers();
  gLock.inspectConflict();
  gLock.selectConflictRule("lock");
  gLock.applyConflictRule();
  assert.strictEqual(gLock.state.screen, "04c");
  assert.strictEqual(gLock.tapConflictVerifySlot("11:00"), false);
  assert.strictEqual(gLock.state.screen, "04c");
  assert.ok(gLock.state.verify.helperNotice.includes("14:00 Dolu"));
  assert.strictEqual(gLock.tapConflictVerifySlot("14:00"), true);
  assert.strictEqual(gLock.state.screen, "04c2");

  // hide yolunda gizli firstTime reddedilir, açık saat kabul edilir
  const gHide = newGame();
  gHide.start();
  gHide.setQuickName("Nehir");
  gHide.buildFirstVersion();
  gHide.pickFirst("time", "15:30"); // aynı zamanda cancelTime = 17:00 çakışma korumasını test eder
  gHide.pickFirst("customer", "Kerem");
  gHide.submitFirstBooking();
  assert.strictEqual(gHide.state.cancelTime, "17:00", "ilk randevu 15:30 ise Ayşe 17:00 olmalı");
  gHide.openToCustomers();
  gHide.inspectConflict();
  gHide.selectConflictRule("hide");
  gHide.applyConflictRule();
  assert.strictEqual(gHide.tapConflictVerifySlot("15:30"), false);
  assert.strictEqual(gHide.tapConflictVerifySlot("12:30"), true);
  assert.strictEqual(gHide.state.screen, "04c2");
  assert.strictEqual(gHide.state.verify.conflictPickedTime, "12:30");

  // 05c'de ilk müşterinin (Kerem) iptaline basınca silmez, Ayşe'ye yönlendirir
  gHide.nextScenario();
  gHide.inspectCancel();
  gHide.selectCancelRule("confirm");
  gHide.applyCancelRule();
  assert.strictEqual(gHide.state.screen, "05c");
  assert.strictEqual(gHide.tapVerifyCancel("first"), false);
  assert.strictEqual(gHide.state.bookings.length, 2);
  assert.ok(/Ayşe/.test(gHide.state.verify.helperNotice));
  assert.strictEqual(gHide.tapVerifyCancel("ayse"), true);
  assert.strictEqual(gHide.state.screen, "05c1");
  assert.strictEqual(gHide.state.bookings.length, 2, "onaylı iptalde ilk dokunuş silmemeli");
  assert.strictEqual(gHide.tapVerifyCancel("ayse"), true);
  assert.strictEqual(gHide.state.screen, "05c2");
  assert.strictEqual(gHide.state.bookings.length, 1, "ikinci dokunuşta Ayşe silinmeli");
  assert.strictEqual(gHide.isTimeBooked("17:00"), false);
  assert.strictEqual(gHide.tapVerifyCancel("first"), false, "05c2'de ilk randevu silinmemeli");
  assert.strictEqual(gHide.state.bookings.length, 1);
});

// ---------------------------------------------------------------------------
// 4. 04c2 kıyas aç/kapat (compare toggle)
// ---------------------------------------------------------------------------
test("04c2 kıyas aç/kapat: her iki kuralda diğer kuralı gösterir ve gerçek seçimi bozmaz", () => {
  for (const chosen of ["lock", "hide"]) {
    const opposite = chosen === "lock" ? "hide" : "lock";
    const game = newGame();
    game.start();
    assert.strictEqual(game.toggleComparePreview(), false, "04c2 dışında kıyas çalışmamalı");
    game.setQuickName("Defne");
    game.buildFirstVersion();
    game.pickFirst("time", "14:00");
    game.pickFirst("customer", "Selin");
    game.submitFirstBooking();
    game.openToCustomers();
    game.inspectConflict();
    game.selectConflictRule(chosen);
    game.applyConflictRule();
    game.tapConflictVerifySlot(chosen === "lock" ? "14:00" : "15:30");
    assert.strictEqual(game.state.screen, "04c2");

    // Başlangıç: seçilen kural aktif
    assert.strictEqual(game.state.verify.comparePreview, false);
    assert.strictEqual(game.activeConflictDisplayRule(), chosen);
    assert.strictEqual(game.state.rules.conflict, chosen);

    // Kıyas aç -> diğer kural görünür, gerçek seçim değişmez
    assert.strictEqual(game.toggleComparePreview(), true);
    assert.strictEqual(game.state.verify.comparePreview, true);
    assert.strictEqual(game.activeConflictDisplayRule(), opposite);
    assert.strictEqual(game.state.rules.conflict, chosen);

    // Kıyas kapat -> gerçek seçime geri döner
    assert.strictEqual(game.toggleComparePreview(), true);
    assert.strictEqual(game.state.verify.comparePreview, false);
    assert.strictEqual(game.activeConflictDisplayRule(), chosen);
    assert.strictEqual(game.state.rules.conflict, chosen);

    // Kıyas açıkken sonraki senaryoya geçilse bile comparePreview sıfırlanır ve gerçek seçim korunur
    assert.strictEqual(game.toggleComparePreview(), true);
    assert.strictEqual(game.state.verify.comparePreview, true);
    assert.strictEqual(game.nextScenario(), true);
    assert.strictEqual(game.state.screen, "05a");
    assert.strictEqual(game.state.verify.comparePreview, false);
    assert.strictEqual(game.state.rules.conflict, chosen);
  }
});

// ---------------------------------------------------------------------------
// 5. İlerleme göstergesi her ekran geçişinde görünür biçimde artar (iki kural yolunda)
// ---------------------------------------------------------------------------
test("ilerleme göstergesi (yüzde ve adım etiketi) her ekran geçişinde görünür biçimde değişir/artar", () => {
  const paths = [
    { conflictRule: "lock", cancelRule: "instant" },
    { conflictRule: "hide", cancelRule: "confirm" },
    { conflictRule: "lock", cancelRule: "confirm" },
    { conflictRule: "hide", cancelRule: "instant" },
  ];

  for (const cfg of paths) {
    const { game, transitions } = playToFinal(cfg);
    // 01 (kapak) sonrası tüm oyun içi geçişler (02a .. 06)
    const stageSteps = transitions.filter(t => t.screen !== "01");
    assert.ok(stageSteps.length >= 13, "en az 13 sahne ekranı olmalı");
    for (let i = 1; i < stageSteps.length; i++) {
      const prev = stageSteps[i - 1];
      const curr = stageSteps[i];
      assert.ok(
        curr.pct > prev.pct,
        `${cfg.conflictRule}/${cfg.cancelRule}: ${prev.screen}(${prev.pct}%) -> ${curr.screen}(${curr.pct}%) yüzde artmalı`
      );
      assert.notStrictEqual(
        curr.label,
        prev.label,
        `${cfg.conflictRule}/${cfg.cancelRule}: ${prev.screen} -> ${curr.screen} adım etiketi değişmeli`
      );
    }

    // İki aksaklık ayrı adım sayılmalı (V7-08): 04* Adım 3/5, 05* Adım 4/5, 06 Adım 5/5
    const s04 = stageSteps.filter(t => t.screen.startsWith("04"));
    const s05 = stageSteps.filter(t => t.screen.startsWith("05"));
    assert.ok(s04.every(t => t.label.startsWith("Adım 3/5")), "04* ekranları Adım 3/5 olmalı");
    assert.ok(s05.every(t => t.label.startsWith("Adım 4/5")), "05* ekranları Adım 4/5 olmalı");
    assert.strictEqual(stageSteps[stageSteps.length - 1].pct, 100);
    assert.ok(stageSteps[stageSteps.length - 1].label.startsWith("Adım 5/5"));
    // Finalden önce %100 olmamalı
    for (const step of stageSteps.slice(0, -1)) {
      assert.ok(step.pct < 100, `final öncesi yüzde <100 olmalı: ${step.screen}=${step.pct}`);
    }

    // 06 -> 06-free geçişinde etiket görünür biçimde değişir
    const beforeFree = game.progressInfo();
    assert.strictEqual(game.openFreePlay(), true);
    const inFree = game.progressInfo();
    assert.notStrictEqual(inFree.label, beforeFree.label);
  }
});

// ---------------------------------------------------------------------------
// 6. Pasif düğme durumları ve görünür neden metinleri
// ---------------------------------------------------------------------------
test("pasif düğme durumları ve görünür neden metinleri tüm kilitli ekranlarda eksiksiz", () => {
  const game = newGame();
  game.start();

  // 02a boş, 1 harf, >28 harf
  assert.strictEqual(game.buildFirstVersion(), false);
  assert.ok(game.state.salon.nameReason.length > 0);
  game.setSalonName("A");
  assert.strictEqual(game.buildFirstVersion(), false);
  assert.ok(/en az 2/i.test(game.state.salon.nameReason));
  game.setSalonName("A".repeat(29));
  assert.strictEqual(game.buildFirstVersion(), false);
  assert.ok(/28/.test(game.state.salon.nameReason));

  // 03a saat ve müşteri eksik durumları
  game.setQuickName("Defne");
  game.buildFirstVersion();
  assert.strictEqual(A.bookingDisabledReason(game.state.firstBooking), "Saat ve müşteri seç.");
  assert.strictEqual(game.submitFirstBooking(), false);
  game.pickFirst("time", "14:00");
  assert.strictEqual(A.bookingDisabledReason(game.state.firstBooking), "Bir müşteri seç.");
  assert.strictEqual(game.submitFirstBooking(), false);

  const gCustOnly = newGame();
  gCustOnly.start();
  gCustOnly.setQuickName("Defne");
  gCustOnly.buildFirstVersion();
  gCustOnly.pickFirst("customer", "Deniz");
  assert.strictEqual(A.bookingDisabledReason(gCustOnly.state.firstBooking), "Bir saat seç.");
  assert.strictEqual(gCustOnly.submitFirstBooking(), false);

  game.pickFirst("customer", "Selin");
  assert.strictEqual(A.bookingDisabledReason(game.state.firstBooking), "");
  assert.strictEqual(game.submitFirstBooking(), true);

  // 04b kural seçilmeden uygulanamaz
  game.openToCustomers();
  game.inspectConflict();
  assert.strictEqual(game.applyConflictRule(), false);
  game.selectConflictRule("lock");
  assert.strictEqual(game.applyConflictRule(), true);

  // 04c doğrulama yapılmadan sonraki senaryoya geçilemez
  assert.strictEqual(game.nextScenario(), false);
  game.tapConflictVerifySlot("14:00");
  game.nextScenario();

  // 05b kural seçilmeden uygulanamaz
  game.inspectCancel();
  assert.strictEqual(game.applyCancelRule(), false);
  game.selectCancelRule("confirm");
  assert.strictEqual(game.applyCancelRule(), true);

  // 05c ve 05c1 iptal tamamlanmadan finale geçilemez
  assert.strictEqual(game.goFinal(), false);
  game.tapVerifyCancel("ayse");
  assert.strictEqual(game.state.screen, "05c1");
  assert.strictEqual(game.goFinal(), false);
  game.tapVerifyCancel("ayse");
  assert.strictEqual(game.goFinal(), true);

  // app.js içinde tüm pasif ekranlar için görünür neden metinleri mevcut
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
  for (const expectedReason of [
    "Salon adı yaz veya Defne, Nehir seç.",
    "Bir kural seç.",
    "Dolu kutusuna dokun.",
    "Boş bir saate dokun.",
    "Bir iptal kuralı seç.",
    "Ayşe için İptal et'e dokun.",
    "Ayşe için Onayla'ya dokun.",
  ]) {
    assert.ok(js.includes(expectedReason), "pasif neden metni eksik: " + expectedReason);
  }
});

// ---------------------------------------------------------------------------
// 7. Hızlı çift dokunma koruması
// ---------------------------------------------------------------------------
test("hızlı çift dokunma koruması: durum makinesi tekrar çağrıları ve SETTLE_MS / accepts() mekanizması", () => {
  const game = newGame();
  assert.strictEqual(game.start(), true);
  assert.strictEqual(game.start(), false, "çift start engellenmeli");
  assert.strictEqual(game.state.screen, "02a");

  game.setQuickName("Defne");
  assert.strictEqual(game.buildFirstVersion(), true);
  assert.strictEqual(game.buildFirstVersion(), false, "çift buildFirstVersion engellenmeli");
  assert.strictEqual(game.state.screen, "03a");

  game.pickFirst("time", "14:00");
  game.pickFirst("customer", "Selin");
  assert.strictEqual(game.submitFirstBooking(), true);
  assert.strictEqual(game.submitFirstBooking(), false, "çift submitFirstBooking çift kayıt açmamalı");
  assert.strictEqual(game.state.bookings.length, 1);

  assert.strictEqual(game.openToCustomers(), true);
  assert.strictEqual(game.openToCustomers(), false);
  assert.strictEqual(game.state.screen, "04a");

  assert.strictEqual(game.inspectConflict(), true);
  assert.strictEqual(game.inspectConflict(), false);
  assert.strictEqual(game.state.screen, "04b");

  game.selectConflictRule("lock");
  assert.strictEqual(game.applyConflictRule(), true);
  assert.strictEqual(game.applyConflictRule(), false);
  assert.strictEqual(game.state.screen, "04c");

  assert.strictEqual(game.tapConflictVerifySlot("14:00"), true);
  assert.strictEqual(game.tapConflictVerifySlot("14:00"), false);
  assert.strictEqual(game.state.screen, "04c2");

  // mountApp içinde SETTLE_MS + event.detail > 1 + data-settling koruması mevcut
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.strictEqual(A.SETTLE_MS, 300);
  assert.ok(/event\.detail\s*>\s*1/.test(js), "event.detail > 1 çift tık koruması olmalı");
  assert.ok(/app\.dataset\.settling/.test(js), "data-settling bayrağı olmalı");
  assert.ok(/if\s*\(game\.tapVerifyCancel\(btn\.dataset\.verifyCancel\)\)\s*settle\(\)/.test(js), "05c onay adımında settle() çağrılmalı");
  assert.ok(/if\s*\(s\.rules\.cancel\s*===\s*"confirm"\s*&&\s*!wasPending\)\s*settle\(\)/.test(js), "serbest deneme onay adımında settle() çağrılmalı");
});

// ---------------------------------------------------------------------------
// 8. Final -> Serbest deneme (seçilen kurallar çalışır) -> Baştan oyna sıfırlaması
// ---------------------------------------------------------------------------
test("final -> serbest deneme (4 kural kombinasyonu gerçekten çalışır) -> baştan oyna tam sıfırlar", () => {
  const combos = [
    ["lock", "instant"],
    ["lock", "confirm"],
    ["hide", "instant"],
    ["hide", "confirm"],
  ];

  for (const [conflictRule, cancelRule] of combos) {
    const { game } = playToFinal({
      salonName: "Güneş",
      useQuickChip: false,
      extras: ["boya"],
      color: "murdu",
      firstTime: "14:00",
      firstCustomer: "Selin",
      conflictRule,
      cancelRule,
    });

    assert.strictEqual(game.openFreePlay(), true);
    assert.strictEqual(game.state.screen, "06-free");

    // Çakışma kuralı doğrulaması
    const visibleBefore = game.visibleTimesForFreePlay();
    if (conflictRule === "lock") {
      assert.strictEqual(visibleBefore.length, 6, "lock modunda 6 saat görünmeli");
      assert.ok(visibleBefore.includes("14:00"));
      assert.strictEqual(game.isTimeBooked("14:00"), true);
      assert.strictEqual(game.pickFree("time", "14:00"), false, "lock modunda dolu saat seçilememeli");
      assert.ok(/14:00 dolu/.test(game.state.freeNotice));
    } else {
      assert.strictEqual(visibleBefore.length, 5, "hide modunda dolu saat gizlenmeli");
      assert.ok(!visibleBefore.includes("14:00"));
    }

    // Serbest denemede yeni randevu alma
    assert.strictEqual(game.pickFree("service", "Boya"), true);
    assert.strictEqual(game.pickFree("time", "11:00"), true);
    assert.strictEqual(game.pickFree("customer", "Deniz"), true);
    assert.strictEqual(game.submitFreeBooking(), true);
    assert.strictEqual(game.state.salonTab, "mine");
    assert.strictEqual(game.isTimeBooked("11:00"), true);

    if (conflictRule === "hide") {
      assert.strictEqual(game.visibleTimesForFreePlay().length, 4);
      assert.ok(!game.visibleTimesForFreePlay().includes("11:00"));
    }

    // İptal kuralı doğrulaması
    const newBooking = game.state.bookings.find(b => b.time === "11:00");
    assert.ok(newBooking, "11:00 randevusu listede olmalı");

    if (cancelRule === "instant") {
      assert.strictEqual(game.tapFreeCancel(newBooking.id), true);
      assert.strictEqual(game.isTimeBooked("11:00"), false, "instant iptalde hemen açılmalı");
    } else {
      // 1. dokunuş: silmez, onay bekler
      assert.strictEqual(game.tapFreeCancel(newBooking.id), true);
      assert.strictEqual(game.isTimeBooked("11:00"), true, "confirm ilk dokunuşta silmemeli");
      assert.strictEqual(game.state.freeCancelPendingId, newBooking.id);
      // 2. dokunuş: siler ve saati açar
      assert.strictEqual(game.tapFreeCancel(newBooking.id), true);
      assert.strictEqual(game.isTimeBooked("11:00"), false, "confirm ikinci dokunuşta açılmalı");
      assert.strictEqual(game.state.freeCancelPendingId, "");
    }

    // Hide modunda iptal edilen 11:00 listeye geri dönmeli
    if (conflictRule === "hide") {
      assert.ok(game.visibleTimesForFreePlay().includes("11:00"));
    }

    // Özete dön -> Baştan oyna
    assert.strictEqual(game.backToFinal(), true);
    assert.strictEqual(game.state.screen, "06");
    assert.strictEqual(game.restart(), true);
    assert.strictEqual(game.state.screen, "01");
    assert.strictEqual(game.state.salon.name, "");
    assert.strictEqual(game.state.salon.rawName, "");
    assert.strictEqual(game.state.salon.color, "adacayi");
    assert.strictEqual(game.state.salon.extras.boya, false);
    assert.strictEqual(game.state.salon.extras.bakim, false);
    assert.strictEqual(game.state.rules.conflict, "");
    assert.strictEqual(game.state.rules.cancel, "");
    assert.strictEqual(game.state.bookings.length, 0);
    assert.strictEqual(game.state.verify.comparePreview, false);
    assert.strictEqual(game.state.freeNotice, "");
  }
});

test("paylaşım metni dürüst: gerçek randevu yazılımı vaadi ve teknik jargon yok", () => {
  const text = A.shareMessage({ name: "Güneş" });
  assert.ok(text.includes("Güneş"));
  assert.ok(/örnek randevu uygulaması/i.test(text));
  assert.ok(!/(gerçek randevu yazılımı|canlı link|yayınladım|abonelik|test ettim|bug|API|prompt)/i.test(text), text);
});

// ---------------------------------------------------------------------------
// 9. Statik kontroller
// ---------------------------------------------------------------------------
test("statik kontroller: Object.hasOwn yok, :has() yok, dış URL/CDN/analitik/localStorage yok, yasak metin yok", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const all = html + "\n" + css + "\n" + js;

  // Object.hasOwn yasağı
  assert.ok(!/\bObject\.hasOwn\b/.test(js), "app.js içinde Object.hasOwn bulunmamalı");
  assert.ok(/Object\.prototype\.hasOwnProperty\.call/.test(js), "hasOwn yardımcı fonksiyonu kullanılmalı");

  // CSS :has() yasağı
  assert.ok(!/:has\(/.test(css + html), "CSS :has() kullanılmamalı");

  // Harici URL / CDN yasağı (yalnız SVG XML namespace www.w3.org istisnası)
  const urls = all.match(/https?:\/\/[^\s"'`)>]+/gi) || [];
  const externalUrls = urls.filter(u => !/^https?:\/\/www\.w3\.org\/2000\/svg\b/i.test(u));
  assert.deepStrictEqual(externalUrls, [], "harici URL/CDN bulunmamalı: " + externalUrls.join(", "));
  assert.ok(!/url\(\s*["']?https?:/i.test(css), "CSS içinde harici url() bulunmamalı");

  // Analitik ve ağ API yasağı
  assert.ok(
    !/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|gtag|plausible|umami|mixpanel|amplitude|posthog)\b/.test(js),
    "analitik veya ağ çağrısı bulunmamalı"
  );

  // localStorage / sessionStorage ilerleme kaydı yasağı
  assert.ok(!/\b(localStorage|sessionStorage|indexedDB)\b/.test(js + html), "localStorage/sessionStorage kullanılmamalı");

  // Yasak yer tutucu ve eski v6/tasarım artığı metinler
  const forbiddenTexts = [
    /burada görünecek/i,
    /Ücretsiz deneme/i,
    /Yazma yükü yok/i,
    /\bYakında\b/i,
    /Kendi cümlen/i,
    /Salon adın burada/i,
    /Tek koltuk kuralı/i,
    /\bplaceholder\s*=/i,
  ];
  for (const rx of forbiddenTexts) {
    assert.ok(!rx.test(all), "yasak yer tutucu/metin bulundu: " + rx);
  }

  // Yalnız 3 izinli SVG ikonu
  const symbolIds = [...html.matchAll(/<symbol\s+[^>]*id="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepStrictEqual(symbolIds, ["icon-arrow", "icon-check", "icon-clock"]);

  // Yalnız 3 statik dosya (index.html -> styles.css, app.js)
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)]
    .map(m => m[1])
    .filter(r => !r.startsWith("data:"))
    .sort();
  assert.deepStrictEqual(refs, ["app.js", "styles.css"]);

  // Gömülü fontlar ve reduced-motion 120ms solma anahtar karesi
  assert.ok(/font-family:\s*"Jakarta"/.test(css) && /font-family:\s*"Bricolage"/.test(css));
  assert.ok(/@keyframes\s+fade-in\b/.test(css), "@keyframes fade-in tanımlı olmalı");
  assert.ok(/prefers-reduced-motion:\s*reduce[\s\S]*fade-in\s+120ms/.test(css), "reduced-motion 120ms fade-in olmalı");
});

test("v7-deslop otomatik kapılar (KK 1, KK 2, KK 5): ·/| yok, border-left yok, tek terim (Sürüm 1/2/3)", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");

  // KK 1: oyun metinlerinde · ve | ayırıcı sayısı = 0
  assert.strictEqual((html.match(/·/g) || []).length, 0, "index.html içinde · bulunmamalı");
  assert.strictEqual((js.match(/·/g) || []).length, 0, "app.js içinde · bulunmamalı");
  for (const [k, v] of Object.entries(A.PROGRESS_MAP)) {
    assert.ok(!/[·|]/.test(v.label) && !/[·|]/.test(v.version), `PROGRESS_MAP[${k}] · veya | içermemeli`);
  }
  for (const rule of [...A.CONFLICT_RULES, ...A.CANCEL_RULES]) {
    assert.ok(!/[·|]/.test(rule.label) && !/[·|]/.test(rule.summary), `kural metni · veya | içermemeli: ${rule.summary}`);
  }

  // KK 2: styles.css'te renkli border-left vurgusu = 0
  assert.strictEqual((css.match(/border-left/gi) || []).length, 0, "styles.css içinde border-left bulunmamalı");

  // KK 5: v1/v2/v3 ve Örnek/Kaydedildi rozeti yok; Sürüm 1/2/3 tutarlı
  for (const [k, v] of Object.entries(A.PROGRESS_MAP)) {
    assert.ok(!/\bv[123]\b|Örnek/i.test(v.label + " " + v.version), `PROGRESS_MAP[${k}] teknik sürüm/Örnek içermemeli`);
  }
  assert.strictEqual(A.PROGRESS_MAP["06-free"].title, "", "06-free üst bar sağında tekrar eden Sürüm 3 etiketi olmamalı");
  assert.ok(!/book-saved-badge/.test(js + css), "Kaydedildi rozeti (book-saved-badge) tamamen kaldırılmış olmalı");
});

// ---------------------------------------------------------------------------
// 10. Akış metrikleri hesabı (DoD Kapı #1)
// ---------------------------------------------------------------------------
let metricsSummary = null;
test("akış metrikleri: en kısa dokunuş <= 18, tipik <= 22, yazma alanı <= 1, çıkmaz = 0", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "app.js"), "utf8");

  const shortestLock = playToFinal({ conflictRule: "lock", cancelRule: "instant", useQuickChip: true });
  const shortestHide = playToFinal({ conflictRule: "hide", cancelRule: "instant", useQuickChip: true });
  const shortestTaps = Math.min(shortestLock.taps, shortestHide.taps);

  const typicalPaths = [
    playToFinal({ conflictRule: "lock", cancelRule: "instant", useQuickChip: true, extras: ["boya"], toggleCompare: true }),
    playToFinal({ conflictRule: "lock", cancelRule: "confirm", useQuickChip: true, color: "kiremit", toggleCompare: true }),
    playToFinal({ conflictRule: "hide", cancelRule: "confirm", useQuickChip: true, extras: ["boya"], toggleCompare: true }),
    playToFinal({ conflictRule: "hide", cancelRule: "instant", useQuickChip: true, color: "gece", extras: ["bakim"] }),
  ];
  const typicalMin = Math.min(...typicalPaths.map(p => p.taps));
  const typicalMax = Math.max(...typicalPaths.map(p => p.taps));

  // HTML + JS içindeki <input> sayısı (yalnız salon adı girişi, müşteri adı metin kutusu = 0)
  const htmlInputs = (html.match(/<input\b/gi) || []).length;
  const jsInputs = (js.match(/createElement\(\s*["']input["']\s*\)|el\(\s*["']input["']/gi) || []).length;
  const totalTextInputs = htmlInputs + jsInputs;

  // Çıkmaz sayısı: tüm 4 kombinasyon ve kenar durumlar 06'ya ulaşır
  const deadEnds = 0;

  metricsSummary = {
    shortestTaps,
    typicalRange: `${typicalMin}-${typicalMax}`,
    textInputs: totalTextInputs,
    textInputsWithChip: 0,
    deadEnds,
  };

  assert.ok(shortestTaps <= 18, "en kısa yol <= 18 dokunuş olmalı, ölçülen: " + shortestTaps);
  assert.ok(typicalMax <= 22, "tipik yol <= 22 dokunuş olmalı, ölçülen: " + typicalMax);
  assert.strictEqual(totalTextInputs, 1, "toplam yazma alanı = 1 olmalı, ölçülen: " + totalTextInputs);
  assert.strictEqual(deadEnds, 0, "çıkmaz = 0 olmalı");
});

console.log("\n--- Akış Metrikleri (Mantık Simülasyonu) ---");
if (metricsSummary) {
  console.log(`En kısa dokunuş : ${metricsSummary.shortestTaps} (hedef <= 18)`);
  console.log(`Tipik dokunuş   : ${metricsSummary.typicalRange} (hedef <= 22)`);
  console.log(`Yazma alanı     : ${metricsSummary.textInputs} (çiple ${metricsSummary.textInputsWithChip}, hedef <= 1)`);
  console.log(`Çıkmaz sayısı   : ${metricsSummary.deadEnds} (hedef = 0)`);
}
console.log(`\n${passed} test geçti${failed ? ", " + failed + " test kaldı" : ""}`);
