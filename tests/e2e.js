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

function findChromium() {
  const direct = [
    process.env.CHROMIUM_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    typeof pw.chromium.executablePath === "function" ? pw.chromium.executablePath() : "",
  ].filter(Boolean);
  for (const candidate of direct) {
    if (fs.existsSync(candidate)) return candidate;
  }
  const cacheDir = path.join(process.env.HOME || "", ".cache", "puppeteer", "chrome");
  if (fs.existsSync(cacheDir)) {
    for (const entry of fs.readdirSync(cacheDir)) {
      const bin = path.join(cacheDir, entry, "chrome-linux64", "chrome");
      if (fs.existsSync(bin)) return bin;
    }
  }
  return undefined;
}

async function launchBrowser() {
  const executablePath = findChromium();
  return pw.chromium.launch(Object.assign(
    { args: ["--no-sandbox", "--disable-dev-shm-usage"] },
    executablePath ? { executablePath } : {}
  ));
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
      const actionBtns = [...document.querySelectorAll(".btn-action")].filter(n => {
        if (n.closest("[hidden]")) return false;
        const box = n.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      });
      const yellowBtns = [...document.querySelectorAll("button")].filter(n => {
        if (n.closest("[hidden]")) return false;
        const box = n.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(n).backgroundColor === "rgb(255, 218, 74)";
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
        slop: visible.match(/(Hesap açmadan|Uygulaman burada oluşacak|(?<![A-Za-zÇĞİÖŞÜçğıöşü])Uygula(?![A-Za-zÇĞİÖŞÜçğıöşü])|Kısa oyun|Kendi cümlen)/g) || [],
        coverSlop: !!document.querySelector("#cover:not([hidden]) .vitrine") || /Defne Saç Stüdyosu/.test(visible),
        skel: !!document.querySelector(".skel"),
        primaries: primaries.length,
        actionBtns: actionBtns.length,
        yellowBtns: yellowBtns.length,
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
    if (report.actionBtns > 1) fail(label, `${name}: aynı anda ${report.actionBtns} adet btn-action var`);
    if (report.yellowBtns > 1) fail(label, `${name}: aynı anda ${report.yellowBtns} adet sarı düğme var`);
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
  const coverTexts = await page.evaluate(() => ({
    lead: document.querySelector("#cover .cover-lead").textContent.trim(),
    empty: document.querySelector("#cover .phone-empty").textContent.trim(),
  }));
  if (coverTexts.lead !== "Salonunun adını yaz, randevu uygulamanı dene.") fail(label, "kapak alt metni yanlış: " + coverTexts.lead);
  if (coverTexts.empty !== "Salon adın burada görünecek.") fail(label, "kapak boş telefon metni yanlış: " + coverTexts.empty);

  await tap("[data-intro-start]");
  await page.waitForSelector("#stage:not([hidden])");
  await check("b1-bos", shots ? "02-b1-bos" : null);
  const b1EmptyText = await page.locator("#salon-frame .phone-empty").innerText();
  if (b1EmptyText.trim() !== "Salon adın burada görünecek.") fail(label, "B1 boş telefon metni yanlış: " + b1EmptyText);
  const kurPassive = await page.evaluate(() => {
    const btn = document.getElementById("apply-btn");
    const style = getComputedStyle(btn);
    return { disabled: btn.disabled, bg: style.backgroundColor, color: style.color, border: style.borderTopColor };
  });
  if (!kurPassive.disabled || kurPassive.bg !== "rgb(229, 231, 235)" || kurPassive.color !== "rgb(75, 85, 99)") {
    fail(label, "pasif Kur net değil: " + JSON.stringify(kurPassive));
  }
  const placeholderInfo = await page.evaluate(() => {
    const input = document.getElementById("guide-input");
    const firstChip = document.querySelector("#examples .example");
    return {
      clipped: input.scrollWidth > input.clientWidth + 1,
      placeholder: input.placeholder,
      firstChip: firstChip ? firstChip.textContent.trim() : "",
    };
  });
  if (placeholderInfo.clipped) fail(label, "B1 yer tutucu kutuya sığmıyor");
  if (placeholderInfo.placeholder.includes(placeholderInfo.firstChip)) fail(label, "B1 yer tutucu ilk çiple aynı");

  if (pathName === "dikkatli") {
    // 1.1 & 1.2: uzun ad reddedilir, metin ve aria-invalid korunur, sessiz Salonum olmaz
    await page.locator("#guide-input").fill("Adı Muhafazakâr Muhsin Muhammet Mustafa, kesim ve fön");
    await tap("#apply-btn");
    await settled();
    const longCheck = await page.evaluate(() => ({
      val: document.getElementById("guide-input").value,
      invalid: document.getElementById("guide-input").getAttribute("aria-invalid"),
      empty: document.getElementById("salon-frame").dataset.empty,
      confirm: document.getElementById("confirm-line").textContent,
    }));
    if (longCheck.val !== "Adı Muhafazakâr Muhsin Muhammet Mustafa, kesim ve fön") fail(label, "B1 uzun ad hatasında girdi silindi");
    if (longCheck.invalid !== "true") fail(label, "B1 uzun ad hatasında aria-invalid yok");
    if (longCheck.empty !== "true") fail(label, "B1 uzun ad hatasında sessizce kuruldu");
    if (!/28/.test(longCheck.confirm)) fail(label, "B1 uzun ad hatası mesajı belirsiz: " + longCheck.confirm);
  }

  await tap("[data-example]");
  await check("b1-dolu", shots ? "03-b1-dolu" : null);
  const salonName = await page.locator("#salon-frame .salon-name").innerText();
  if (!/Defne/.test(salonName)) fail(label, "B1 salon adı yerleşmedi: " + salonName);
  if (await page.locator("[data-time]").count()) fail(label, "B1 doluda sahte saat duruyor");

  if (pathName === "dikkatli") {
    // 1.2 & 1.3: Değiştir ekranında düğme "Güncelle", hatalı girdide metin korunur, F17 çalışır
    await tap('[data-action="open-change"]');
    const changeLabel = await page.locator("#change-apply").innerText();
    if (changeLabel.trim() !== "Güncelle") fail(label, "Değiştir düğmesi Güncelle değil: " + changeLabel);
    await page.locator("#change-input").fill("asdkj qwe");
    await tap("#change-apply");
    await settled();
    const badChange = await page.evaluate(() => ({
      val: document.getElementById("change-input").value,
      invalid: document.getElementById("change-input").getAttribute("aria-invalid"),
      boxHidden: document.getElementById("change-box").hidden,
    }));
    if (badChange.val !== "asdkj qwe" || badChange.invalid !== "true" || badChange.boxHidden) {
      fail(label, "Değiştir hatasında girdi veya kutu korunmadı: " + JSON.stringify(badChange));
    }
    await page.locator("#change-input").fill("Boya ekle, çalışma saatleri 9-5 olsun");
    await tap("#change-apply");
    await settled();
    const f17 = await page.evaluate(() => ({
      services: [...document.querySelectorAll("#salon-app .svc")].map(n => n.textContent.trim()),
      confirm: document.getElementById("confirm-line").textContent,
    }));
    if (!f17.services.some(s => /Boya/.test(s))) fail(label, "F17 Boya eklenmedi");
    if (f17.services.some(s => /Çalışma|9 5/i.test(s))) fail(label, "F17 çalışma saati hizmet olarak eklendi: " + f17.services.join(", "));
    if (!/Çalışma saati/.test(f17.confirm)) fail(label, "F17 kapsam dışı mesajı eksik: " + f17.confirm);
    // Ekran görüntüsü tutarlılığı için Boya'yı çıkarıp 2 hizmete dön
    await tap('[data-action="open-change"]');
    await page.locator("#change-input").fill("Boyayı çıkar");
    await tap("#change-apply");
    await settled();
  }

  await tap("#primary-btn");
  await check("b2", shots ? "04-b2" : null);
  const b2Labels = await page.evaluate(() => ({
    tab: document.querySelector('[data-tab="book"]').textContent.trim(),
    go: document.querySelector(".salon-go").textContent.trim(),
  }));
  if (b2Labels.tab !== "Randevu al") fail(label, "sekme adı Randevu al değil: " + b2Labels.tab);
  if (b2Labels.go !== "Randevuyu al") fail(label, "onay düğmesi Randevuyu al değil: " + b2Labels.go);
  const b2Cover = await page.evaluate(() => {
    const go = document.querySelector(".salon-go");
    const input = document.querySelector(".salon-input");
    const body = document.querySelector(".salon-body");
    if (!go || !input || !body) return "Randevuyu al veya ad alanı yok";
    const a = go.getBoundingClientRect();
    const b = input.getBoundingClientRect();
    const clip = body.getBoundingClientRect();
    const visibleTop = Math.max(b.top, clip.top);
    const visibleBottom = Math.min(b.bottom, clip.bottom);
    const shown = visibleBottom - visibleTop > 8;
    const hit = shown && !(a.bottom <= visibleTop + 1 || a.top >= visibleBottom - 1 || a.right <= b.left || a.left >= b.right);
    if (hit) return "Randevuyu al ad alanını örtüyor";
    if (a.bottom > window.innerHeight + 1 || a.top < 0) return "Randevuyu al görünür alanda değil";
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
    fail(label, "pasif Randevuyu al kontrastı zayıf: " + JSON.stringify(b2Marks));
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
  // B-09: saat seçiminde aria-pressed + tik + kenarlık kalınlığı + kalın yazı
  const b2SlotMark = await page.evaluate(() => {
    const on = document.querySelector('.slot[data-time="14:00"]');
    const off = document.querySelector('.slot[data-time="11:00"]');
    return {
      onPressed: on ? on.getAttribute("aria-pressed") : "",
      offPressed: off ? off.getAttribute("aria-pressed") : "",
      onCheck: !!(on && on.querySelector(".choice-check svg")),
      onBorder: on ? parseFloat(getComputedStyle(on).borderTopWidth) : 0,
      offBorder: off ? parseFloat(getComputedStyle(off).borderTopWidth) : 0,
      onWeight: on ? Number(getComputedStyle(on).fontWeight) : 0,
      offWeight: off ? Number(getComputedStyle(off).fontWeight) : 0,
    };
  });
  if (b2SlotMark.onPressed !== "true" || b2SlotMark.offPressed !== "false" || !b2SlotMark.onCheck || !(b2SlotMark.onBorder > b2SlotMark.offBorder) || !(b2SlotMark.onWeight > b2SlotMark.offWeight)) {
    fail(label, "B-09 saat seçiminde aria-pressed veya renk dışı ipucu eksik: " + JSON.stringify(b2SlotMark));
  }
  if (pathName === "dikkatli") {
    // 1.6: özel ad yazınca Randevuyu al etkinleşir, seçili çip kalkar, odak korunur
    await page.locator(".salon-input").click();
    await page.locator(".salon-input").fill("Seda");
    const customOnly = await page.evaluate(() => ({
      disabled: document.querySelector(".salon-go").disabled,
      focused: document.activeElement === document.querySelector(".salon-input"),
      val: document.querySelector(".salon-input").value,
    }));
    if (customOnly.disabled || !customOnly.focused || customOnly.val !== "Seda") {
      fail(label, "1.6 özel adla Randevuyu al güncellenmedi: " + JSON.stringify(customOnly));
    }
    await tap('[data-name="Selin"]');
    // B-09: müşteri adı çipinde aria-pressed + tik
    const b2NameMark = await page.evaluate(() => {
      const on = document.querySelector('.name-chip[data-name="Selin"]');
      const off = document.querySelector('.name-chip[data-name="Kerem"]');
      return {
        onPressed: on ? on.getAttribute("aria-pressed") : "",
        offPressed: off ? off.getAttribute("aria-pressed") : "",
        onCheck: !!(on && on.querySelector(".choice-check svg")),
      };
    });
    if (b2NameMark.onPressed !== "true" || b2NameMark.offPressed !== "false" || !b2NameMark.onCheck) {
      fail(label, "B-09 ad çipinde aria-pressed veya tik eksik: " + JSON.stringify(b2NameMark));
    }
    await page.locator(".salon-input").click();
    await page.locator(".salon-input").fill("Merve");
    const chipCleared = await page.evaluate(() => {
      const selin = document.querySelector('.name-chip[data-name="Selin"]');
      return {
        onChips: document.querySelectorAll(".name-chip.is-on").length,
        selinPressed: selin ? selin.getAttribute("aria-pressed") : "",
        selinCheck: !!(selin && selin.querySelector(".choice-check")),
        disabled: document.querySelector(".salon-go").disabled,
        focused: document.activeElement === document.querySelector(".salon-input"),
      };
    });
    if (chipCleared.onChips !== 0 || chipCleared.selinPressed !== "false" || chipCleared.selinCheck || chipCleared.disabled || !chipCleared.focused) {
      fail(label, "1.6/B-09 çip sonrası özel ad yazınca çip durumu temizlenmedi: " + JSON.stringify(chipCleared));
    }
  }
  await tap('[data-name="Selin"]');
  await tap("[data-action=book]");
  await settled();
  await check("b2-alindi", shots ? "04b-b2-alindi" : null);
  await tap("#primary-btn");
  await check("b3", shots ? "05-b3" : null);
  const needPhone = await page.evaluate(() => {
    const appNode = document.getElementById("salon-app");
    const phone = document.getElementById("salon-frame");
    const title = document.getElementById("guide-title").textContent;
    const nameDup = document.getElementById("need-from");
    const primary = document.getElementById("primary-btn").textContent.trim();
    const secondary = document.querySelector('[data-action="open-need"]').textContent.trim();
    const rows = [...appNode.querySelectorAll(".book-row")].map(n => n.textContent.trim());
    const enabledNonTabs = [...appNode.querySelectorAll("button:not(:disabled), input:not(:disabled)")].filter(n => !n.closest(".salon-tabs"));
    return {
      phone: phone && !phone.hidden && phone.getBoundingClientRect().height > 120,
      preview: appNode.dataset.preview,
      enabledNonTabs: enabledNonTabs.length,
      title,
      dup: nameDup && !nameDup.closest("[hidden]") && nameDup.getBoundingClientRect().height > 0,
      primary,
      secondary,
      rows,
    };
  });
  if (!needPhone.phone) fail(label, "B3 ihtiyaç ekranında telefon yok");
  if (needPhone.preview !== "true" || needPhone.enabledNonTabs !== 0) fail(label, "B-03 B3 önizlemesinde etkin/tepkisiz kontrol var: " + JSON.stringify(needPhone));
  if (!/iptal/i.test(needPhone.title)) fail(label, "B3 isteği görünmüyor: " + needPhone.title);
  if (needPhone.dup) fail(label, "B3 kişi adı tekrar ediyor");
  if (needPhone.primary !== "İptali ekle") fail(label, "B3 ana düğmesi İptali ekle değil: " + needPhone.primary);
  if (needPhone.secondary !== "Kendin yaz") fail(label, "B3 ikincil düğmesi Kendin yaz değil: " + needPhone.secondary);
  if (!needPhone.rows.some(r => /15:30/.test(r) && /Ayşe/.test(r))) {
    fail(label, "2.1 B3 önizlemesinde Ayşe'nin 15:30 randevusu görünmüyor: " + needPhone.rows.join(" | "));
  }

  if (pathName === "dikkatli") {
    // 1.2: B3 Kendin yaz hatalı istekte metni korur ve örnek çipi gösterir
    await tap('[data-action="open-need"]');
    await page.locator("#need-input").fill("hava durumu olsun");
    await tap("#need-apply");
    await settled();
    const b3Bad = await page.evaluate(() => ({
      val: document.getElementById("need-input").value,
      invalid: document.getElementById("need-input").getAttribute("aria-invalid"),
      chips: [...document.querySelectorAll("#need-examples .example")].map(n => n.textContent.trim()),
    }));
    if (b3Bad.val !== "hava durumu olsun" || b3Bad.invalid !== "true" || !b3Bad.chips.length) {
      fail(label, "1.2 B3 hatalı istekte metin veya örnek çip eksik: " + JSON.stringify(b3Bad));
    }
    await tap("#need-examples .example");
    await settled();
    const tryPrimary = await page.locator("#primary-btn").innerText();
    if (tryPrimary.trim() !== "Müşterilere aç") fail(label, "deneme düğmesi Müşterilere aç değil: " + tryPrimary);

    await tap("[data-tab=mine]");
    // 1.7: iptal hata dokunuşundan sonra 1.5 sn içinde salon DOM'u yeniden çizilmez
    await tap("[data-cancel]");
    const noLateRedraw = await page.evaluate(() => new Promise(resolve => {
      const root = document.getElementById("salon-app");
      const firstCancel = root.querySelector("[data-cancel]");
      let count = 0;
      const obs = new MutationObserver(() => { count += 1; });
      obs.observe(root, { childList: true, subtree: true });
      setTimeout(() => {
        obs.disconnect();
        resolve({ count, sameNode: root.querySelector("[data-cancel]") === firstCancel });
      }, 1450);
    }));
    if (noLateRedraw.count !== 0 || !noLateRedraw.sameNode) {
      fail(label, "1.7 iptal hatası sonrası gecikmeli yeniden çizim oldu: " + JSON.stringify(noLateRedraw));
    }
    // 1.2: 4. giriş alanı (#fix-input) başarısız gönderimde metni ve aria-invalid'i korur
    // B-07: fixing durumunda ekranda aynı anda en fazla 1 sarı birincil düğme bulunur
    await page.locator("#fix-input").fill("hava durumu olsun");
    const fixingButtons = await page.evaluate(() => {
      const fixApply = document.getElementById("fix-apply");
      const primary = document.getElementById("primary-btn");
      const yellowBtns = [...document.querySelectorAll("button")].filter(n => {
        if (n.closest("[hidden]")) return false;
        const box = n.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(n).backgroundColor === "rgb(255, 218, 74)";
      });
      const actionBtns = [...document.querySelectorAll(".btn-action")].filter(n => {
        if (n.closest("[hidden]")) return false;
        const box = n.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      });
      return {
        fixDisabled: fixApply.disabled,
        fixPrimary: fixApply.hasAttribute("data-primary"),
        primaryIsOutline: primary.classList.contains("btn-outline"),
        primaryHasDataPrimary: primary.hasAttribute("data-primary"),
        yellowCount: yellowBtns.length,
        actionCount: actionBtns.length,
      };
    });
    if (fixingButtons.fixDisabled || !fixingButtons.fixPrimary || !fixingButtons.primaryIsOutline || fixingButtons.primaryHasDataPrimary || fixingButtons.yellowCount !== 1 || fixingButtons.actionCount !== 1) {
      fail(label, "B-07 fixing ekranında birden fazla sarı birincil düğme var: " + JSON.stringify(fixingButtons));
    }
    await tap("#fix-apply");
    await settled();
    const badFix = await page.evaluate(() => ({
      val: document.getElementById("fix-input").value,
      invalid: document.getElementById("fix-input").getAttribute("aria-invalid"),
      chips: document.querySelectorAll("#fix-examples .example").length,
    }));
    if (badFix.val !== "hava durumu olsun" || badFix.invalid !== "true" || !badFix.chips) {
      fail(label, "1.2 fix-input hatasında girdi veya örnek çip korunmadı: " + JSON.stringify(badFix));
    }
    await fixWith("Düğme bozuk");
    await tap("[data-cancel]");
    await tap("#primary-btn");
    await check("b4", shots ? "06-b4" : null);
    const b4Preview = await page.evaluate(() => {
      const appNode = document.getElementById("salon-app");
      const slots = [...appNode.querySelectorAll(".slot")];
      const go = appNode.querySelector(".salon-go");
      const body = appNode.querySelector(".salon-body");
      const goRect = go ? go.getBoundingClientRect() : null;
      const bodyRect = body ? body.getBoundingClientRect() : null;
      const lastSlot = slots[slots.length - 1];
      const lastSlotRect = lastSlot ? lastSlot.getBoundingClientRect() : null;
      const enabledNonTabs = [...appNode.querySelectorAll("button:not(:disabled), input:not(:disabled)")].filter(n => !n.closest(".salon-tabs"));
      return {
        primary: document.getElementById("primary-btn").textContent.trim(),
        preview: appNode.dataset.preview,
        hasStylist: !!appNode.querySelector(".stylist-grid"),
        hasSlots: slots.length,
        busySlots: slots.filter(n => n.classList.contains("is-busy") || /Dolu/.test(n.textContent)).length,
        slotTags: [...new Set(slots.map(n => n.tagName))],
        hasInput: !!appNode.querySelector(".salon-input"),
        hasNameGrid: !!appNode.querySelector(".name-grid"),
        enabledNonTabs: enabledNonTabs.length,
        goDisabled: go ? go.disabled : null,
        bodyHitsGo: !!(bodyRect && goRect && bodyRect.bottom > goRect.top + 1),
        allSlotsAboveGo: !!(lastSlotRect && goRect && lastSlotRect.bottom <= goRect.top + 1),
      };
    });
    if (b4Preview.primary !== "Kuaför seçimi ekle") fail(label, "B4 ana düğmesi Kuaför seçimi ekle değil: " + b4Preview.primary);
    if (b4Preview.hasStylist || b4Preview.hasSlots < 6) fail(label, "2.1 B4 önizlemesi kuaförsüz randevu formu değil: " + JSON.stringify(b4Preview));
    if (b4Preview.busySlots !== 0) fail(label, "B-02 B4 başlangıcında Dolu saat görünmemeli: " + JSON.stringify(b4Preview));
    if (b4Preview.preview !== "true" || b4Preview.enabledNonTabs !== 0 || !b4Preview.goDisabled || b4Preview.slotTags.join(",") !== "DIV") {
      fail(label, "B-03 B4 önizlemesinde etkin/tepkisiz kontrol var: " + JSON.stringify(b4Preview));
    }
    if (b4Preview.hasInput || b4Preview.hasNameGrid || b4Preview.bodyHitsGo || (height >= 800 && !b4Preview.allSlotsAboveGo)) {
      fail(label, "B-05 B4 önizlemesinde kesilme/binme var: " + JSON.stringify(b4Preview));
    }
    // B-03: B4 önizlemesinde sekmeler çalışır ve Randevularım sekmesinde İptal et pasiftir
    await tap('[data-tab="mine"]');
    const b4MinePreview = await page.evaluate(() => {
      const cancels = [...document.querySelectorAll("#salon-app .btn-cancel")];
      return {
        selected: document.querySelector('[data-tab="mine"]').getAttribute("aria-selected"),
        allCancelsDisabled: cancels.every(b => b.disabled),
        stillB4: document.getElementById("primary-btn").textContent.trim(),
      };
    });
    if (b4MinePreview.selected !== "true" || !b4MinePreview.allCancelsDisabled || b4MinePreview.stillB4 !== "Kuaför seçimi ekle") {
      fail(label, "B-03 B4 Randevularım önizlemesinde sekme veya pasif iptal bozuk: " + JSON.stringify(b4MinePreview));
    }
    await tap('[data-tab="book"]');

    await tap("#primary-btn");
    // B-02: Kuaför seçimi eklendikten hemen sonra (iptalden önce) hâlâ Dolu saat yok
    const b4TryInitialBusy = await page.evaluate(() =>
      [...document.querySelectorAll("#salon-app .slot")].filter(n => n.classList.contains("is-busy") || /Dolu/.test(n.textContent)).length
    );
    if (b4TryInitialBusy !== 0) fail(label, "B-02 B4 deneme başlangıcında Dolu saat görünmemeli: " + b4TryInitialBusy);
    // B-09: kuaför seçiminde aria-pressed + tik + kenarlık kalınlığı
    await tap('[data-stylist="Murat"]');
    const stylistMark = await page.evaluate(() => {
      const on = document.querySelector('.stylist[data-stylist="Murat"]');
      const off = document.querySelector('.stylist[data-stylist="Ece"]');
      return {
        onPressed: on ? on.getAttribute("aria-pressed") : "",
        offPressed: off ? off.getAttribute("aria-pressed") : "",
        onCheck: !!(on && on.querySelector(".choice-check svg")),
        onBorder: on ? parseFloat(getComputedStyle(on).borderTopWidth) : 0,
        offBorder: off ? parseFloat(getComputedStyle(off).borderTopWidth) : 0,
      };
    });
    if (stylistMark.onPressed !== "true" || stylistMark.offPressed !== "false" || !stylistMark.onCheck || !(stylistMark.onBorder > stylistMark.offBorder)) {
      fail(label, "B-09 kuaför seçiminde aria-pressed veya renk dışı ipucu eksik: " + JSON.stringify(stylistMark));
    }
    await book("14:00", "Kerem", "Murat");
    await tap("[data-tab=mine]");
    // 2.3: B4 randevu listesi saat sırasında (14:00 -> 15:30), tabular-nums ve sağda İptal et
    const agenda = await page.evaluate(() => {
      const times = [...document.querySelectorAll(".book-row .book-time")].map(n => n.textContent.trim());
      const timeNode = document.querySelector(".book-row .book-time");
      const cancelBtn = document.querySelector(".book-row .btn-cancel");
      const row = document.querySelector(".book-row");
      return {
        times,
        tabular: timeNode ? getComputedStyle(timeNode).fontVariantNumeric : "",
        cancelRight: cancelBtn && row ? cancelBtn.getBoundingClientRect().left > timeNode.getBoundingClientRect().right : false,
        cancelW: cancelBtn ? Math.round(cancelBtn.getBoundingClientRect().width) : 0,
        cancelH: cancelBtn ? Math.round(cancelBtn.getBoundingClientRect().height) : 0,
      };
    });
    if (agenda.times.length >= 2 && agenda.times[0] > agenda.times[1]) fail(label, "2.3 randevu listesi saat sırasında değil: " + agenda.times.join(", "));
    if (!/tabular-nums/.test(agenda.tabular)) fail(label, "2.3 saatlerde tabular-nums yok: " + agenda.tabular);
    if (!agenda.cancelRight || agenda.cancelW < 44 || agenda.cancelH < 44) fail(label, "2.3 İptal et sağda/44px değil: " + JSON.stringify(agenda));

    await tap("[data-cancel]");
    await tap("[data-tab=book]");
    const slot = await page.locator('[data-time="14:00"]').innerText();
    if (!/Dolu/.test(slot)) fail(label, "B4 iptal sonrası 14:00 Dolu kalmalıydı: " + slot);
    await fixWith("Saat boşalmıyor");
    await tap("#primary-btn");
    await check("b5", shots ? "07-b5" : null);
    const b5Start = await page.evaluate(() => {
      const appNode = document.getElementById("salon-app");
      const primary = document.getElementById("primary-btn").textContent.trim();
      const progress = Number(document.getElementById("progress").getAttribute("aria-valuenow"));
      const s1030 = appNode.querySelector('[data-time="10:30"]');
      const s1400 = appNode.querySelector('[data-time="14:00"]');
      const grid = appNode.querySelector(".slot-grid");
      const body = appNode.querySelector(".salon-body");
      const go = appNode.querySelector(".salon-go");
      const gridRect = grid ? grid.getBoundingClientRect() : null;
      const bodyRect = body ? body.getBoundingClientRect() : null;
      const goRect = go ? go.getBoundingClientRect() : null;
      const enabledNonTabs = [...appNode.querySelectorAll("button:not(:disabled), input:not(:disabled)")].filter(n => !n.closest(".salon-tabs"));
      return {
        primary,
        progress,
        preview: appNode.dataset.preview,
        t1030: s1030 ? s1030.textContent.trim() : "",
        busy1030: s1030 ? s1030.classList.contains("is-busy") : null,
        t1400: s1400 ? s1400.textContent.trim() : "",
        busy1400: s1400 ? s1400.classList.contains("is-busy") : null,
        slotsVisible: !!(gridRect && bodyRect && goRect && gridRect.bottom <= bodyRect.bottom + 2 && gridRect.bottom <= goRect.top + 1 && gridRect.top >= bodyRect.top - 2),
        hasInput: !!appNode.querySelector(".salon-input"),
        hasNameGrid: !!appNode.querySelector(".name-grid"),
        enabledNonTabs: enabledNonTabs.length,
        goDisabled: go ? go.disabled : null,
      };
    });
    if (b5Start.primary !== "Dolu saatleri kapat") fail(label, "B5 sarı düğmesi Dolu saatleri kapat değil: " + b5Start.primary);
    if (!(b5Start.progress < 100)) fail(label, "1.4 B5 ilerlemesi 100'den küçük olmalı: " + b5Start.progress);
    if (/Dolu/.test(b5Start.t1030) || b5Start.busy1030) fail(label, "KK(a) B5 başlangıcında 10:30 Dolu görünmemeli: " + b5Start.t1030);
    if (/Dolu/.test(b5Start.t1400) || b5Start.busy1400) fail(label, "KK(a) B5 başlangıcında 14:00 Dolu görünmemeli: " + b5Start.t1400);
    if (!b5Start.slotsVisible) fail(label, "2.1 ek / B-05 B5 saatleri Randevuyu al üstünde görünmüyor: " + JSON.stringify(b5Start));
    if (b5Start.preview !== "true" || b5Start.enabledNonTabs !== 0 || !b5Start.goDisabled) {
      fail(label, "B-03 B5 önizlemesinde etkin/tepkisiz kontrol var: " + JSON.stringify(b5Start));
    }
    if (b5Start.hasInput || b5Start.hasNameGrid) {
      fail(label, "B-05 B5 önizlemesinde ad alanı kesilme riski oluşturuyor: " + JSON.stringify(b5Start));
    }
    // 2.1: önizlemeye dokunmak bölümü ilerletmez
    await tap('[data-time="10:30"]');
    const stillB5Direct = await page.evaluate(() => document.getElementById("primary-btn").textContent.trim());
    if (stillB5Direct !== "Dolu saatleri kapat") fail(label, "2.1 B5 önizlemeye dokunmak bölümü ilerletti");

    await tap("#primary-btn");
    // KK(a), 2.1 ek & B-06: özellik eklendikten sonra 10:30 Dolu görünür, başarı mesajı hizalıdır ve kuaför seçimi erişilebilir kalır
    const b5Try = await page.evaluate(() => {
      const s1030 = document.querySelector('[data-time="10:30"]');
      const stylists = [...document.querySelectorAll("#salon-app [data-stylist]")].map(n => n.textContent.trim());
      return {
        t1030: s1030 ? s1030.textContent.trim() : "",
        busy1030: s1030 ? s1030.classList.contains("is-busy") : false,
        stylists,
        confirm: document.getElementById("confirm-line").textContent.trim(),
      };
    });
    if (!/Dolu/.test(b5Try.t1030) || !b5Try.busy1030) fail(label, "KK(a) özellik sonrası 10:30 Dolu olmalı: " + JSON.stringify(b5Try));
    if (b5Try.stylists.length < 2) fail(label, "2.1 ek B5 denemede kuaför seçimi erişilebilir değil: " + JSON.stringify(b5Try));
    if (b5Try.confirm !== "Dolu saatler kapalı.") fail(label, "B-06 B5 başarı mesajı hizalı değil: " + b5Try.confirm);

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
    const lockBtn = await page.locator("#primary-btn").innerText();
    if (lockBtn.trim() !== "Uygulamaya dön") fail(label, "kilit düğmesi Uygulamaya dön değil: " + lockBtn);
    // B-08: koyu kilit ekranında odak halkası yüksek kontrastlı ve görünür (#FFDA4A)
    await page.keyboard.press("Tab");
    const lockFocus = await page.evaluate(() => {
      const btn = document.getElementById("primary-btn");
      if (document.activeElement !== btn) btn.focus();
      const cs = getComputedStyle(btn);
      const drawerBg = getComputedStyle(document.getElementById("drawer")).backgroundColor;
      function parseRgb(val) {
        const m = String(val).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
      }
      function lum(rgb) {
        const c = rgb.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      }
      const oc = parseRgb(cs.outlineColor);
      const bg = parseRgb(drawerBg);
      const ratio = oc && bg ? (Math.max(lum(oc), lum(bg)) + 0.05) / (Math.min(lum(oc), lum(bg)) + 0.05) : 0;
      return {
        focusVisible: btn.matches(":focus-visible"),
        outlineColor: cs.outlineColor,
        outlineWidth: parseFloat(cs.outlineWidth),
        outlineStyle: cs.outlineStyle,
        drawerBg,
        ratio,
      };
    });
    if (!lockFocus.focusVisible || lockFocus.outlineColor !== "rgb(255, 218, 74)" || !(lockFocus.outlineWidth >= 2) || lockFocus.ratio < 3) {
      fail(label, "B-08 kilit ekranında odak halkası kontrastı/görünürlüğü yetersiz: " + JSON.stringify(lockFocus));
    }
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
  const finalReport = await page.evaluate(() => {
    const frame = document.getElementById("salon-frame");
    const screen = frame.querySelector(".phone-screen").getBoundingClientRect();
    const body = frame.querySelector(".share-body").getBoundingClientRect();
    const firstSvc = frame.querySelector(".share-services li");
    const progress = Number(document.getElementById("progress").getAttribute("aria-valuenow"));
    return {
      title: document.getElementById("guide-title").textContent.trim(),
      primary: document.getElementById("primary-btn").textContent.trim(),
      progress,
      text: frame.innerText,
      salonNameCount: (frame.innerText.match(/Defne/g) || []).length,
      firstSvcBorderTop: firstSvc ? getComputedStyle(firstSvc).borderTopWidth : "",
      hasHeadings: [...frame.querySelectorAll(".final-heading")].map(n => n.textContent.trim()),
      fillRatio: screen.height ? (body.bottom - screen.top) / screen.height : 0,
    };
  });
  if (finalReport.title !== "Uygulaman hazır.") fail(label, "final başlığı Uygulaman hazır. değil: " + finalReport.title);
  if (finalReport.primary !== "Uygulamayı aç") fail(label, "final düğmesi Uygulamayı aç değil: " + finalReport.primary);
  if (finalReport.progress !== 100) fail(label, "final ilerlemesi 100 değil: " + finalReport.progress);
  if (!/Defne/.test(finalReport.text)) fail(label, "final telefonunda salon adı yok");
  if (finalReport.salonNameCount !== 1) fail(label, "2.2 finalde salon adı tekrar ediyor: " + finalReport.salonNameCount);
  if (finalReport.firstSvcBorderTop !== "0px") fail(label, "KK(b) hizmetlerin üstünde boş çizgi var: " + finalReport.firstSvcBorderTop);
  if (!/Murat/.test(finalReport.text) || !/Ece/.test(finalReport.text)) fail(label, "KK(b) finalde kuaförler görünmüyor");
  if (!/Randevu iptali/.test(finalReport.text) || !/Kuaför seçimi/.test(finalReport.text) || !/Dolu saatler kapalı/.test(finalReport.text)) {
    fail(label, "KK(b) finalde eklenen özellikler eksik: " + finalReport.text);
  }
  if (finalReport.fillRatio < 0.65) fail(label, "KK(b) final telefonunun alt yarısı boş kalmış (doluluk " + finalReport.fillRatio.toFixed(2) + ")");
  if (await page.locator("#salon-frame .habits").count()) fail(label, "final telefonunda not listesi duruyor");
  if (/Önce kendi gözünle|Yeni özellikte eski işi|Kuralda kapananı/.test(finalReport.text)) fail(label, "final telefonunda salona ait olmayan not var");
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
  if (pathName === "dikkatli") {
    // 2.3: 24 karakterlik müşteri adı randevu listesinde yatay taşma yapmaz
    await tap('[data-stylist="Ece"]');
    await tap("[data-service]");
    await tap('[data-time="12:30"]');
    await page.locator(".salon-input").fill("Abdurrahman Şemseddinbey");
    await tap("[data-action=book]");
    await settled();
    await tap("[data-tab=mine]");
    await settled();
    const longCustomerOverflow = await page.evaluate(() => {
      const appNode = document.getElementById("salon-app");
      return document.documentElement.scrollWidth - window.innerWidth + Math.max(0, appNode.scrollWidth - appNode.clientWidth);
    });
    if (longCustomerOverflow > 0) fail(label, "2.3 24 karakterlik müşteri adı taştı: " + longCustomerOverflow + "px");
  }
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
    const shots = true;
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
