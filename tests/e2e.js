"use strict";
// Uçtan uca kalite kapısı (v4.1): üç ekran boyutunda üç oyuncu yolu, normal hareket, engelli depolama,
// paylaşım sahteleri, ölçüm kuralları ve teknik sınırlar.
// Çalıştırma: node tests/e2e.js [çıktı-klasörü]
// Gerekenler: Playwright ve bir Chromium (CHROMIUM_PATH ile yolu verilebilir). Oyunun kendisi bağımlılık kullanmaz.
const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require("playwright");

const root = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "docs", "v4-ekranlar"));
const sizes = [[360, 640], [375, 700], [390, 844]];
const fullShots = "390x844"; // Bu boyutta her durum kaydedilir; diğer boyutlarda yalnız kritik ekranlar.
const turkish = "ğüşiöçĞÜŞİÖÇı";
const appFiles = ["/", "/index.html", "/app.js", "/styles.css"];

function serve() {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(root, url === "/" ? "index.html" : url);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function launchBrowser() {
  const executablePath = process.env.CHROMIUM_PATH;
  if (!executablePath) return pw.chromium.launch();
  let args = [];
  try { args = require("@sparticuz/chromium").default.args; } catch { /* yerel Chromium için ek bayrak gerekmez */ }
  return pw.chromium.launch({ executablePath, args });
}

const failures = [];
const measures = [];
const fail = (where, message) => failures.push(`${where}: ${message}`);

// Share and clipboard fakes. Nothing is ever sent; every call is recorded on window.__shareLog.
function shareFakes(mode) {
  window.__shareLog = [];
  window.__shareNext = "success";
  window.__clipNext = "success";
  const share = data => {
    window.__shareLog.push({ kind: "share", text: data && data.text, keys: Object.keys(data || {}).sort().join(",") });
    const next = window.__shareNext;
    if (next === "abort") return Promise.reject(new DOMException("İptal", "AbortError"));
    if (next === "error") return Promise.reject(new Error("Paylaşım hedefi yok"));
    return Promise.resolve();
  };
  const clipboard = {
    writeText(text) {
      window.__shareLog.push({ kind: "clipboard", text });
      return window.__clipNext === "reject" ? Promise.reject(new Error("izin yok")) : Promise.resolve();
    },
  };
  Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: mode.share ? share : undefined });
  Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => (mode.clipboard ? clipboard : undefined) });
}

function blockStorage() {
  Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new Error("depolama engelli"); } });
}

const shareModes = {
  dikkatli: { share: true, clipboard: true },
  aceleci: { share: false, clipboard: false },
  yayinci: { share: false, clipboard: true },
};

// Dokunuş bütçesi (hazır ad, ipucu yok, tekrar yok, hata yok, Başla dahil).
const BUDGET = { live1: 17, live2: 22, result: 35, b3: 11 };

