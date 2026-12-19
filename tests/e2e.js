"use strict";
// AppLab v5 uçtan uca kapı: 360×640, 360×800, 390×844; dikkatli ve erken açılış yolları.
// Çalıştırma: node tests/e2e.js [çıktı-klasörü]
const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_PATH || "playwright");

const root = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "docs", "v5-ekranlar"));
const sizes = [[360, 640], [360, 800], [390, 844]];
const appFiles = ["/", "/index.html", "/app.js", "/styles.css"];
const PRICE = /(₺|\bTL\b|fiyat|ücret|ödeme|satın al|abonelik)/i;
const BANNED = /\b(bug|test|QA|regresyon|deploy|veritabanı|prompt|log|sürüm|vaka)\b/i;
const SLOP = /(Kısa oyun|TASLAK|CANLI|Hata bildir|Perde arkası|✦)/;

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
  const executablePath = process.env.CHROMIUM_PATH || "/usr/bin/google-chrome";
  return pw.chromium.launch({ executablePath, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
}

const failures = [];
const fail = (where, message) => failures.push(`${where}: ${message}`);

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

async function run(browser, base, [width, height], pathName, { motion = "reduce", storage = true, shots = false } = {}) {
  const size = `${width}x${height}`;
  const label = `${size} ${pathName}${motion === "reduce" ? "" : " normal"}${storage ? "" : " depolamasız"}`;
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: motion,
  });
  const shareMode = pathName === "erken" ? { share: false, clipboard: false } : { share: true, clipboard: true };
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

  const shotDir = path.join(out, size);
  const settled = () => page.waitForSelector("#app:not([data-settling])", { state: "attached" });

  async function check(name, shot) {
    await settled();
    if (motion !== "reduce") {
      await page.waitForFunction(() => document.getAnimations().every(a => {
        const t = a.effect && a.effect.getComputedTiming();
        return a.playState !== "running" || (t && t.iterations === Infinity);
      }));
    }
    const report = await page.evaluate(() => {
      const doc = document.documentElement;
      const small = [];
      for (const node of document.querySelectorAll("button, input, textarea, a[href], [role=button]")) {
        const box = node.getBoundingClientRect();
        if (!box.width || !box.height || node.closest("[hidden]")) continue;
        if (box.width < 44 || box.height < 44) small.push(`${(node.textContent || node.id || node.tagName).trim().slice(0, 32)} ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
      const inputs = [...document.querySelectorAll("input, textarea")].filter(n => !n.closest("[hidden]")).map(n => parseFloat(getComputedStyle(n).fontSize));
      const visible = document.body.innerText;
      return {
        overflow: doc.scrollWidth - window.innerWidth,
        small,
        inputs,
        price: /(₺|\bTL\b|fiyat|ücret|ödeme|satın al|abonelik)/i.test(visible),
        banned: visible.match(/\b(bug|test|QA|regresyon|deploy|veritabanı|prompt|log|sürüm|vaka)\b/gi) || [],
        slop: visible.match(/(Kısa oyun|TASLAK|CANLI|Hata bildir|Perde arkası|✦)/g) || [],
        running: document.getAnimations().filter(a => a.playState === "running").length,
      };
    });
    if (report.overflow > 0) fail(label, `${name}: ${report.overflow}px yatay taşma`);
    if (report.small.length) fail(label, `${name}: 44px altı → ${report.small.join(", ")}`);
    if (report.inputs.some(sizePx => sizePx < 16)) fail(label, `${name}: input yazısı 16px altında`);
    if (report.price) fail(label, `${name}: fiyat/TL görünüyor`);
    if (report.banned.length) fail(label, `${name}: yasak terim → ${report.banned.join(", ")}`);
    if (report.slop.length) fail(label, `${name}: slop → ${report.slop.join(", ")}`);
    if (motion === "reduce" && report.running) fail(label, `${name}: azaltılmış harekette animasyon`);
    if (shots && shot) {
      fs.mkdirSync(shotDir, { recursive: true });
      await page.screenshot({ path: path.join(shotDir, shot + ".png") });
    }
    return report;
  }

  async function tap(selector) {
    await settled();
    const target = page.locator(selector).first();
    if (!(await target.count())) throw new Error(selector + " bulunamadı");
    await target.scrollIntoViewIfNeeded();
    await target.click();
  }

  async function apply(text) {
    const box = page.locator("#guide-input");
    if (await box.isVisible()) {
      await box.fill(text);
      await tap("#apply-btn");
    } else {
      await tap("[data-action=open-change]");
      await page.locator("#change-input").fill(text);
      await tap("#change-apply");
    }
    await settled();
  }

  async function book(time, name, stylist) {
    if (stylist) await tap(`[data-stylist="${stylist}"]`);
    await tap("[data-service]");
    await tap(`[data-time="${time}"]`);
    await tap(`[data-name="${name}"]`);
    await tap("[data-action=book]");
    await settled();
  }

    await page.goto(base, { waitUntil: "load" });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForSelector("#cover:not([hidden])");
    await check("kapak", "01-kapak");

  await tap("[data-intro-start]");
  await page.waitForSelector("#stage:not([hidden])");
    await check("b1-bos", "02-b1-bos");
    const clipped = await page.evaluate(() => {
      const input = document.getElementById("guide-input");
      return input.scrollWidth > input.clientWidth + 1;
    });
    if (clipped) fail(label, "B1 yer tutucu kutuya sığmıyor");

  await tap("[data-example]");
  await check("b1-dolu", "03-b1-dolu");
  const salonName = await page.locator(".salon-name").innerText();
  if (!/Defne/.test(salonName)) fail(label, "B1 salon adı yerleşmedi: " + salonName);

  await tap("#primary-btn");
  await check("b2", "04-b2");
  if (await page.locator("#primary-btn").isVisible() && /Müşterilere aç/.test(await page.locator("#primary-btn").innerText())) {
    fail(label, "B2 erken Müşterilere aç görünüyor");
  }

  await book("14:00", "Selin");
  await check("b2-alindi", shots ? "04b-b2-alindi" : null);
  await tap("#primary-btn");
  await check("b3", "05-b3");

  if (pathName === "dikkatli") {
    await apply("İptal düğmesi ekle, müşteri randevusunu silebilsin.");
    await tap("[data-tab=mine]");
    await tap("[data-cancel]");
    await page.waitForTimeout(1300);
    await apply("İptal düğmesine basınca randevu silinmiyor, düzelt");
    await tap("[data-cancel]");
    await tap("#primary-btn");
    await check("b4", "06-b4");
    await apply("Randevu alırken Murat veya Ece seçilebilsin.");
    await book("14:00", "Kerem", "Murat");
    await tap("[data-tab=mine]");
    await tap("[data-cancel]");
    await tap("[data-tab=book]");
    const slot = await page.locator('[data-time="14:00"]').innerText();
    if (!/Dolu/.test(slot)) fail(label, "B4 iptal sonrası 14:00 Dolu kalmalıydı: " + slot);
    await tap("[data-action=open-change]");
    await page.waitForTimeout(200);
    await apply("İptal ettiğim saat hâlâ dolu görünüyor, düzelt");
    await tap("#primary-btn");
    await check("b5", "07-b5");
    await apply("Aynı kuaförde dolu saate ikinci randevu yazılmasın.");
    await book("10:30", "Selin", "Murat");
    await book("11:00", "Deniz", "Murat");
    await apply("Boş saate de randevu alınamıyor, düzelt");
    await book("11:00", "Deniz", "Murat");
    await tap("#primary-btn");
  } else {
    await apply("iptal tuşu ekle");
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");
    await check("b3-geri", "05b-b3-geri");
    await tap("[data-action=resume]");
    await apply("İptal düğmesine basınca randevu silinmiyor, düzelt");
    await tap("#primary-btn");
    await apply("kuaför seçimi olsun");
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");
    await tap("[data-action=resume]");
    await apply("İptal ettiğim saat hâlâ dolu görünüyor, düzelt");
    await tap("#primary-btn");
    await apply("aynı saate iki kişi yazılmasın");
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");
    await tap("[data-action=resume]");
    await book("10:30", "Selin", "Murat");
    await book("11:00", "Deniz", "Murat");
    await apply("Boş saate de randevu alınamıyor, düzelt");
    await tap("#primary-btn");
  }

  await page.waitForSelector("#final-panel:not([hidden])");
  await check("final", "08-final");
  const card = await page.locator("#share-card").innerText();
  if (!/Defne/.test(card)) fail(label, "final kartında salon adı yok");
  if (await page.locator("#habits li").count() !== 3) fail(label, "üç alışkanlık satırı yok");

  await tap("#share-button");
  await page.waitForTimeout(200);
  if (pathName === "erken") {
    const field = page.locator(".share-text");
    if (!(await field.count())) fail(label, "elle kopyalama alanı açılmadı");
  }

  await tap("[data-action=use-app]");
  await check("final-kullan", shots ? "08b-kullan" : null);
  await tap("#primary-btn");
  await tap("[data-action=restart]");
  await page.waitForSelector("#cover:not([hidden])");
  await check("yeniden", null);

  if (errors.length) fail(label, "konsol/sayfa hatası: " + errors.join(" | "));
  if (outside.length) fail(label, "izin dışı istek: " + outside.join(", "));
  await context.close();
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launchBrowser();
  const plan = [];
  for (const size of sizes) {
    plan.push([size, "dikkatli", { shots: size[0] === 390 && size[1] === 844 }]);
    plan.push([size, "erken", { shots: size[0] === 390 && size[1] === 844 }]);
  }
  plan.push([[390, 844], "dikkatli", { motion: "no-preference", shots: false }]);
  plan.push([[390, 844], "dikkatli", { storage: false, shots: false }]);
  let done = 0;
  try {
    for (const [size, name, options] of plan) {
      const before = failures.length;
      const where = `${size.join("x")} ${name}${options.motion ? " normal" : ""}${options.storage === false ? " depolamasız" : ""}`;
      try {
        await run(browser, base, size, name, options);
      } catch (error) {
        fail(where, "koşu yarıda kaldı → " + error.message.split("\n")[0]);
      }
      done++;
      console.log(`${failures.length === before ? "ok  " : "HATA"} ${where}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) {
    console.error(`\n${failures.length} sorun:\n- ` + failures.join("\n- "));
    process.exit(1);
  }
  console.log(`\nTüm kontroller geçti (${done} koşu). Ekranlar: ${path.relative(root, out)}`);
})();
