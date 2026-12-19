"use strict";
// AppLab v5 uçtan uca kapı: 360×640, 360×800, 390×844; dikkatli ve erken açılış yolları.
const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_PATH || "playwright");

const root = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "docs", "v5-ekranlar"));
const sizes = [[360, 640], [360, 800], [390, 844]];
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
      function parseColor(value) {
        const m = String(value).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return null;
        return [Number(m[1]), Number(m[2]), Number(m[3])];
      }
      function lum(rgb) {
        const c = rgb.map(v => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      }
      function contrast(a, b) {
        const L1 = lum(a);
        const L2 = lum(b);
        const hi = Math.max(L1, L2);
        const lo = Math.min(L1, L2);
        return (hi + 0.05) / (lo + 0.05);
      }
      function bgOf(node) {
        let cur = node;
        while (cur) {
          const bg = parseColor(getComputedStyle(cur).backgroundColor);
          if (bg && getComputedStyle(cur).backgroundColor !== "rgba(0, 0, 0, 0)") return bg;
          cur = cur.parentElement;
        }
        return [244, 245, 247];
      }
      const doc = document.documentElement;
      const small = [];
      for (const node of document.querySelectorAll("button, input, textarea, a[href], [role=button]")) {
        const box = node.getBoundingClientRect();
        if (!box.width || !box.height || node.closest("[hidden]")) continue;
        if (box.width < 44 || box.height < 44) small.push(`${(node.textContent || node.id || node.tagName).trim().slice(0, 32)} ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
      const inputs = [...document.querySelectorAll("input, textarea")].filter(n => !n.closest("[hidden]")).map(n => parseFloat(getComputedStyle(n).fontSize));
      const visible = document.body.innerText;
      const primaries = [...document.querySelectorAll("[data-primary]")].filter(n => {
        if (n.closest("[hidden]")) return false;
        const box = n.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      });
      const title = document.querySelector("#cover:not([hidden]) #cover-title, #stage:not([hidden]) #guide-title:not([hidden])");
      const titleRatio = title ? contrast(parseColor(getComputedStyle(title).color), bgOf(title)) : 0;
      const bodyCandidates = [...document.querySelectorAll("#cover:not([hidden]) .cover-lead, #stage:not([hidden]) .need-text, #stage:not([hidden]) .feedback-text, #salon-frame:not([hidden]) .salon-name, #salon-frame:not([hidden]) .phone-empty")];
      const bodyNode = bodyCandidates.find(n => !n.closest("[hidden]") && n.getBoundingClientRect().height > 0);
      const bodyRatio = bodyNode ? contrast(parseColor(getComputedStyle(bodyNode).color) || [23, 25, 31], bgOf(bodyNode)) : 21;
      const control = [...document.querySelectorAll("input, .example, .slot, .btn-outline")].find(n => !n.closest("[hidden]") && n.getBoundingClientRect().height > 0);
      let borderRatio = 21;
      if (control) {
        const border = parseColor(getComputedStyle(control).borderTopColor);
        if (border) borderRatio = contrast(border, bgOf(control));
      }
      const icons = [...document.querySelectorAll("symbol[id], svg[id]")].map(n => n.id).filter(Boolean);
      const badIcons = icons.filter(id => id.indexOf("icon-") === 0 && ["icon-check", "icon-clock", "icon-arrow"].indexOf(id) === -1);
      const svgText = [...document.querySelectorAll("svg")].map(n => n.outerHTML).join(" ");
      return {
        overflow: doc.scrollWidth - window.innerWidth,
        small,
        inputs,
        price: /(₺|\bTL\b|fiyat|ücret|satın al|abonelik)/i.test(visible),
        banned: visible.match(/\b(bug|test|QA|regresyon|deploy|veritabanı|prompt|log|sürüm|vaka)\b/gi) || [],
        slop: visible.match(/(Hesap açmadan|Uygulaman burada oluşacak|Uygula|Kısa oyun)/g) || [],
        coverSlop: !!document.querySelector("#cover:not([hidden]) .vitrine") || /Defne Saç Stüdyosu/.test(visible),
        skel: !!document.querySelector(".skel"),
        primaries: primaries.length,
        habits: (document.getElementById("final-panel") && !document.getElementById("final-panel").hidden && document.getElementById("salon-frame")) ? /Önce kendi gözünle|Yeni özellikte|Kuralda kapananı|\b0[123]\b/.test(document.getElementById("salon-frame").innerText) || !!document.querySelector("#salon-frame .habits") : false,
        coverBg: getComputedStyle(document.getElementById("cover")).backgroundColor,
        paperBg: getComputedStyle(document.body).backgroundColor,
        cream: /#FFFAEF|rgb\(255,\s*250,\s*239\)/i.test(getComputedStyle(document.body).backgroundColor + getComputedStyle(document.querySelector(".shell")).backgroundColor),
        titleRatio,
        bodyRatio,
        borderRatio,
        badIcons,
        face: /robot|makas|yüz|face|scene/i.test(svgText),
        running: document.getAnimations().filter(a => a.playState === "running").length,
        mode: document.getElementById("app").dataset.mode,
      };
    });
    if (report.overflow > 0) fail(label, `${name}: ${report.overflow}px yatay taşma`);
    if (report.small.length) fail(label, `${name}: 44px altı → ${report.small.join(", ")}`);
    if (report.inputs.some(sizePx => sizePx < 16)) fail(label, `${name}: input yazısı 16px altında`);
    if (report.price) fail(label, `${name}: fiyat/TL görünüyor`);
    if (report.banned.length) fail(label, `${name}: yasak terim → ${report.banned.join(", ")}`);
    if (report.slop.length) fail(label, `${name}: slop → ${report.slop.join(", ")}`);
    if (name === "kapak" && report.coverSlop) fail(label, "kapakta vitrin veya Defne Saç Stüdyosu var");
    if (name === "b1-bos" && report.skel) fail(label, "B1 boşta iskelet var");
    if (report.primaries !== 1) fail(label, `${name}: birincil düğme sayısı ${report.primaries}`);
    if (name === "final" && report.habits) fail(label, "final telefonunda not cümlesi veya 01/02/03 var");
    if (name === "kapak" && report.coverBg !== "rgb(255, 218, 74)") fail(label, "kapak zemini sarı değil: " + report.coverBg);
    if (name !== "kapak" && report.mode !== "lock" && report.cream) fail(label, "oyun kromunda krem zemin var");
    if (report.titleRatio && report.titleRatio < 4.5) fail(label, `${name}: başlık kontrastı ${report.titleRatio.toFixed(2)}`);
    if (report.bodyRatio && report.bodyRatio < 4.5) fail(label, `${name}: gövde kontrastı ${report.bodyRatio.toFixed(2)}`);
    if (report.borderRatio < 3) fail(label, `${name}: kontrol kenarı ${report.borderRatio.toFixed(2)}`);
    if (report.badIcons.length) fail(label, "izin dışı ikon: " + report.badIcons.join(", "));
    if (report.face) fail(label, "SVG içinde sahne/yüz izi");
    if (motion === "reduce" && report.running) {
      await page.waitForTimeout(160);
    }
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

  async function book(time, name, stylist) {
    if (stylist) await tap(`[data-stylist="${stylist}"]`);
    await tap("[data-service]");
    await tap(`[data-time="${time}"]`);
    await tap(`[data-name="${name}"]`);
    await tap("[data-action=book]");
    await settled();
  }

  async function fixWith(text) {
    await page.waitForSelector("#fix-box:not([hidden])");
    await page.locator("#fix-input").fill(text);
    await tap("#fix-apply");
    await settled();
  }

  await page.goto(base, { waitUntil: "load" });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForSelector("#cover:not([hidden])");
  await check("kapak", shots ? "01-kapak" : null);

  await tap("[data-intro-start]");
  await page.waitForSelector("#stage:not([hidden])");
  await check("b1-bos", shots ? "02-b1-bos" : null);
  const kurPassive = await page.evaluate(() => {
    const btn = document.getElementById("apply-btn");
    const style = getComputedStyle(btn);
    return { disabled: btn.disabled, bg: style.backgroundColor, color: style.color, border: style.borderTopColor };
  });
  if (!kurPassive.disabled || kurPassive.bg !== "rgb(229, 231, 235)" || kurPassive.color !== "rgb(75, 85, 99)") {
    fail(label, "pasif Kur net değil: " + JSON.stringify(kurPassive));
  }
  const clipped = await page.evaluate(() => {
    const input = document.getElementById("guide-input");
    return input.scrollWidth > input.clientWidth + 1;
  });
  if (clipped) fail(label, "B1 yer tutucu kutuya sığmıyor");

  await tap("[data-example]");
  await check("b1-dolu", shots ? "03-b1-dolu" : null);
  const salonName = await page.locator("#salon-frame .salon-name").innerText();
  if (!/Defne/.test(salonName)) fail(label, "B1 salon adı yerleşmedi: " + salonName);
  if (await page.locator("[data-time]").count()) fail(label, "B1 doluda sahte saat duruyor");

  await tap("#primary-btn");
  await check("b2", shots ? "04-b2" : null);
  const b2Cover = await page.evaluate(() => {
    const go = document.querySelector(".salon-go");
    const input = document.querySelector(".salon-input");
    const body = document.querySelector(".salon-body");
    if (!go || !input || !body) return "Onayla veya ad alanı yok";
    const a = go.getBoundingClientRect();
    const b = input.getBoundingClientRect();
    const clip = body.getBoundingClientRect();
    const visibleTop = Math.max(b.top, clip.top);
    const visibleBottom = Math.min(b.bottom, clip.bottom);
    const shown = visibleBottom - visibleTop > 8;
    const hit = shown && !(a.bottom <= visibleTop + 1 || a.top >= visibleBottom - 1 || a.right <= b.left || a.left >= b.right);
    if (hit) return "Onayla ad alanını örtüyor";
    if (a.bottom > window.innerHeight + 1 || a.top < 0) return "Onayla görünür alanda değil";
    return "";
  });
  if (b2Cover) fail(label, b2Cover);
  const b2Marks = await page.evaluate(() => {
    const go = document.querySelector(".salon-go");
    const track = getComputedStyle(document.querySelector(".progress")).backgroundColor;
    return {
      goBg: go && go.disabled ? getComputedStyle(go).backgroundColor : "",
      goColor: go && go.disabled ? getComputedStyle(go).color : "",
      goOpacity: go ? getComputedStyle(go).opacity : "",
      track,
    };
  });
  if (b2Marks.goOpacity !== "1" || b2Marks.goBg !== "rgb(229, 231, 235)" || b2Marks.goColor !== "rgb(75, 85, 99)") {
    fail(label, "pasif Onayla kontrastı zayıf: " + JSON.stringify(b2Marks));
  }
  if (b2Marks.track !== "rgb(134, 141, 153)") fail(label, "ilerleme izi kontrastı düşük: " + b2Marks.track);

  await tap("[data-service]");
  const picked = await page.evaluate(() => {
    const on = document.querySelector(".svc.is-on");
    return {
      check: !!(on && on.querySelector(".svc-check")),
      weight: on ? getComputedStyle(on).fontWeight : "",
      stripe: on ? getComputedStyle(on).boxShadow : "",
    };
  });
  if (!picked.check || Number(picked.weight) < 700 || !/inset/.test(picked.stripe)) {
    fail(label, "seçili işlem satırında tik, şerit veya kalın yazı yok: " + JSON.stringify(picked));
  }
  await tap('[data-time="14:00"]');
  await tap('[data-name="Selin"]');
  await tap("[data-action=book]");
  await settled();
  await check("b2-alindi", shots ? "04b-b2-alindi" : null);
  await tap("#primary-btn");
  await check("b3", shots ? "05-b3" : null);
  const needPhone = await page.evaluate(() => {
    const phone = document.getElementById("salon-frame");
    const title = document.getElementById("guide-title").textContent;
    const nameDup = document.getElementById("need-from");
    return {
      phone: phone && !phone.hidden && phone.getBoundingClientRect().height > 120,
      title,
      dup: nameDup && !nameDup.closest("[hidden]") && nameDup.getBoundingClientRect().height > 0,
    };
  });
  if (!needPhone.phone) fail(label, "B3 ihtiyaç ekranında telefon yok");
  if (!/iptal/i.test(needPhone.title)) fail(label, "B3 isteği görünmüyor: " + needPhone.title);
  if (needPhone.dup) fail(label, "B3 kişi adı tekrar ediyor");

  if (pathName === "dikkatli") {
    await tap("#primary-btn");
    await tap("[data-tab=mine]");
    await tap("[data-cancel]");
    await fixWith("Düğme bozuk");
    await tap("[data-cancel]");
    await tap("#primary-btn");
    await check("b4", shots ? "06-b4" : null);
    await tap("#primary-btn");
    await book("14:00", "Kerem", "Murat");
    await tap("[data-tab=mine]");
    await tap("[data-cancel]");
    await tap("[data-tab=book]");
    const slot = await page.locator('[data-time="14:00"]').innerText();
    if (!/Dolu/.test(slot)) fail(label, "B4 iptal sonrası 14:00 Dolu kalmalıydı: " + slot);
    await fixWith("Saat boşalmıyor");
    await tap("#primary-btn");
    await check("b5", shots ? "07-b5" : null);
    await tap("#primary-btn");
    await book("10:30", "Selin", "Murat");
    await book("11:00", "Deniz", "Murat");
    await fixWith("11:00 açılmıyor");
    await book("11:00", "Deniz", "Murat");
    await tap("#primary-btn");
  } else {
    await tap("#primary-btn");
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");
    await check("b3-geri", shots ? "05b-kilit" : null);
    await tap("#primary-btn");
    await tap("[data-tab=mine]");
    await tap("[data-cancel]");
    await fixWith("Düğme bozuk");
    await tap("#primary-btn");
    await tap("#primary-btn");
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");
    await tap("#primary-btn");
    await book("14:00", "Kerem", "Murat");
    await tap("[data-tab=mine]");
    await tap("[data-cancel]");
    await fixWith("Saat boşalmıyor");
    await tap("#primary-btn");
    await tap("#primary-btn");
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");
    await tap("#primary-btn");
    await book("10:30", "Selin", "Murat");
    await book("11:00", "Deniz", "Murat");
    await fixWith("11:00 açılmıyor");
    await tap("#primary-btn");
  }

  await page.waitForSelector("#final-panel:not([hidden])");
  await check("final", shots ? "08-final" : null);
  const card = await page.locator("#salon-frame").innerText();
  if (!/Defne/.test(card)) fail(label, "final telefonunda salon adı yok");
  if (await page.locator("#salon-frame .habits").count()) fail(label, "final telefonunda not listesi duruyor");
  if (/Önce kendi gözünle|Yeni özellikte eski işi|Kuralda kapananı/.test(card)) fail(label, "final telefonunda salona ait olmayan not var");
  if (await page.locator("#salon-frame #share-card").count() !== 1) fail(label, "final özeti telefon kabında değil");
  if (await page.locator(".share-card").evaluate(node => getComputedStyle(node).borderTopWidth !== "0px")) {
    fail(label, "finalde ikinci kenarlıklı kart var");
  }

  await tap("#share-button");
  await page.waitForTimeout(200);
  if (pathName === "erken") {
    const field = page.locator(".share-text");
    if (!(await field.count())) fail(label, "elle kopyalama alanı açılmadı");
  }

  await tap("#primary-btn");
  await check("final-kullan", shots ? "08b-kullan" : null);
  await tap("#card-btn");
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
    const shots = (size[0] === 390 && size[1] === 844) || (size[0] === 360 && size[1] === 800);
    plan.push([size, "dikkatli", { shots }]);
    plan.push([size, "erken", { shots }]);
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