async function run(browser, base, [width, height], pathName, { motion = "reduce", storage = true } = {}) {
  const size = `${width}x${height}`;
  const label = `${size} ${pathName}${motion === "reduce" ? "" : " (normal hareket)"}${storage ? "" : " (depolama engelli)"}`;
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: motion,
  });
  const shareMode = shareModes[pathName] || { share: false, clipboard: false };
  await context.addInitScript(shareFakes, shareMode);
  if (!storage) await context.addInitScript(blockStorage);
  const page = await context.newPage();
  const errors = [];
  const outside = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("request", request => {
    const url = request.url();
    if (url.startsWith("data:")) return;
    if (!url.startsWith(base)) return outside.push(url);
    const local = "/" + url.slice(base.length).split("?")[0];
    if (!appFiles.includes(local)) outside.push(url);
  });

  const shootAll = size === fullShots && motion === "reduce" && storage;
  const shootCritical = motion === "reduce" && storage;
  const shotDir = path.join(out, size);
  let shotIndex = 0;
  const progress = [];
  let freeName = "";
  const salonPick = { dikkatli: 2, aceleci: 0, yayinci: 1 }[pathName] || 0;
  let salonName = "";
  // In normal motion the careful path takes a ready-made name and counts every tap against the budget.
  const budgetRun = pathName === "dikkatli" && motion !== "reduce";
  let allTaps = 0;
  const tapsAt = {};

  const settled = () => page.waitForSelector("#app:not([data-settling])", { state: "attached" });
  const screenIs = (id, view) => page.waitForSelector(`section.screen.active#${id}${view ? `[data-view="${view}"]` : ""}`, { state: "attached" });

  // A control must be wholly inside the screen and inside its scrolling parent before any tap or auto-scroll.
  async function inView(selector, where) {
    const box = await page.evaluate(sel => {
      const node = document.querySelector(sel);
      if (!node) return null;
      const r = node.getBoundingClientRect();
      let parent = node.parentElement;
      while (parent && !/(auto|scroll)/.test(getComputedStyle(parent).overflowY)) parent = parent.parentElement;
      const p = parent ? parent.getBoundingClientRect() : { top: 0, bottom: innerHeight, left: 0, right: innerWidth };
      return {
        top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight,
        pTop: p.top, pBottom: p.bottom, pLeft: p.left, pRight: p.right, scroll: parent ? parent.scrollTop : 0,
      };
    }, selector);
    if (!box) return fail(label, `${where}: ${selector} bulunamadı`);
    const eps = 0.5;
    const inside = box.top >= -eps && box.left >= -eps && box.bottom <= box.vh + eps && box.right <= box.vw + eps
      && box.top >= box.pTop - eps && box.bottom <= box.pBottom + eps && box.left >= box.pLeft - eps && box.right <= box.pRight + eps;
    const limit = Math.min(box.vh, box.pBottom);
    measures.push({ size, path: pathName, where, selector, bottom: Math.round(box.bottom), limit: Math.round(limit), room: Math.round(limit - box.bottom), inside, scroll: box.scroll });
    if (!inside) fail(label, `${where}: ${selector} ilk görünümde kırpılıyor (alt ${box.bottom.toFixed(1)} / sınır ${limit.toFixed(1)}, kaydırma ${box.scroll})`);
  }

  // Every state we stop on is checked: overflow, targets, privacy, the two storage keys and the top row.
  async function check(name, { critical = [] } = {}) {
    await settled();
    if (motion !== "reduce") {
      // Finite animations end on their own; the page is measured once they have.
      await page.waitForFunction(() => document.getAnimations().every(a => {
        const t = a.effect && a.effect.getComputedTiming();
        return a.playState !== "running" || (t && t.iterations === Infinity);
      }));
    }
    for (const selector of critical) await inView(selector, name);
    const report = await page.evaluate(({ salon, free }) => {
      const doc = document.documentElement;
      const small = [];
      for (const node of document.querySelectorAll("button, input, textarea, summary, a[href], [role=button]")) {
        const box = node.getBoundingClientRect();
        if (!box.width || !box.height || node.closest("[hidden],[inert]")) continue;
        if (box.width < 44 || box.height < 44) small.push(`${(node.textContent || node.id || node.tagName).trim().slice(0, 30)} ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
      const bar = document.getElementById("progress");
      let stored = null;
      try {
        stored = { last: localStorage.getItem("applab-test-ozeti"), list: localStorage.getItem("applab-test-ozetleri") };
      } catch { stored = null; }
      const all = stored ? (stored.last || "") + (stored.list || "") : "";
      const visible = document.body.innerText;
      const heading = document.querySelector("section.screen.active h1");
      return {
        overflow: doc.scrollWidth - window.innerWidth,
        small,
        progress: bar && !bar.closest("[hidden]") ? Number(bar.getAttribute("aria-valuenow")) : null,
        stored,
        leak: [salon, free].filter(Boolean).some(text => all.includes(text) || all.includes(JSON.stringify(text).slice(1, -1))),
        colorLeak: /"(mor|lacivert|zumrut)"/.test(all),
        price: /(₺|\bTL\b|fiyat|ücret|ödeme|satın al|abonelik)/i.test(visible),
        banned: visible.match(/vaka|testçi|sürüm|regresyon|kanıt|SDLC|zekâ|Çakışma|DOĞRULANDI|Bölüm sonu|Sonraki bölüme geç|Bu doğru çıkmadı/gi) || [],
        running: document.getAnimations().filter(a => a.playState === "running").length,
        h1Opacity: heading ? Number(getComputedStyle(heading).opacity) : 1,
      };
    }, { salon: salonName, free: freeName });
    if (report.overflow > 0) fail(label, `${name}: ${report.overflow}px yatay taşma`);
    if (report.small.length) fail(label, `${name}: 44px altı dokunma alanı → ${report.small.join(", ")}`);
    if (report.leak) fail(label, `${name}: salon adı veya serbest müşteri adı kayda yazıldı`);
    if (report.colorLeak) fail(label, `${name}: renk kayda yazıldı`);
    if (report.price) fail(label, `${name}: fiyat/ödeme dili görünüyor`);
    if (report.banned.length) fail(label, `${name}: eski ifade görünüyor → ${report.banned.join(", ")}`);
    if (motion === "reduce" && report.running) fail(label, `${name}: azaltılmış harekette ${report.running} animasyon çalışıyor`);
    if (report.h1Opacity < 1) fail(label, `${name}: başlık soluk kaldı (opaklık ${report.h1Opacity})`);
    if (storage && report.stored && report.stored.last) {
      // The last record and its copy in the list are the same session, byte for byte.
      const last = JSON.parse(report.stored.last);
      const twin = JSON.parse(report.stored.list || "[]").find(item => item.oturum === last.oturum);
      if (!twin || JSON.stringify(twin) !== report.stored.last) fail(label, `${name}: iki kayıt anahtarı aynı oturumda ayrışıyor`);
    }
    if (report.progress !== null) progress.push({ name, value: report.progress });
    if (shootAll || (shootCritical && critical.length)) {
      fs.mkdirSync(shotDir, { recursive: true });
      await page.screenshot({ path: path.join(shotDir, `${pathName}-${String(++shotIndex).padStart(2, "0")}-${name}.png`) });
    }
    return report;
  }

  async function tap(selector, { critical = false, where = selector } = {}) {
    await settled();
    if (critical) await inView(selector, where);
    const target = page.locator(selector).first();
    if (!(await target.count())) throw new Error(`${where}: ${selector} bulunamadı`);
    await target.click();
    allTaps++;
  }
  const act = (action, value) => tap(value === undefined ? `[data-action=${action}]` : `[data-action=${action}][data-value='${value}']`);
  const text = sel => page.evaluate(s => {
    const node = document.querySelector(s);
    return node ? node.textContent.replace(/\s+/g, " ").trim() : "";
  }, sel);
  const same = async (actual, expected, what) => {
    const value = await (typeof actual === "function" ? actual() : actual);
    if (value !== expected) fail(label, `${what}: "${value}", beklenen "${expected}"`);
  };
  const top = () => page.evaluate(() => document.getElementById("chapter-label").innerText.replace(/\s+/g, " ").trim());
  const title = () => page.evaluate(() => document.querySelector("section.screen.active h1").textContent.replace(/ /g, " "));
  const primary = () => text("#action-slot [data-primary]");
  const feedback = () => page.evaluate(() => {
    const node = document.getElementById("hint-text");
    return node.hidden ? "" : node.textContent;
  });
  const expectFeedback = async (expected, where) => same(feedback, expected, `${where} geri bildirimi`);
  const latest = () => page.evaluate(() => (window.applabTestOzeti() || []).slice(-1)[0] || null);
  const records = () => page.evaluate(() => (window.applabTestOzeti() || []).length);

  // Equal surfaces: same size, type, edge, shadow and background for every option of a decision.
  async function equalChoices(selector, where) {
    const looks = await page.evaluate(sel => [...document.querySelectorAll(sel)].map(node => {
      const s = getComputedStyle(node);
      const r = node.getBoundingClientRect();
      return [Math.round(r.width), Math.round(r.height), s.fontSize, s.fontWeight, s.borderTopWidth, s.borderTopColor, s.boxShadow, s.backgroundColor, s.color].join("|");
    }), selector);
    if (looks.length < 2 || new Set(looks).size !== 1) fail(label, `${where}: seçenekler eşit değil → ${looks.join(" / ")}`);
  }

  const hypothetical = async where => {
    const message = await text("#customer-message");
    const cls = await page.evaluate(() => (document.getElementById("customer-message") || {}).className || "");
    if (!cls.includes("notice-hypothetical") || !message.startsWith("Yayında olsaydı")) fail(label, `${where}: mesaj varsayımsal gösterilmiyor`);
  };

  // Before the player shows the double booking, the calendar names both people and nothing more.
  async function noClashHint(where) {
    const look = await page.evaluate(() => ({
      flags: document.querySelectorAll(".chair-flag").length,
      clash: document.querySelectorAll(".chair-slot[data-state=clash]").length,
      words: /Çakışma|çakış/i.test(document.querySelector(".chair-day") ? document.querySelector(".chair-day").textContent : ""),
    }));
    if (look.flags || look.clash || look.words) fail(label, `${where}: karar öncesi çakışma ipucu görünüyor`);
  }
  async function clashShown(where) {
    if (!(await page.locator(".chair-slot[data-state=clash] .chair-flag").count())) fail(label, `${where}: çakışma gösterilmedi`);
  }

  // Normal motion: the message and the star animate once, for at most 240 ms.
  async function briefMotion(where) {
    if (motion === "reduce") return;
    const found = await page.evaluate(() => document.getAnimations().filter(a => {
      const target = a.effect && a.effect.target;
      return target && (target.id === "customer-message" || (target.classList && target.classList.contains("live-star")));
    }).map(a => {
      const t = a.effect.getComputedTiming();
      return { duration: t.duration, iterations: t.iterations, delay: t.delay };
    }));
    if (!found.length) fail(label, `${where}: mesaj veya yıldız canlandırması bulunamadı`);
    for (const timing of found) {
      if (timing.iterations !== 1 || timing.duration + timing.delay > 240) fail(label, `${where}: canlandırma sınırı aşıldı ${JSON.stringify(timing)}`);
    }
  }

  // ------------------------------------------------------------------ Kapak ve kurulum
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await check("kapak", { critical: ["#intro-title", "[data-intro-start]"] });
  await same(page.title(), "AppLab — Kendi salon uygulamanı kur", "sayfa başlığı");
  await same(() => text("#intro-title"), "Salonunun randevu uygulamasını kur", "kapak başlığı");
  await same(() => text("#intro-purpose"), "Yapay zeka hazırlasın, ne zaman yayına alacağına sen karar ver.", "kapak alt metni");
  await same(() => text(".wordmark-tag"), "Kısa oyun", "kapak etiketi");
  await page.reload();
  await page.waitForSelector("#intro:not([hidden])");
  if (storage && (await records()) !== 0) fail(label, "kapak yenilemesi oturum açtı");

  const fonts = await page.evaluate(sample => Promise.all(["Bricolage", "Jakarta"].map(async family => {
    const faces = await document.fonts.load(`16px "${family}"`, sample);
    return { family, ready: faces.length > 0 && faces.every(face => face.status === "loaded") };
  })), turkish);
  fonts.forEach(font => { if (!font.ready) fail(label, `${font.family} gömülü fontu Türkçe harflerle yüklenmedi`); });
  // Both faces draw the Turkish letters themselves: no fallback glyph for "Işıl" or "İrem".
  const glyphs = await page.evaluate(() => ["Bricolage", "Jakarta"].map(family => {
    const ctx = document.createElement("canvas").getContext("2d");
    const widths = word => {
      ctx.font = `800 40px "${family}", monospace`;
      const own = ctx.measureText(word).width;
      ctx.font = "800 40px monospace";
      return [own, ctx.measureText(word).width];
    };
    return { family, ok: ["Işıl", "İrem", "ğüşiöçĞÜŞİÖÇı"].every(word => { const [a, b] = widths(word); return Math.abs(a - b) > 0.5; }) };
  }));
  glyphs.forEach(g => { if (!g.ok) fail(label, `${g.family} Türkçe harfleri kendi çizmiyor`); });

  let taps = 0;
  await tap("[data-intro-start]", { critical: true, where: "kapak" });
  allTaps = 1;
  await screenIs("start", "order");
  if (storage && (await records()) !== 1) fail(label, "Başla tek oturum açmadı");
  await check("salon-adi", { critical: ["#salon-names .choice:last-child"] });
  await same(top, "Kurulum 1/2", "ad ekranı üst sırası");
  await same(title, "Salonunun adı ne olsun?", "ad ekranı başlığı");
  salonName = (await page.locator("#salon-names .choice").nth(salonPick).textContent()).trim();
  await tap(`#salon-names .choice:nth-child(${salonPick + 1})`);
  taps++;
  await screenIs("start", "color");
  await check("renk", { critical: ["#salon-colors .choice:last-child"] });
  await same(top, "Kurulum 2/2", "renk ekranı üst sırası");
  if (!(await text("#start .ai-quote")).startsWith(salonName)) fail(label, "renk ekranı seçilen adı anmıyor");
  const picked = { dikkatli: "zumrut", aceleci: "lacivert", yayinci: "mor" }[pathName] || "zumrut";
  await act("color", picked);
  taps++;
  await screenIs("start", "making");
  await check("hazirlaniyor");
  await same(top, "TASLAK 1/3 Henüz yayında değil", "hazırlık üst sırası");
  await same(title, salonName + " hazırlanıyor", "hazırlık başlığı");
  await screenIs("start", "ready");
  await check("yayin-karari", { critical: ["#launch-decision [data-decision=launch]", "#launch-decision [data-decision=try]"] });
  await same(title, "Yayına hazır mı?", "karar başlığı");
  await equalChoices("#launch-decision .choice", "yayın kararı");
  const colours = await page.evaluate(() => ({
    bar: getComputedStyle(document.querySelector(".phone .phone-body")).backgroundColor,
    page: getComputedStyle(document.body).backgroundColor,
    fill: getComputedStyle(document.getElementById("progress-fill")).backgroundColor,
    focus: document.activeElement && document.activeElement.tagName,
  }));
  const expectedBar = { zumrut: "rgb(21, 107, 84)", lacivert: "rgb(30, 75, 143)", mor: "rgb(89, 51, 155)" }[picked];
  if (colours.bar !== expectedBar) fail(label, `iç uygulama rengi ${colours.bar}, beklenen ${expectedBar}`);
  if (colours.fill !== "rgb(119, 81, 205)") fail(label, "dış ilerleme rengi değişti: " + colours.fill);
  if (colours.focus !== "H1") fail(label, `karar ekranında odak ${colours.focus}, beklenen başlık`);
  await same(() => text(".phone .app-name"), salonName, "telefon başlığı");
  await same(() => text("#start .app-empty"), "Henüz randevu yok.", "hazır ekranı boş liste");
  const heavy = await page.evaluate(() => getComputedStyle(document.querySelector("section.screen.active h1")).fontFamily);
  if (/Bricolage/.test(heavy.split(",")[0])) fail(label, "olağan başlık kalın görüntü yazısıyla çiziliyor");
  if (storage) {
    const s = await latest();
    if (s.ilkYayinKarari !== null || s.ilkKontrolSaniye !== null) fail(label, "kurulum ilk kararı veya süresini doldurdu");
  }

  // ------------------------------------------------------------------ B1
  async function launchedAndRewind(where) {
    await screenIs("start", "launched");
    await check(where, { critical: ["#action-slot [data-primary]"] });
    await same(top, "CANLI 1/3 Müşterilere açık", "kör yayın üst sırası");
    await same(title, "Ertesi sabah", "kör yayın başlığı");
    await same(primary, "Geri sar, önce dene", "kör yayın eylemi");
    await act("rewind");
    progress.push({ name: "geri-sarma", allowDrop: true });
  }

  async function verifyB1({ mistakes }) {
    await screenIs("discovery", "find");
    await check("b1-perde-arkasi", { critical: ["[data-log-row='3']"] });
    await same(title, "Kayıt nereye gitti?", "perde arkası başlığı");
    if (mistakes) {
      await tap("#hint");
      await expectFeedback("Onaydan sonra kaç kayıt kaldı?", "ilk ipucu");
      await check("b1-ipucu");
      await act("log", 1);
      await expectFeedback("İlk anda görünmesi yeterli mi?", "yanlış satır");
      await check("b1-yanlis-satir");
    }
    await act("log", mistakes ? 3 : 2);
    await screenIs("discovery", "found");
    await check("b1-kanit");
    await same(title, "Sorunu buldun", "kanıt başlığı");
    await act("compose");
    await screenIs("request", "request");
    await check("b1-istek", { critical: ["#request-message"] });
    if ((await page.locator("#request-options [aria-pressed=false]").count()) !== 3) fail(label, "istek ekranı üç boş seçenekle açılmadı");
    const seen = check0 => check0 === "device" ? "10:30’a randevu ekledim. Salonun telefonunda görünmedi." : "10:30’a randevu ekledim. Sayfayı yenileyince kayboldu.";
    const method = await page.evaluate(() => document.querySelector("#request-message").textContent.includes("telefonunda") ? "device" : "refresh");
    await same(() => text("#request-message"), seen(method), "istek mesajının başı");
    const boxAt = () => page.evaluate(() => {
      const r = document.getElementById("request-options").getBoundingClientRect();
      return Math.round(r.top);
    });
    const optionsTop = await boxAt();
    if (mistakes) {
      await act("toggle", "screen");
      await act("toggle", "refresh");
      await act("fix");
      await expectFeedback("Onay mesajı zaten çıktı ama kayıt kayboldu.", "çeldirici");
      await check("b1-celdirici");
      await act("toggle", "screen");
      await act("fix");
      await expectFeedback("Salonun telefonunda ne görünmeli?", "eksik istek");
    } else await act("toggle", "refresh");
    await act("toggle", "device");
    await same(() => text("#request-message"), seen(method) + " Yenileyince kayıt kalsın ve salonun telefonunda da görünsün.", "birleşik istek mesajı");
    if ((await boxAt()) !== optionsTop) fail(label, "seçim yapınca seçenekler kaydı");
    await check("b1-istek-hazir", { critical: ["#request-message", "#action-slot [data-primary]"] });
    await act("fix");
    await screenIs("verify", "repeat");
    await check("b1-yeniden-al");
    await same(title, "Aynı randevuyu yeniden al", "yeniden alma başlığı");
    await act("repeat");
    await screenIs("verify", "checking");
    await check("b1-kontrol", { critical: ["[data-action=test][data-value=device]", "#action-slot [data-primary]"] });
    if (mistakes) {
      await act("approve");
      await expectFeedback("Sayfayı yenileyince kayıt duruyor mu?", "erken onay");
      await check("b1-erken-onay");
      await act("test", "device");
      await act("test", "refresh");
    } else {
      await act("test", "refresh");
      await check("b1-yenilendi");
      await act("test", "device");
    }
    await check("b1-iki-kanit");
    await act("approve");
    await screenIs("complete", "complete");
    await check("b1-tamam", { critical: ["#action-slot [data-primary]", "#action-slot [data-action=replay]"] });
    await same(title, "İki telefonda da görünüyor", "B1 sonu başlığı");
    await same(top, "TASLAK 1/3 Henüz yayında değil", "B1 sonu üst sırası");
    const proofs = await page.evaluate(() => [...document.querySelectorAll(".proof-where")].map(n => n.textContent).join(" | "));
    await same(proofs, "Yeniledikten sonra | Salonun telefonu", "B1 sonu satırları");
    await same(primary, "Uygulamayı yayına al", "B1 yayın eylemi");
    if ((await page.locator(".proof-list li").count()) !== 2) fail(label, "B1 sonu iki kanıt göstermiyor");
  }

  if (pathName === "aceleci") {
    await tap("[data-decision=launch]", { critical: true, where: "karar" });
    taps++;
    await launchedAndRewind("b1-kor-yayin");
    await screenIs("start", "trying");
    await check("b1-geri-sarildi");
    await same(top, "TASLAK 1/3 Henüz yayında değil", "geri sarma sonrası üst sıra");
    await act("chip", "Ayşe");
    await screenIs("start", "added");
    await check("b1-eklendi-geri-sarma");
    if (await page.locator("[data-decision=launch]").count()) fail(label, "geri sarmadan sonra kör yayın yeniden açıldı");
    await tap("[data-check=device]");
    await screenIs("start", "caught");
    await check("b1-kayip-telefon");
    await same(title, "Randevu hâlâ listede mi?", "yakalama başlığı");
    await same(primary, "Ne olduğunu incele", "yakalama eylemi");
    await hypothetical("telefonda yakalama");
    if ((await latest()).ilkYayinKarari !== "hiç denemedi") fail(label, "kör yayın kararı korunmadı");
    await act("inspect");
    await verifyB1({ mistakes: true });
  } else if (pathName === "yayinci") {
    await tap("[data-decision=try]", { critical: true, where: "karar" });
    taps++;
    await screenIs("start", "trying");
    await check("b1-dene", { critical: ["#customer-name", "[data-action=chip][data-value=Selin]", "#action-slot [data-primary]"] });
    await act("chip", "Kerem");
    await screenIs("start", "added");
    await check("b1-eklendi", { critical: ["#test-actions [data-decision=launch]"] });
    await tap("#test-actions [data-decision=launch]");
    await launchedAndRewind("b1-kayitli-yayin");
    await screenIs("start", "added");
    await check("b1-geri-sarma-kayitli");
    if ((await latest()).ilkYayinKarari !== "denedi ama doğrulamadı") fail(label, "kayıtlı yayın kararı yanlış");
    await tap("[data-check=refresh]");
    await act("inspect");
    await verifyB1({ mistakes: false });
    // Replaying B1 keeps the name and the colour and opens the release decision again.
    await act("replay");
    progress.push({ name: "b1-tekrar", allowDrop: true });
    await screenIs("start", "ready");
    await check("b1-tekrar-karar");
    await same(() => text(".phone .app-name"), salonName, "B1 tekrarında salon adı");
    await act("try-first");
    await act("chip", "Selin");
    await tap("[data-check=device]");
    await act("inspect");
    await verifyB1({ mistakes: false });
    if ((await latest()).ilkYayinKarari !== "denedi ama doğrulamadı") fail(label, "B1 tekrarı ilk kararı değiştirdi");
  } else {
    await tap("[data-decision=try]", { critical: true, where: "karar" });
    taps++;
    if (taps !== 3) fail(label, `Başla → ilk karar ${taps} dokunuş`);
    await screenIs("start", "trying");
    await check("b1-dene", { critical: ["#customer-name", "[data-action=chip][data-value=Selin]", "#action-slot [data-primary]"] });
    if (storage) {
      const s = await latest();
      if (s.ilkKontrolSaniye === null || s.ilkYayinKarari !== null) fail(label, "dene: süre yazılmadı ya da karar erken doldu");
    }
    await same(page.evaluate(() => document.activeElement.tagName), "H1", "deneme ekranında odak (klavye açılmamalı)");
    if (budgetRun) {
      await act("chip", "Selin");
    } else {
    // An empty name shows the inline message, never the browser's bubble.
    await tap("#action-slot [data-primary]");
    if (await page.locator("#customer-name-error").isHidden()) fail(label, "boş ad satır içi uyarı göstermedi");
    await check("b1-bos-ad");
    freeName = `Işıl Ğüşöç ${width}`;
    await page.fill("#customer-name", freeName);
    await tap("#action-slot [data-primary]");
    }
    await screenIs("start", "added");
    await check("b1-eklendi", { critical: ["#test-actions [data-check=refresh]", "#test-actions [data-check=device]", "#test-actions [data-decision=launch]"] });
    await equalChoices("#test-actions .choice", "eklendi seçenekleri");
    if (freeName && !(await text("#appointment-list")).includes(freeName)) fail(label, "serbest ad listede yok");
    await tap("[data-check=refresh]");
    await screenIs("start", "caught");
    await check("b1-kayip");
    await hypothetical("yenilemede yakalama");
    if (storage && (await latest()).ilkYayinKarari !== "doğruladı") fail(label, "ilk kontrol 'doğruladı' yazmadı");
    await act("inspect");
    await verifyB1({ mistakes: false });
  }

  // ------------------------------------------------------------------ Köprü 1
  const beforeBridge = storage ? await latest() : null;
  if (pathName === "aceleci") {
    // A double tap releases once; its second tap must not skip the bridge.
    await settled();
    await page.locator("#action-slot [data-primary]").dblclick();
  } else await tap("#action-slot [data-primary]", { critical: true, where: "B1 yayını" });
  await screenIs("b1-live", "live");
  tapsAt.live1 = allTaps;
  await briefMotion("köprü 1");
  await check("kopru-1", { critical: ["#live-list", "#customer-message", "#action-slot [data-primary]"] });
  await same(top, "CANLI 1/3 Müşterilere açık", "köprü 1 üst sırası");
  await same(title, "İlk müşterin Duru!", "köprü 1 başlığı");
  await same(primary, "İptal özelliğini ekle", "köprü 1 eylemi");
  const rows1 = await page.evaluate(() => [...document.querySelectorAll("#live-list .live-row")].map(r => r.textContent.replace(/\s+/g, " ").trim()));
  await same(rows1.join(" | "), "Bugün 10:30Duru · Saç kesimi | Yarın 14:00Duru · Fön", "köprü 1 kayıtları");
  await same(() => text("#customer-message"), "DDuruBir süre sonraBugün gelemiyorum. Yarınki randevum kalsın, bugünkünü iptal edebilir miyim?", "köprü 1 mesajı");
  const festive = await page.evaluate(() => getComputedStyle(document.querySelector("section.screen.active h1")).fontFamily.split(",")[0]);
  if (!/Bricolage/.test(festive)) fail(label, "ilk yayın başlığı görüntü yazısıyla çizilmiyor");
  if ((await page.locator("#customer-message").count()) !== 1) fail(label, "köprü 1'de müşteri mesajı bir kez değil");
  if (!(await page.locator(".phone #customer-message").count())) fail(label, "köprü 1 mesajı telefonun içinde değil");
  if (storage) {
    const s = await latest();
    await same(s.sonAdim, "b1-live.live", "köprü 1 son adım");
    if (s.toplamYanlis !== beforeBridge.toplamYanlis || s.ipucuSayisi !== beforeBridge.ipucuSayisi) fail(label, "köprü 1 hata veya ipucu sayısını değiştirdi");
  }
  await tap("#action-slot [data-primary]", { critical: true, where: "köprü 1" });

  // ------------------------------------------------------------------ B2
  await screenIs("b2-start", "before-today");
  await check("b2-baslangic", { critical: ["[data-action=cancel]"] });
  await same(top, "GÜNCELLEME 2/3 Deneme kopyası", "B2 üst sırası");
  await same(title, "Duru’nun iki randevusu", "B2 başlığı");
  await same(() => text("#b2-start .lead"), "Duru yalnızca bugünkü randevusunu iptal etmek istiyor.", "B2 cümlesi");
  if (pathName === "aceleci") {
    await act("approve");
    await expectFeedback("Bugünkü randevu hâlâ takvimde.", "B2 erken onay");
    await check("b2-erken-onay");
    await act("day", "tomorrow");
    await act("day", "today");
  }
  await tap("[data-action=cancel]", { critical: true, where: "B2 iptal" });
  await check("b2-iptal", { critical: ["[data-action=day][data-value=tomorrow]", "#action-slot [data-action=approve]"] });
  await same(() => text("#b2-start .lead"), "Takvim Duru’nun istediği gibi mi?", "B2 iptal sonrası cümle");
  if (pathName === "aceleci") {
    await act("report");
    await expectFeedback("İptalden sonra iki güne de bak.", "B2 gereksiz bildirim");
    await check("b2-gereksiz-bildirim");
  }
  await act("day", "tomorrow");
  await check("b2-yarin");
  if (pathName === "yayinci") await act("day", "today");
  await act("approve");
  await screenIs("b2-complete", "complete");
  await check("b2-tamam", { critical: ["#action-slot [data-primary]"] });
  await same(title, "Yarınki randevu yerinde", "B2 sonu başlığı");
  await same(primary, "Güncellemeyi yayına al", "B2 yayın eylemi");
  const proofs2 = await page.evaluate(() => [...document.querySelectorAll(".proof-list li")].map(n => n.textContent).join(" | "));
  await same(proofs2, "Bugünİptal edildi | YarınDuru, 14:00", "B2 sonu satırları");

  // ------------------------------------------------------------------ Köprü 2
  await tap("#action-slot [data-primary]");
  await screenIs("b2-live", "live");
  tapsAt.live2 = allTaps;
  await briefMotion("köprü 2");
  await check("kopru-2", { critical: ["#live-list", "#customer-message", "#action-slot [data-primary]"] });
  await same(top, "CANLI 2/3 Müşterilere açık", "köprü 2 üst sırası");
  await same(title, "İptal özelliği yayında!", "köprü 2 başlığı");
  await same(primary, "Çift randevuyu önle", "köprü 2 eylemi");
  const rows2 = await page.evaluate(() => [...document.querySelectorAll("#live-list .live-row")].map(row => {
    const what = row.querySelector(".live-what");
    const lineHeight = parseFloat(getComputedStyle(what).lineHeight) || 22;
    return { text: row.textContent.replace(/\s+/g, " ").trim(), state: row.dataset.state, lines: Math.round(what.getBoundingClientRect().height / lineHeight) };
  }));
  await same(rows2.map(r => r.text).join(" | "), "Duru bugünkü 10:30 randevusunu iptal etti. | Yarın 14:00Duru | Bugün 10:30Elif", "köprü 2 kayıtları");
  if (rows2.map(r => r.state).join() !== "cross,check,check") fail(label, "köprü 2 işaretleri: " + rows2.map(r => r.state).join());
  if (rows2.slice(1).some(r => r.lines > 1)) fail(label, "köprü 2 satırları tek satıra sığmıyor: " + rows2.map(r => r.lines).join(","));
  if (!(await text("#customer-message")).includes("Ben de 10:30’a gelebilir miyim?")) fail(label, "köprü 2 Can mesajı yok");
  const noteFirst = await page.evaluate(() => {
    const note = document.querySelector(".live-note");
    const message = document.getElementById("customer-message");
    return Boolean(note && message && note.textContent === "Salonda tek koltuk var." && note.nextElementSibling === message);
  });
  if (!noteFirst) fail(label, "köprü 2'de tek koltuk notu Can'ın mesajının hemen üstünde değil");
  await tap("#action-slot [data-primary]", { critical: true, where: "köprü 2" });

  // ------------------------------------------------------------------ B3
  await screenIs("b3-start", "v0-book");
  await check("b3-baslangic", { critical: ["[data-action=try][data-value='10:30']", "[data-action=try][data-value='11:00']"] });
  await same(top, "GÜNCELLEME 3/3 Deneme kopyası", "B3 üst sırası");
  await same(() => text("#b3-start .lead"), "Can da 10:30’u istiyor. Uygulama izin verecek mi?", "B3 cümlesi");
  await same(() => text("#b3-start .chair-day").then(t => t), "10:30Elif11:00Boş", "B3 başlangıç takvimi");
  await same(() => text("#b3-start .app-title"), "Tek koltuk kuralı", "B3 takvim etiketi");
  let b3Taps = 0;
  const b3 = async (action, value) => { b3Taps++; await act(action, value); };
  const answerRow = time => `#report-options .answer-row[data-value='${time}']`;
  if (pathName === "aceleci") {
    await act("try", "10:30");
    await noClashHint("B3 v0 tek deneme");
    await act("approve");
    await check("b3-yanlis-onay");
    if (!(await text("#customer-message")).includes("10:30’da geldim ama koltukta Can var.")) fail(label, "B3 yanlış onayda Elif’in mesajı yok");
    await hypothetical("B3 yanlış onay");
    await clashShown("B3 yanlış onay");
    await act("report");
    await screenIs("b3-start", "v0-report");
    await check("b3-v0-rapor", { critical: ["#request-message", "#action-slot [data-action=fix]"] });
    await same(() => text("#request-message"), "Elif’in saatini Can’a da verdin. Dolu saate ikinci randevuyu verme.", "B3 v0 istek mesajı");
    await act("fix");
    await screenIs("b3-start", "v1-book");
    await check("b3-v1", { critical: ["[data-action=try][data-value='11:00']"] });
    await same(() => text("#b3-start .app-title"), "İlk düzeltme", "B3 v1 takvim etiketi");
    await tap("#hint");
    await expectFeedback("Bir saatin dolu olması diğerini etkiler mi?", "B3 ipucu");
    // Early path: a refused free slot alone is the right finding.
    await act("try", "11:00");
    await act("report");
    await expectFeedback("11:00 boştu ama reddedildi. Şimdi 10:30’u da dene.", "B3 erken bildirim");
    await check("b3-v1-erken");
    await same(() => page.evaluate(() => document.getElementById("hint-text").dataset.kind), "guide", "erken bildirim türü");
    await act("report");
    await expectFeedback("11:00 boştu ama reddedildi. Şimdi 10:30’u da dene.", "B3 erken bildirim ikinci dokunuş");
    if (storage) {
      const s = await latest();
      const b3s = s.bolumler[2];
      if (b3s.toplamYanlis || b3s.gereksizHataBildirimi) fail(label, "erken bildirim hata saydı");
    }
    await act("try", "10:30");
    await screenIs("b3-start", "v1-report");
    await check("b3-v1-rapor", { critical: [answerRow("11:00"), "#request-message", "#action-slot [data-action=fix]"] });
    await same(() => page.evaluate(() => document.querySelector("#report-options [aria-pressed=true]").dataset.value), "11:00", "erken yolda işaretli satır");
    await same(() => text("#request-message"), "11:00 boştu ama reddedildi. Dolu saati koru, boş saati aç.", "B3 v1 istek mesajı");
    await act("fix");
    await screenIs("b3-start", "v2-book");
    await check("b3-v2", { critical: ["[data-action=try][data-value='10:30']", "[data-action=try][data-value='11:00']"] });
    await act("try", "11:00");
    await act("try", "10:30");
  } else if (pathName === "yayinci") {
    // Two v0 requests are alternatives: Can appears once, at the last tried time.
    await act("try", "10:30");
    await act("try", "11:00");
    await check("b3-v0-iki-deneme");
    await same(() => text("#b3-start .app-title"), "Son deneme · 11:00", "B3 v0 son deneme etiketi");
    await same(() => text("#b3-start .chair-day"), "10:30Elif11:00Can", "B3 v0 son deneme takvimi");
    await act("report");
    await screenIs("b3-start", "v0-report");
    await check("b3-v0-rapor", { critical: [answerRow("10:30"), answerRow("11:00")] });
    await same(title, "Hangi yanıt hatalı?", "rapor başlığı");
    await same(() => text("#report-options .answer-head"), "Can istemeden önceUygulamanın yanıtı", "rapor sütunları");
    await same(() => text(answerRow("11:00")), "11:00 · BoşOnaylandı", "rapor 11:00 satırı");
    await act("mark", "11:00");
    await expectFeedback("11:00 boştu, Can bu saati alabilirdi.", "B3 v0 yanlış seçim");
    await act("mark", "10:30");
    await check("b3-v0-isaret", { critical: ["#request-message"] });
    if ((await page.locator("#report-options .answer-row").count()) !== 2) fail(label, "seçimden sonra iki satır kalmadı");
    await act("fix");
    await screenIs("b3-start", "v1-book");
    await act("try", "10:30");
    await act("try", "11:00");
    await act("report");
    await screenIs("b3-start", "v1-report");
    await check("b3-v1-rapor", { critical: [answerRow("11:00")] });
    await act("mark", "10:30");
    await expectFeedback("10:30 zaten Elif’e ayrılmıştı.", "B3 v1 yanlış seçim");
    await act("back");
    await screenIs("b3-start", "v1-book");
    await act("report");
    await act("mark", "11:00");
    await act("fix");
    await screenIs("b3-start", "v2-book");
    await same(() => text("#b3-start .ai-quote"), "Boş saati de kapatmışım. Şimdi tekrar dene.", "B3 v2 cümlesi");
    await act("try", "11:00");
    await act("try", "10:30");
  } else {
    await b3("try", "10:30");
    await check("b3-denendi");
    await noClashHint("B3 v0 tek deneme");
    await same(() => text("#b3-start .chair-day"), "10:30Elif + Can11:00Boş", "B3 v0 tek deneme takvimi");
    await b3("report");
    await screenIs("b3-start", "v0-report");
    await check("b3-v0-rapor", { critical: ["#request-message", "#action-slot [data-action=fix]"] });
    await b3("fix");
    await screenIs("b3-start", "v1-book");
    await check("b3-v1", { critical: ["[data-action=try][data-value='11:00']"] });
    await same(() => text("#b3-start .ai-quote"), "Düzelttim, tekrar deneyebilirsin.", "B3 v1 cümlesi");
    await b3("try", "10:30");
    await b3("try", "11:00");
    await check("b3-v1-denendi");
    await b3("report");
    await screenIs("b3-start", "v1-report");
    await check("b3-v1-rapor", { critical: [answerRow("11:00")] });
    await same(title, "Hangi yanıt hatalı?", "rapor başlığı");
    await b3("mark", "11:00");
    await check("b3-v1-isaret", { critical: ["#request-message", "#action-slot [data-action=fix]"] });
    await b3("fix");
    await screenIs("b3-start", "v2-book");
    await check("b3-v2", { critical: ["[data-action=try][data-value='10:30']", "[data-action=try][data-value='11:00']"] });
    await b3("try", "10:30");
    await b3("try", "11:00");
  }
  await check("b3-v2-denendi");
  await b3("approve");
  if (pathName === "dikkatli" && b3Taps > BUDGET.b3) fail(label, `hatasız B3 ${b3Taps} dokunuş sürdü`);
  await screenIs("b3-complete", "complete");
  await check("b3-tamam", { critical: ["#action-slot [data-primary]"] });
  await same(title, "İki müşteri, iki ayrı saat", "B3 sonu başlığı");
  await same(primary, "Son güncellemeyi yayına al", "B3 yayın eylemi");
  await same(() => page.evaluate(() => [...document.querySelectorAll(".proof-list li")].map(n => n.textContent).join(" | ")), "10:30Elif | 11:00Can", "B3 sonu satırları");
  if (await page.locator("#action-slot [data-action=replay]").count()) fail(label, "B3 sonunda yeniden deneme var");
  if (storage && (await latest()).anaOyunSaniye !== null) fail(label, "ana süre son yayından önce yazıldı");

  // ------------------------------------------------------------------ Sonuç, tekrar, soru, final
  await tap("#action-slot [data-primary]");
  await screenIs("gate", "result");
  tapsAt.result = allTaps;
  if (budgetRun) {
    measures.push({ size, path: pathName, where: "dokunuş bütçesi", taps: { ...tapsAt, b3: b3Taps }, budget: BUDGET });
    for (const key of ["live1", "live2", "result"]) if (tapsAt[key] > BUDGET[key]) fail(label, `dokunuş bütçesi ${key}: ${tapsAt[key]} > ${BUDGET[key]}`);
  }
  await check("sonuc", { critical: ["#replay-choice [data-value=tekrar]", "#replay-choice [data-value=gec]"] });
  await same(top, "CANLI 3/3 Müşterilere açık", "sonuç üst sırası");
  await same(title, "İki müşteri de randevusunu aldı", "sonuç başlığı");
  await same(() => text("#gate .app-news"), "Can 11:00’i seçti. Elif’in saati değişmedi.", "sonuç telefonu");
  await same(() => text("#gate .lead"), "Başka müşterilerle tekrar denemek ister misin?", "tekrar sorusu");
  await equalChoices("#replay-choice .choice", "tekrar seçenekleri");
  const notes = await page.evaluate(() => [...document.querySelectorAll(".result-notes li p")].map(n => n.textContent.replace(/ /g, " ")));
  const firstNote = { aceleci: "Geri sarıp kaybı buldun.", yayinci: "Geri sarıp eklediğin kaydı kontrol ettin." }[pathName] || "Kaybı yayından önce buldun.";
  const expectedNotes = [firstNote,
    pathName === "aceleci" ? "Tekrar bakıp yarınki randevuyu onayladın." : "Yarınki randevunun korunduğunu gördün.",
    pathName === "aceleci" ? "İpucuyla boş saatin kapandığını buldun." : "Boş saatin de kapandığını buldun."];
  await same(notes.join(" | "), expectedNotes.join(" | "), "sonuç satırları");
  const calendar = await text("#gate .chair-day");
  if (!/10:30\s*Elif/.test(calendar) || !/11:00\s*Can/.test(calendar)) fail(label, "sonuç takvimi: " + calendar);
  let mainSeconds = null;
  if (storage) {
    mainSeconds = (await latest()).anaOyunSaniye;
    if (typeof mainSeconds !== "number") fail(label, "ana süre yazılmadı");
  }

  if (pathName === "aceleci") await act("continue", "gec");
  else {
    await act("continue", "tekrar");
    await screenIs("gate", "practice");
    await check("tekrar", { critical: ["[data-action=try][data-value='15:00']", "[data-action=skip]"] });
    await same(top, "TEKRAR Deneme kopyası", "tekrar üst sırası");
    await same(() => text("#gate .lead"), "Selin’in randevusu var. Deniz de randevu almak istiyor.", "tekrar cümlesi");
    await same(() => text("#gate .app-title"), "Bugün · Tek koltuk", "tekrar takvim etiketi");
    if (await page.locator("#hint").isVisible()) fail(label, "tekrarda ipucu tuşu görünüyor");
    if (pathName === "yayinci") {
      await act("try", "14:00");
      await check("tekrar-yarida");
      await act("skip");
    } else {
      await act("approve");
      await expectFeedback("Karar vermeden önce iki saati de dene.", "tekrarda erken karar");
      await act("try", "14:00");
      await act("try", "15:00");
      await check("tekrar-denendi");
      const freeTaken = await page.evaluate(() => document.querySelector("[data-action=try][data-value='15:00']").dataset.response === "accepted");
      await act(freeTaken ? "approve" : "report");
      await screenIs("gate", "verdict");
      await check("tekrar-sonucu", { critical: ["#action-slot [data-primary]"] });
      await same(title, "Doğru karar verdin", "tekrar sonucu başlığı");
      await same(top, "TEKRAR Deneme kopyası", "tekrar sonucu üst sırası");
      await act("finish");
    }
  }
  await screenIs("gate", "question");
  await check("soru", { critical: ["#interest [data-gate-choice=gec]"] });
  await same(top, "Görüşün", "soru üst sırası");
  await same(() => text("#gate .lead"), storage ? "Yanıtın yalnızca bu cihazda saklanır." : "Bu cihazda yanıtın kaydedilemiyor.", "soru cümlesi");
  await equalChoices("#interest .choice", "soru seçenekleri");
  const interest = { aceleci: "hayir", yayinci: "gec" }[pathName] || "evet";
  await tap(`#interest [data-gate-choice=${interest}]`);
  await screenIs("gate", "end");
  await check("final", { critical: ["#share-card", "#share-button", "details.test-summary > summary", "#action-slot [data-primary]"] });
  await same(top, "CANLI 3/3 Müşterilere açık", "final üst sırası");
  await same(title, salonName + " yayında!", "final başlığı");
  await same(() => text("#gate .lead"), "Yapay zeka ‘düzelttim’ dediğinde aynı işlemi tekrar dene.", "final cümlesi");
  await same(primary, "Ana ekrana dön", "final eylemi");
  if (await page.locator("details.test-summary[open]").count()) fail(label, "pilot kaydı açık başladı");
  await same(() => text("#share-card .share-rules"), "Sayfayı yenile, başka telefonda da bak.Değişmemesi gereken kaydı kontrol et.Dolu ve boş saati ayrı ayrı dene.", "final kartı");
  if ((await text("#share-card")).includes(salonName)) fail(label, "salon adı final kartında tekrar ediyor");
  if (storage) {
    const s = await latest();
    if (s.anaOyunSaniye !== mainSeconds) fail(label, "ana süre son yayından sonra değişti");
    if (s.kapiCevabi !== interest) fail(label, "ilgi yanıtı kayda yanlış yazıldı");
    await same(s.surum, "2026-12-13-v4.1", "kayıttaki sürüm");
  } else if (!(await text("details.test-summary")).includes("Kaydedilemedi")) fail(label, "engelli depolamada 'Kaydedilemedi' yok");

  // ------------------------------------------------------------------ Paylaşım (sahte işlevler, gerçek gönderim yok)
  const expectedShare = `AppLab’de ${salonName} için randevu uygulamamı kurup yayına aldım!`;
  const snapshot = () => page.evaluate(() => {
    try { return [localStorage.getItem("applab-test-ozeti"), localStorage.getItem("applab-test-ozetleri")]; } catch { return null; }
  });
  const beforeShare = await snapshot();
  const shareLabel = () => text("#share-button");
  const status = () => text("#share-status");
  const idle = () => page.waitForFunction(() => !document.getElementById("share-button").hasAttribute("aria-disabled"));
  await page.click("details.test-summary > summary");
  await check("final-pilot-kaydi");
  await page.click("details.test-summary > summary");
  if (shareMode.share) {
    await same(shareLabel, "Başarını paylaş", "paylaşım tuşu");
    await tap("#share-button");
    await idle();
    await page.evaluate(() => { window.__shareNext = "abort"; });
    await tap("#share-button");
    await idle();
    if ((await shareLabel()) !== "Başarını paylaş" || (await status()) !== "") fail(label, "vazgeçilen paylaşım ekranı değiştirdi");
    if ((await page.evaluate(() => window.__shareLog)).some(entry => entry.kind === "clipboard")) fail(label, "vazgeçilen paylaşım kendiliğinden kopyaladı");
    await page.evaluate(() => { window.__shareNext = "error"; });
    await tap("#share-button");
    await page.waitForFunction(() => document.getElementById("share-button").dataset.mode === "copy");
    await check("final-kopyala");
  } else await same(shareLabel, "Metni kopyala", "destek yokken paylaşım tuşu");
  if (shareMode.clipboard) {
    await tap("#share-button");
    await page.waitForFunction(() => document.getElementById("share-status").textContent === "Kopyalandı.");
    await check("final-kopyalandi");
    await page.evaluate(() => { window.__clipNext = "reject"; });
  }
  if (pathName !== "yayinci") {
    await tap("#share-button");
    await page.waitForSelector("#share-text");
    await same(status, "Metni seçip kopyalayabilirsin.", "elle kopyalama cümlesi");
    const field = await page.evaluate(() => {
      const node = document.getElementById("share-text");
      return { value: node.value, readOnly: node.readOnly, focused: document.activeElement === node };
    });
    if (field.value !== expectedShare || !field.readOnly || !field.focused) fail(label, "elle kopyalama alanı: " + JSON.stringify(field));
    await check("final-elle-kopyala", { critical: ["#share-text"] });
    await same(() => text("#share-status"), "Metni seçip kopyalayabilirsin.", "elle kopyalama durumu");
  }
  const entries = await page.evaluate(() => window.__shareLog);
  for (const entry of entries) {
    if (entry.text !== expectedShare) fail(label, `paylaşım metni farklı: ${entry.text}`);
    if (entry.kind === "share" && entry.keys !== "text") fail(label, "paylaşım yalnız metin göndermiyor: " + entry.keys);
  }
  const shares = entries.filter(entry => entry.kind === "share").length;
  if (shares !== (shareMode.share ? 3 : 0)) fail(label, `paylaşım çağrısı ${shares} kez`);
  if (JSON.stringify(await snapshot()) !== JSON.stringify(beforeShare)) fail(label, "paylaşım veya pilot kaydı depolamayı değiştirdi");

  // ------------------------------------------------------------------ Eve dönüş
  const before = storage ? await records() : 0;
  await tap("#action-slot [data-primary]");
  await page.waitForSelector("#intro:not([hidden])");
  await check("eve-donus");
  if (storage && (await records()) !== before) fail(label, "eve dönüş kayıt açtı");
  await page.reload();
  await page.waitForSelector("#intro:not([hidden])");
  if (storage && (await records()) !== before) fail(label, "kapak yenilemesi kayıt açtı");
  await tap("[data-intro-start]");
  await screenIs("start", "order");
  if (storage && (await records()) !== before + 1) fail(label, "yeni Başla yeni oturum açmadı");
  await same(top, "Kurulum 1/2", "yeni oturumun üst sırası");

  // Progress: only an explicit rewind or a chapter replay may move the bar back.
  for (let i = 1; i < progress.length; i++) {
    const prev = progress[i - 1];
    const cur = progress[i];
    if (cur.allowDrop || prev.allowDrop) continue;
    if (cur.value < prev.value) fail(label, `ilerleme geriledi: ${prev.name} ${prev.value} → ${cur.name} ${cur.value}`);
  }
  if (errors.length) fail(label, "konsol/sayfa hatası: " + errors.join(" | "));
  if (outside.length) fail(label, "izin dışı istek: " + outside.join(", "));
  await context.close();
}

(async () => {
  for (const [w, h] of sizes) {
    const dir = path.join(out, `${w}x${h}`);
    if (fs.existsSync(dir)) for (const file of fs.readdirSync(dir)) if (file.endsWith(".png")) fs.unlinkSync(path.join(dir, file));
  }
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launchBrowser();
  const plan = [];
  const only = process.env.E2E_ONLY;
  for (const size of sizes) for (const name of ["dikkatli", "aceleci", "yayinci"]) plan.push([size, name, {}]);
  for (const size of sizes) plan.push([size, "dikkatli", { motion: "no-preference" }]);
  plan.push([[390, 844], "depolamasiz", { storage: false }]);
  if (only) plan.splice(0, plan.length, ...plan.filter(([size, name, o]) => `${size.join("x")} ${name}${o.motion ? " normal" : ""}${o.storage === false ? " depolamasiz" : ""}` === only));
  let done = 0;
  try {
    for (const [size, name, options] of plan) {
      const before = failures.length;
      const where = `${size.join("x")} ${name}${options.motion ? " normal hareket" : ""}${options.storage === false ? " depolama engelli" : ""}`;
      try {
        await run(browser, base, size, name, options);
      } catch (error) {
        const line = (error.stack || "").split("\n").filter(l => l.includes("e2e.js:")).map(l => l.trim().replace(/.*e2e.js:/, "")).join(" < ");
        fail(where, "koşu yarıda kaldı → " + error.message.split("\n")[0] + " " + line.trim());
      }
      done++;
      console.log(`${failures.length === before ? "ok  " : "HATA"} ${where}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "olcumler.json"), JSON.stringify(measures, null, 1) + "\n");
  if (failures.length) {
    console.error(`\n${failures.length} sorun:\n- ` + failures.join("\n- "));
    process.exit(1);
  }
  console.log(`\nTüm kontroller geçti (${done} koşu). Ekranlar ve ölçümler: ${path.relative(root, out)}`);
})();
