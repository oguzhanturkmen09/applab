"use strict";
// AppLab v7 Bölüm 1 bağımsız uçtan uca (E2E) doğrulama ve ekran görüntüsü aracı.
// Çalıştırma: node tests/e2e.js [cikti_dizini]
const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_PATH || "/usr/local/lib/pnpm/5/.pnpm/node_modules/playwright");

const root = path.join(__dirname, "..");
const outDir = path.resolve(process.argv[2] || path.join(root, "docs", "v7-ekranlar"));
const VIEWPORTS = [
  [390, 844],
  [360, 640],
];
const ALLOWED_LOCAL = new Set(["/", "/index.html", "/styles.css", "/app.js"]);

function serve() {
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
  };
  const server = http.createServer((req, res) => {
    const cleanUrl = decodeURIComponent(req.url.split("?")[0]);
    const filePath = path.join(root, cleanUrl === "/" ? "index.html" : cleanUrl);
    if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { "content-type": mime[path.extname(filePath)] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function findChromium() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    typeof pw.chromium.executablePath === "function" ? pw.chromium.executablePath() : "",
  ].filter(Boolean);
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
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

function shareMockScript(mode) {
  window.__shareLog = [];
  window.__shareBehavior = "ok";
  window.__clipBehavior = "ok";
  const shareFn = data => {
    window.__shareLog.push({ kind: "share", text: data && data.text });
    if (window.__shareBehavior === "abort") return Promise.reject(new DOMException("İptal", "AbortError"));
    if (window.__shareBehavior === "error") return Promise.reject(new Error("Paylaşım hatası"));
    return Promise.resolve();
  };
  const clipObj = {
    writeText(text) {
      window.__shareLog.push({ kind: "clipboard", text });
      if (window.__clipBehavior === "reject") return Promise.reject(new Error("izin yok"));
      return Promise.resolve();
    },
  };
  Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: mode.share ? shareFn : undefined });
  Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => (mode.clipboard ? clipObj : undefined) });
}

function blockStorageScript() {
  Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new Error("depolama engelli"); } });
  Object.defineProperty(window, "sessionStorage", { configurable: true, get() { throw new Error("depolama engelli"); } });
}

const failures = [];
const suiteResults = [];
const metrics = {
  shortestTaps: [],
  typicalTaps: [],
  maxTextInputsSeen: 0,
  customerTextInputsSeen: 0,
  deadEnds: 0,
  externalRequests: 0,
  consoleErrors: 0,
  coverGap390: null,
  coverGap360: null,
  coverContract: null,
  singleLine1400Dolu360: null,
  keyboardChecks: [],
  reducedMotion: null,
};

const norm = s => String(s || "").replace(/\u00a0/g, " ");

function recordFail(where, msg) {
  failures.push(`${where}: ${msg}`);
}

async function createSession(browser, base, [width, height], opts = {}) {
  const {
    reducedMotion = "reduce",
    shareMode = { share: false, clipboard: true },
    blockStorage = false,
  } = opts;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion,
  });
  await context.addInitScript(shareMockScript, shareMode);
  if (blockStorage) await context.addInitScript(blockStorageScript);

  const page = await context.newPage();
  const errors = [];
  const external = [];

  page.on("pageerror", err => errors.push("pageerror: " + String(err)));
  page.on("console", msg => {
    if (msg.type() === "error") errors.push("console.error: " + msg.text());
  });
  page.on("request", req => {
    const url = req.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    if (!url.startsWith(base)) {
      external.push(url);
      return;
    }
    const localPath = "/" + url.slice(base.length).split("?")[0];
    if (!ALLOWED_LOCAL.has(localPath)) external.push(url);
  });

  const settled = () => page.waitForSelector("#app:not([data-settling])", { state: "attached" });

  async function tap(selector) {
    await settled();
    const loc = page.locator(selector).first();
    if (!(await loc.count())) throw new Error("Öğe bulunamadı: " + selector);
    await loc.scrollIntoViewIfNeeded();
    await loc.click();
  }

  async function inspectScreen(label, screenTag, shotPath) {
    await settled();
    const rep = await page.evaluate(() => {
      function parseRgb(val) {
        const m = String(val).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
      }
      function lum(rgb) {
        const c = rgb.map(v => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      }
      function contrast(a, b) {
        if (!a || !b) return 21;
        const L1 = lum(a);
        const L2 = lum(b);
        return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      }
      function bgOf(node) {
        let cur = node;
        while (cur) {
          const cs = getComputedStyle(cur);
          const bg = parseRgb(cs.backgroundColor);
          if (bg && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && !/rgba\([^)]+,\s*0\)/.test(cs.backgroundColor)) {
            return bg;
          }
          cur = cur.parentElement;
        }
        return [244, 245, 247];
      }

      const docEl = document.documentElement;
      const appEl = document.getElementById("app");
      const screenId = appEl ? appEl.dataset.screen : "";
      const overflowX = docEl.scrollWidth - window.innerWidth;
      const shell = document.querySelector(".shell");
      const shellOverflowX = shell ? shell.scrollWidth - shell.clientWidth : 0;

      // Görünür etkileşimli hedefler >= 44x44 px
      const smallTargets = [];
      for (const el of document.querySelectorAll("button, input, textarea, a[href], [role='button'], [role='tab']")) {
        if (el.closest("[hidden]")) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.width < 43.9 || r.height < 43.9) {
          const txt = (el.textContent || el.getAttribute("aria-label") || el.id || el.tagName).trim().slice(0, 32);
          smallTargets.push(`${txt} (${r.width.toFixed(1)}×${r.height.toFixed(1)})`);
        }
      }

      // Görünür input'lar: yazı >= 16px, placeholder yok
      const visibleInputs = [...document.querySelectorAll("input, textarea")].filter(el => {
        if (el.closest("[hidden]")) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      const inputFontSizes = visibleInputs.map(el => parseFloat(getComputedStyle(el).fontSize));
      const inputPlaceholders = visibleInputs.filter(el => el.tagName === "INPUT" && el.hasAttribute("placeholder")).length;
      const customerInputs = [...document.querySelectorAll("#salon-app input")].length;

      // Kapak ölçümleri (Tur 2 Yön A: Vitrindeki Dükkan)
      let coverFit = null;
      if (screenId === "01") {
        const identity = document.querySelector("#cover .cover-identity");
        const art = document.querySelector("#cover .cover-art");
        const promise = document.querySelector("#cover .cover-promise");
        const startBtn = document.getElementById("start-btn");
        const ir = identity.getBoundingClientRect();
        const ar = art.getBoundingClientRect();
        const pr = promise.getBoundingClientRect();
        const br = startBtn.getBoundingClientRect();
        const logoToArt = Math.round((ar.top - ir.bottom) * 10) / 10;
        const artToPromise = Math.round((pr.top - ar.bottom) * 10) / 10;
        const promiseToBtn = Math.round((br.top - pr.bottom) * 10) / 10;
        coverFit = {
          scrollOverflowY: docEl.scrollHeight - window.innerHeight,
          btnBottom: Math.round(br.bottom * 10) / 10,
          innerHeight: window.innerHeight,
          logoToArt,
          artToPromise,
          promiseToBtn,
          maxGap: Math.max(logoToArt, artToPromise, promiseToBtn),
          promiseFontSize: parseFloat(getComputedStyle(promise).fontSize),
        };
      }

      // "14:00 Dolu" (veya herhangi bir .slot.is-busy) tek satır kontrolü
      const busySlots = [...document.querySelectorAll(".slot.is-busy")].filter(el => !el.closest("[hidden]") && el.getBoundingClientRect().height > 0).map(el => {
        const span = el.querySelector("span") || el;
        const range = document.createRange();
        range.selectNodeContents(span);
        const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
        const elRect = el.getBoundingClientRect();
        return {
          text: el.textContent.trim(),
          lineCount: rects.length,
          clipped: el.scrollWidth > el.clientWidth + 1,
          width: Math.round(elRect.width),
          height: Math.round(elRect.height),
        };
      });

      // İlerleme çubuğu ve adım etiketi
      const progEl = document.getElementById("progress");
      const progFill = document.getElementById("progress-fill");
      const stepLabel = document.getElementById("step-label");
      const progress = {
        pct: progEl ? Number(progEl.getAttribute("aria-valuenow")) : 0,
        fillWidth: progFill ? progFill.style.width : "",
        label: stepLabel ? stepLabel.textContent.trim() : "",
      };

      // Metin / yasak içerik / ikon / kontrast / deslop (KK 1 & KK 5)
      const bodyText = document.body.innerText || "";
      const forbiddenWords = bodyText.match(/\b(bug|QA|regresyon|deploy|veritabanı|prompt|log|vaka|API|backend|localStorage)\b/gi) || [];
      const forbiddenPlaceholders = bodyText.match(/(burada görünecek|Ücretsiz deneme|Yazma yükü yok|Yakında|Kendi cümlen|Salon adın burada)/gi) || [];
      const priceWords = bodyText.match(/(₺|\bTL\b|fiyat|ücret|satın al|abonelik)/gi) || [];
      const separatorChars = bodyText.match(/[·|]/g) || [];
      const techVersionLabels = bodyText.match(/\bv[123]\b/gi) || [];

      const yellowBtns = [...document.querySelectorAll("button")].filter(btn => {
        if (btn.closest("[hidden]")) return false;
        const r = btn.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(btn).backgroundColor === "rgb(255, 218, 74)";
      }).length;

      const symbolIds = [...document.querySelectorAll("svg symbol[id]")].map(s => s.id).sort();

      const titleNode = document.querySelector("#cover:not([hidden]) #cover-title, #stage:not([hidden]) #guide-title:not([hidden])");
      const titleContrast = titleNode ? contrast(parseRgb(getComputedStyle(titleNode).color), bgOf(titleNode)) : 21;

      // Dış sayfa dikey taşma ve alt çekmece kesilmesi kontrolü
      const docOverflowY = docEl.scrollHeight - window.innerHeight;
      const clippedDrawerBtns = [...document.querySelectorAll("#drawer button")].filter(btn => {
        if (btn.closest("[hidden]")) return false;
        const r = btn.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.bottom > window.innerHeight + 2;
      }).map(btn => `${btn.textContent.trim().slice(0, 24)} (bottom=${Math.round(btn.getBoundingClientRect().bottom)}/${window.innerHeight})`);

      return {
        screenId,
        overflowX,
        shellOverflowX,
        docOverflowY,
        clippedDrawerBtns,
        smallTargets,
        visibleTextInputs: visibleInputs.filter(el => el.tagName === "INPUT").length,
        inputFontSizes,
        inputPlaceholders,
        customerInputs,
        coverFit,
        busySlots,
        progress,
        forbiddenWords,
        forbiddenPlaceholders,
        priceWords,
        separatorChars,
        techVersionLabels,
        yellowBtns,
        symbolIds,
        titleContrast,
        bodyText,
      };
    });

    metrics.maxTextInputsSeen = Math.max(metrics.maxTextInputsSeen, rep.visibleTextInputs);
    metrics.customerTextInputsSeen += rep.customerInputs;

    if (rep.overflowX > 0 || rep.shellOverflowX > 0) {
      recordFail(label, `${screenTag}: yatay taşma (doc=${rep.overflowX}px, shell=${rep.shellOverflowX}px)`);
    }
    if (rep.clippedDrawerBtns && rep.clippedDrawerBtns.length) {
      recordFail(label, `${screenTag}: alt çekmece düğmesi ekrandan taşıyor/kesiliyor → ${rep.clippedDrawerBtns.join(", ")}`);
    }
    if (rep.smallTargets.length) {
      recordFail(label, `${screenTag}: 44×44 px altı hedef → ${rep.smallTargets.join(", ")}`);
    }
    if (rep.inputFontSizes.some(sz => sz < 16)) {
      recordFail(label, `${screenTag}: input yazı boyutu 16px altında → ${rep.inputFontSizes.join(", ")}`);
    }
    if (rep.inputPlaceholders > 0) {
      recordFail(label, `${screenTag}: giriş kutusunda yer tutucu (placeholder) var`);
    }
    if (rep.customerInputs > 0) {
      recordFail(label, `${screenTag}: müşteri adı için serbest metin kutusu var (${rep.customerInputs})`);
    }
    if (rep.forbiddenWords.length) {
      recordFail(label, `${screenTag}: yasak teknik terim → ${rep.forbiddenWords.join(", ")}`);
    }
    if (rep.forbiddenPlaceholders.length) {
      recordFail(label, `${screenTag}: yasak yer tutucu/ifade → ${rep.forbiddenPlaceholders.join(", ")}`);
    }
    if (rep.priceWords.length) {
      recordFail(label, `${screenTag}: fiyat/ücret ifadesi → ${rep.priceWords.join(", ")}`);
    }
    if (rep.separatorChars.length) {
      recordFail(label, `${screenTag}: KK 1 ihlali — görünür metinde · veya | bulundu (${rep.separatorChars.length})`);
    }
    if (rep.techVersionLabels.length) {
      recordFail(label, `${screenTag}: KK 5 ihlali — görünür metinde v1/v2/v3 bulundu (${rep.techVersionLabels.join(", ")})`);
    }
    if (rep.yellowBtns > 1) {
      recordFail(label, `${screenTag}: aynı anda ${rep.yellowBtns} sarı düğme var`);
    }
    if (rep.symbolIds.join(",") !== "icon-arrow,icon-check,icon-clock") {
      recordFail(label, `${screenTag}: izin dışı SVG sembolleri → ${rep.symbolIds.join(",")}`);
    }
    if (rep.titleContrast < 4.5) {
      recordFail(label, `${screenTag}: başlık kontrastı düşük (${rep.titleContrast.toFixed(2)})`);
    }

    if (rep.coverFit) {
      if (rep.coverFit.scrollOverflowY > 0 || rep.coverFit.btnBottom > rep.coverFit.innerHeight + 1) {
        recordFail(label, `${screenTag}: kapak tek ekrana sığmıyor (overflowY=${rep.coverFit.scrollOverflowY}, btnBottom=${rep.coverFit.btnBottom}/${rep.coverFit.innerHeight})`);
      }
      if (width === 390 && height === 844) {
        metrics.coverGap390 = {
          logoToArt: rep.coverFit.logoToArt,
          artToPromise: rep.coverFit.artToPromise,
          promiseToBtn: rep.coverFit.promiseToBtn,
          maxGap: rep.coverFit.maxGap,
        };
        if (rep.coverFit.maxGap > 48) {
          recordFail(label, `${screenTag}: 390×844 kapakta ardışık blok boşluğu > 48px (${JSON.stringify(metrics.coverGap390)})`);
        }
      }
      if (width === 360 && height === 640) {
        metrics.coverGap360 = {
          logoToArt: rep.coverFit.logoToArt,
          artToPromise: rep.coverFit.artToPromise,
          promiseToBtn: rep.coverFit.promiseToBtn,
          maxGap: rep.coverFit.maxGap,
        };
        if (rep.coverFit.maxGap > 48) {
          recordFail(label, `${screenTag}: 360×640 kapakta ardışık blok boşluğu > 48px (${JSON.stringify(metrics.coverGap360)})`);
        }
      }
    }

    for (const bs of rep.busySlots) {
      if (bs.text.includes("Dolu")) {
        if (width === 360 && (bs.text === "14:00 Dolu" || !metrics.singleLine1400Dolu360)) {
          metrics.singleLine1400Dolu360 = { text: bs.text, lines: bs.lineCount, clipped: bs.clipped, width: bs.width };
        }
        if (bs.lineCount > 1 || bs.clipped) {
          recordFail(label, `${screenTag}: "${bs.text}" tek satıra sığmıyor (satır=${bs.lineCount}, clipped=${bs.clipped})`);
        }
      }
    }

    if (shotPath) {
      await page.waitForFunction(() => document.getAnimations().every(a => {
        const t = a.effect && a.effect.getComputedTiming();
        return a.playState !== "running" || (t && t.iterations === Infinity);
      }));
      fs.mkdirSync(path.dirname(shotPath), { recursive: true });
      await page.screenshot({ path: shotPath });
    }

    return rep;
  }

  return {
    context,
    page,
    settled,
    tap,
    inspectScreen,
    finish(label) {
      metrics.consoleErrors += errors.length;
      metrics.externalRequests += external.length;
      if (errors.length) recordFail(label, "konsol/sayfa hatası → " + errors.join(" | "));
      if (external.length) recordFail(label, "harici ağ isteği → " + external.join(", "));
      return context.close();
    },
  };
}

// ---------------------------------------------------------------------------
// Senaryo 1: Tam 4 kural kombinasyonu + ilerleme değişimi + ekran görüntüleri + metrikler
// ---------------------------------------------------------------------------
async function runFullRuleCombo(browser, base, viewport, config) {
  const [w, h] = viewport;
  const sizeKey = `${w}x${h}`;
  const {
    conflictRule,
    cancelRule,
    salonName = "Defne",
    useQuickChip = true,
    extras = [],
    color = "adacayi",
    firstTime = "14:00",
    firstCustomer = "Selin",
    testCompare = true,
    keepCompareOpen = false,
    capturePrimarySet = false,
    captureAltSet = false,
    measureMetricKind = null, // "shortest" | "typical"
    shareMode = { share: false, clipboard: true },
    blockStorage = false,
  } = config;

  const label = `${sizeKey} [${conflictRule}+${cancelRule}${extras.length ? "+" + extras.join(",") : ""}${blockStorage ? "+noStorage" : ""}]`;
  const shot = name => (name ? path.join(outDir, sizeKey, name) : null);
  const sess = await createSession(browser, base, viewport, { shareMode, blockStorage });
  const { page, tap, settled, inspectScreen } = sess;

  let taps = 0;
  const progressLog = [];
  const trackProgress = (rep, tag) => {
    if (rep.screenId !== "01") {
      progressLog.push({ tag, screen: rep.screenId, pct: rep.progress.pct, label: rep.progress.label });
    }
  };

  try {
    await page.goto(base, { waitUntil: "load" });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForSelector("#cover:not([hidden])");

    // 01 Kapak
    const r01 = await inspectScreen(label, "01-kapak", capturePrimarySet ? shot("01-kapak.png") : null);
    if (!r01.bodyText.includes("Yapay zekâ kurar, sen müşteriyle tamamlarsın")) {
      recordFail(label, "01-kapak: vaat cümlesi görünmüyor");
    }
    if (/UYGULAMA KURMA OYUNU/i.test(r01.bodyText)) {
      recordFail(label, "01-kapak: kaldırılmış büyük harfli üst etiket hâlâ mevcut");
    }

    // 01 -> 02a
    await tap("#start-btn");
    taps += 1;
    await page.waitForSelector("#stage:not([hidden])");
    const r02a = await inspectScreen(label, "02a-kurulum-bos", capturePrimarySet ? shot("02a-kurulum-bos.png") : null);
    trackProgress(r02a, "02a");

    // 02a pasif durum doğrulaması
    const s02aCheck = await page.evaluate(() => ({
      phoneTitle: document.querySelector("#salon-app .salon-name")?.textContent.trim(),
      headTag: document.querySelector("#salon-app .head-tag")?.textContent.trim(),
      primaryDisabled: document.getElementById("primary-btn").disabled,
      reasonHidden: document.getElementById("reason-line").hidden,
      reasonText: document.getElementById("reason-line").textContent.trim(),
    }));
    if (s02aCheck.phoneTitle !== "Randevu Uygulaması" || s02aCheck.headTag !== "Sürüm 1") {
      recordFail(label, "02a: boş telefon başlığı/sürüm etiketi hatalı → " + JSON.stringify(s02aCheck));
    }
    if (!s02aCheck.primaryDisabled || s02aCheck.reasonHidden || !s02aCheck.reasonText) {
      recordFail(label, "02a: pasif düğme veya neden metni eksik → " + JSON.stringify(s02aCheck));
    }

    // 02a -> 02b
    const t0 = Date.now();
    if (useQuickChip) {
      await tap(`[data-quick-name="${salonName}"]`);
    } else {
      await page.locator("#salon-name-input").fill(salonName);
    }
    taps += 1;
    const updateMs = Date.now() - t0;
    if (updateMs > 240) {
      recordFail(label, `02b: canlı güncelleme 240ms aştı (${updateMs}ms)`);
    }

    for (const ex of extras) {
      const expectedLabel = ex === "boya" ? "Boya" : "Bakım";
      const chipBefore = await page.evaluate(id => {
        const b = document.querySelector(`[data-extra="${id}"]`);
        return b ? { text: b.textContent.trim(), pressed: b.getAttribute("aria-pressed"), selected: b.classList.contains("is-selected") } : null;
      }, ex);
      if (!chipBefore || chipBefore.text !== `+ ${expectedLabel}` || chipBefore.pressed !== "false" || chipBefore.selected) {
        recordFail(label, `02b: ek işlem çipi (${ex}) başlangıç metni/durumu hatalı → ${JSON.stringify(chipBefore)}`);
      }
      await tap(`[data-extra="${ex}"]`);
      taps += 1;
      const chipAfter = await page.evaluate(id => {
        const b = document.querySelector(`[data-extra="${id}"]`);
        const r = b ? b.getBoundingClientRect() : null;
        return b ? {
          text: b.textContent.trim(),
          pressed: b.getAttribute("aria-pressed"),
          selected: b.classList.contains("is-selected"),
          hasCheck: !!b.querySelector(".choice-check"),
          w: r ? r.width : 0,
          h: r ? r.height : 0,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        } : null;
      }, ex);
      if (!chipAfter || chipAfter.text !== expectedLabel || chipAfter.text.includes("+") || chipAfter.pressed !== "true" || !chipAfter.selected || !chipAfter.hasCheck || chipAfter.w < 43.9 || chipAfter.h < 43.9 || chipAfter.overflowX > 0) {
        recordFail(label, `02b: seçili ek işlem çipi (${ex}) hatalı → ${JSON.stringify(chipAfter)}`);
      }
    }
    if (color !== "adacayi") {
      await tap(`[data-color="${color}"]`);
      taps += 1;
    }

    const r02b = await inspectScreen(label, "02b-kurulum-dolu", capturePrimarySet ? shot("02b-kurulum-dolu.png") : null);
    trackProgress(r02b, "02b");

    const s02bCheck = await page.evaluate(() => ({
      phoneTitle: document.querySelector("#salon-app .salon-name")?.textContent.trim(),
      aiBand: document.getElementById("ai-band").textContent.trim(),
      primaryDisabled: document.getElementById("primary-btn").disabled,
    }));
    if (s02bCheck.phoneTitle !== salonName || !s02bCheck.aiBand.includes(salonName) || s02bCheck.primaryDisabled) {
      recordFail(label, "02b: salon adı/AI bandı/etkin düğme hatası → " + JSON.stringify(s02bCheck));
    }

    // 02b -> 03a
    await tap("#primary-btn");
    taps += 1;
    const r03a = await inspectScreen(label, "03a-ilk-musteri", capturePrimarySet ? shot("03a-ilk-musteri.png") : null);
    trackProgress(r03a, "03a");

    // 03a pasif durum kontrolü
    const s03aPassive = await page.evaluate(() => ({
      goDisabled: document.querySelector(".salon-go")?.disabled,
      hint: document.querySelector(".phone-hint")?.textContent.trim() || "",
    }));
    if (!s03aPassive.goDisabled || !s03aPassive.hint) {
      recordFail(label, "03a: pasif Randevuyu al veya üstündeki neden eksik");
    }

    // Saat + müşteri seçimi -> 03b
    await tap(`[data-pick-time="${firstTime}"]`);
    taps += 1;
    await tap(`[data-pick-customer="${firstCustomer}"]`);
    taps += 1;
    await tap('[data-action="submit-first"]');
    taps += 1;

    const r03b = await inspectScreen(label, "03b-ilk-musteri-alindi", capturePrimarySet ? shot("03b-ilk-musteri-alindi.png") : null);
    trackProgress(r03b, "03b");

    // V7-03 + KK 3 + KK 5: 03b telefonun içi boş kalmamalı, "kaydedildi" ekranda yalnız 1 kez geçmeli, Kaydedildi rozeti olmamalı
    const s03bCheck = await page.evaluate(() => {
      const frame = document.getElementById("salon-frame");
      const hasRow = !!frame.querySelector(".book-row");
      const hasNotice = !!frame.querySelector(".phone-notice.is-success");
      const hasNext = !!frame.querySelector(".phone-next-step");
      const hasSavedBadge = !!frame.querySelector(".book-saved-badge");
      const text = frame.innerText;
      return { hasRow, hasNotice, hasNext, hasSavedBadge, text };
    });
    const savedCount03b = (norm(r03b.bodyText).match(/kaydedildi/gi) || []).length;
    if (savedCount03b !== 1) {
      recordFail(label, `03b: KK 3 ihlali — "kaydedildi" ekranda tam 1 kez geçmeli (bulunan: ${savedCount03b})`);
    }
    if (s03bCheck.hasSavedBadge) {
      recordFail(label, "03b: KK 5 ihlali — Kaydedildi rozeti kaldırılmamış");
    }
    if (!s03bCheck.hasRow || !s03bCheck.hasNotice || !s03bCheck.hasNext || !s03bCheck.text.includes("Açık saatler")) {
      recordFail(label, "03b: telefon içi dolu değil veya açık saatler eksik");
    }

    // 03b -> 04a
    await tap("#primary-btn");
    taps += 1;
    const r04a = await inspectScreen(label, "04a-aksaklik-cakisma", capturePrimarySet ? shot("04a-aksaklik-cakisma.png") : null);
    trackProgress(r04a, "04a");
    if (!r04a.bodyText.includes("Hata yapmadın") || !r04a.bodyText.includes(firstTime) || !r04a.bodyText.includes(firstCustomer)) {
      recordFail(label, "04a: bildirim seçilen saat/müşteriyi veya suçlamayan metni içermiyor");
    }

    // 04a -> 04b
    await tap("#primary-btn");
    taps += 1;
    const r04b = await inspectScreen(label, "04b-kural-cakisma", capturePrimarySet ? shot("04b-kural-cakisma.png") : null);
    trackProgress(r04b, "04b");

    const s04bPassive = await page.evaluate(() => ({
      disabled: document.getElementById("primary-btn").disabled,
      reasonHidden: document.getElementById("reason-line").hidden,
    }));
    if (!s04bPassive.disabled || s04bPassive.reasonHidden) {
      recordFail(label, "04b: kural seçilmeden ana düğme pasif veya nedeni görünür değil");
    }

    // 04b -> 04c
    await tap(`[data-rule-conflict="${conflictRule}"]`);
    taps += 1;
    await tap("#primary-btn");
    taps += 1;

    const tag04c = conflictRule === "lock" ? "04c-kilit" : "04c-gizle";
    const shot04c = capturePrimarySet && conflictRule === "lock"
      ? shot("04c-dogrula-cakisma.png")
      : (captureAltSet && conflictRule === "hide" ? shot("04c-dogrula-cakisma-gizle.png") : null);
    const r04c = await inspectScreen(label, tag04c, shot04c);
    trackProgress(r04c, tag04c);

    // 04c rozet v2 + pasif düğme + slot doğrulaması
    const s04cCheck = await page.evaluate(ft => ({
      headTag: document.querySelector("#salon-app .head-tag")?.textContent.trim(),
      disabled: document.getElementById("primary-btn").disabled,
      reasonHidden: document.getElementById("reason-line").hidden,
      slots: [...document.querySelectorAll("#salon-app [data-verify-slot]")].map(n => n.textContent.trim()),
      hasFirstSlot: !!document.querySelector(`#salon-app [data-verify-slot="${ft}"]`),
    }), firstTime);
    if (s04cCheck.headTag !== "Sürüm 2" || !s04cCheck.disabled || s04cCheck.reasonHidden) {
      recordFail(label, `${tag04c}: Sürüm 2 etiketi veya pasif durum hatası → ` + JSON.stringify(s04cCheck));
    }
    if (conflictRule === "lock" && !s04cCheck.slots.some(t => t === `${firstTime} Dolu`)) {
      recordFail(label, `${tag04c}: "${firstTime} Dolu" görünmüyor`);
    }
    if (conflictRule === "hide" && s04cCheck.hasFirstSlot) {
      recordFail(label, `${tag04c}: gizle modunda ${firstTime} listeden kaldırılmamış`);
    }

    // 04c -> 04c2
    const verifySlotTarget = conflictRule === "lock" ? firstTime : (firstTime === "15:30" ? "17:00" : "15:30");
    await tap(`[data-verify-slot="${verifySlotTarget}"]`);
    taps += 1;

    const tag04c2 = conflictRule === "lock" ? "04c2-kilit" : "04c2-gizle";
    const shot04c2 = capturePrimarySet && conflictRule === "lock"
      ? shot("04c2-dogrula-cakisma-sonuc.png")
      : (captureAltSet && conflictRule === "hide" ? shot("04c2-dogrula-cakisma-sonuc-gizle.png") : null);
    const r04c2 = await inspectScreen(label, tag04c2, shot04c2);
    trackProgress(r04c2, tag04c2);

    // Kurala göre müşteri tepkisi doğrulaması
    if (conflictRule === "lock" && !r04c2.bodyText.includes("dolu görünüyordu")) {
      recordFail(label, `${tag04c2}: lock müşteri tepkisi eksik`);
    }
    if (conflictRule === "hide" && !r04c2.bodyText.includes("kapalı mısınız?")) {
      recordFail(label, `${tag04c2}: hide müşteri tepkisi eksik`);
    }

    // 04c2 kıyas aç/kapat testi
    if (testCompare) {
      const beforeCompare = await page.evaluate(() => ({
        btnText: document.getElementById("compare-btn").textContent.trim(),
        pressed: document.getElementById("compare-btn").getAttribute("aria-pressed"),
        slotCount: document.querySelectorAll("#salon-app [data-verify-slot]").length,
        title: document.getElementById("guide-title").textContent.trim(),
      }));
      const expectedInitBtn = conflictRule === "lock" ? "Gizleyince ne olurdu?" : "Kilitleyince ne olurdu?";
      if (beforeCompare.btnText !== expectedInitBtn || beforeCompare.pressed !== "false") {
        recordFail(label, `${tag04c2}: kıyas düğmesi başlangıç durumu hatalı → ` + JSON.stringify(beforeCompare));
      }

      // Kıyas AÇ
      await tap("#compare-btn");
      taps += 1;
      const tagKiyas = conflictRule === "lock" ? "04c2-kilit-kiyas" : "04c2-gizle-kiyas";
      const rKiyas = await inspectScreen(label, tagKiyas, null);
      const inCompare = await page.evaluate(() => ({
        btnText: document.getElementById("compare-btn").textContent.trim(),
        pressed: document.getElementById("compare-btn").getAttribute("aria-pressed"),
        slotCount: document.querySelectorAll("#salon-app [data-verify-slot]").length,
        title: document.getElementById("guide-title").textContent.trim(),
      }));
      const expectedReturnBtn = conflictRule === "lock" ? "Seçimine dön (Kilitle)" : "Seçimine dön (Gizle)";
      const expectedCompareSlots = conflictRule === "lock" ? 5 : 6;
      if (inCompare.pressed !== "true" || inCompare.btnText !== expectedReturnBtn || inCompare.slotCount !== expectedCompareSlots) {
        recordFail(label, `${tagKiyas}: kıyas görünümü hatalı → ` + JSON.stringify(inCompare));
      }
      if (conflictRule === "lock" && !rKiyas.bodyText.includes("kapalı mısınız?")) {
        recordFail(label, `${tagKiyas}: gizle kıyasında Zeynep tepkisi değişmedi`);
      }
      if (conflictRule === "hide" && !rKiyas.bodyText.includes("dolu görünüyordu")) {
        recordFail(label, `${tagKiyas}: kilitle kıyasında Zeynep tepkisi değişmedi`);
      }

      // Kıyas KAPAT (keepCompareOpen false ise)
      if (!keepCompareOpen) {
        await tap("#compare-btn");
        taps += 1;
        await settled();
        const afterCompare = await page.evaluate(() => ({
          btnText: document.getElementById("compare-btn").textContent.trim(),
          pressed: document.getElementById("compare-btn").getAttribute("aria-pressed"),
          slotCount: document.querySelectorAll("#salon-app [data-verify-slot]").length,
          title: document.getElementById("guide-title").textContent.trim(),
        }));
        if (afterCompare.pressed !== "false" || afterCompare.slotCount !== beforeCompare.slotCount || afterCompare.title !== beforeCompare.title) {
          recordFail(label, `${tag04c2}: kıyas kapatılınca gerçek seçime dönmedi → ` + JSON.stringify(afterCompare));
        }
      }
    }

    // 04c2 -> 05a
    await tap("#primary-btn");
    taps += 1;
    const r05a = await inspectScreen(label, "05a-aksaklik-iptal", capturePrimarySet ? shot("05a-aksaklik-iptal.png") : null);
    trackProgress(r05a, "05a");
    if (conflictRule === "lock" && !r05a.bodyText.includes("kilitledin")) {
      recordFail(label, "05a: lock seçimi sonrası metin uyumlu değil");
    }
    if (conflictRule === "hide" && !r05a.bodyText.includes("gizledin")) {
      recordFail(label, "05a: hide seçimi sonrası metin uyumlu değil (kıyas seçimi bozmuş olabilir)");
    }

    // 05a -> 05b
    await tap("#primary-btn");
    taps += 1;
    const r05b = await inspectScreen(label, "05b-kural-iptal", capturePrimarySet ? shot("05b-kural-iptal.png") : null);
    trackProgress(r05b, "05b");

    const s05bPassive = await page.evaluate(() => ({
      disabled: document.getElementById("primary-btn").disabled,
      reasonHidden: document.getElementById("reason-line").hidden,
    }));
    if (!s05bPassive.disabled || s05bPassive.reasonHidden) {
      recordFail(label, "05b: iptal kuralı seçilmeden düğme pasif/neden görünür değil");
    }

    // 05b -> 05c
    await tap(`[data-rule-cancel="${cancelRule}"]`);
    taps += 1;
    await tap("#primary-btn");
    taps += 1;

    const tag05c = cancelRule === "instant" ? "05c-tektik" : "05c-onayli";
    const r05c = await inspectScreen(label, tag05c, capturePrimarySet ? shot("05c-dogrula-iptal.png") : null);
    trackProgress(r05c, tag05c);

    // 05c rozet v3 + pasif
    const s05cCheck = await page.evaluate(() => ({
      headTag: document.querySelector("#salon-app .head-tag")?.textContent.trim(),
      disabled: document.getElementById("primary-btn").disabled,
      reasonHidden: document.getElementById("reason-line").hidden,
    }));
    if (s05cCheck.headTag !== "Sürüm 3" || !s05cCheck.disabled || s05cCheck.reasonHidden) {
      recordFail(label, `${tag05c}: Sürüm 3 etiketi veya pasif durum hatası`);
    }

    // 05c -> (05c1) -> 05c2
    await tap('[data-verify-cancel="ayse"]');
    taps += 1;

    if (cancelRule === "confirm") {
      const r05c1 = await inspectScreen(label, "05c1-onay", captureAltSet ? shot("05c1-dogrula-iptal-onay.png") : null);
      trackProgress(r05c1, "05c1");
      const s05c1Check = await page.evaluate(() => ({
        ayseBtn: document.querySelector('[data-verify-cancel="ayse"]')?.textContent.trim(),
        primaryDisabled: document.getElementById("primary-btn").disabled,
        reasonHidden: document.getElementById("reason-line").hidden,
      }));
      if (s05c1Check.ayseBtn !== "Onayla" || !s05c1Check.primaryDisabled || s05c1Check.reasonHidden) {
        recordFail(label, "05c1: onay düğmesi veya pasif durum hatalı → " + JSON.stringify(s05c1Check));
      }
      await tap('[data-verify-cancel="ayse"]');
      taps += 1;
    }

    const tag05c2 = cancelRule === "instant" ? "05c2-tektik" : "05c2-onayli";
    const shot05c2 = capturePrimarySet && cancelRule === "instant"
      ? shot("05c2-dogrula-iptal-sonuc.png")
      : (captureAltSet && cancelRule === "confirm" ? shot("05c2-dogrula-iptal-sonuc-onayli.png") : null);
    const r05c2 = await inspectScreen(label, tag05c2, shot05c2);
    trackProgress(r05c2, tag05c2);

    // V7-05: 05c2'de eski iptal/onayla yönergesi kalmamış olmalı
    const norm05c2 = norm(r05c2.bodyText);
    if (/İptal et'e dokun|İptal et düğmesine dokun|Onayla'ya dokun|Onayla'ya bas/i.test(norm05c2)) {
      recordFail(label, `${tag05c2}: sonuç ekranında tamamlanmış adımın eski yönergesi kaldı`);
    }
    if (cancelRule === "instant" && !/yanlış iptal/i.test(norm05c2)) {
      recordFail(label, `${tag05c2}: tek tık bedel metni eksik`);
    }
    if (cancelRule === "confirm" && !/yanlış iptali önledi/i.test(norm05c2)) {
      recordFail(label, `${tag05c2}: onaylı iptal bedel metni eksik`);
    }

    // 05c2'de "Randevu al" sekmesine geçip boşalan saatin gerçekten açıldığını doğrula (metrik sayımını etkilemeden yalnız testCompare koşularında)
    if (testCompare) {
      await tap('[data-tab="book"]');
      await settled();
      const cancelTimeExpected = firstTime === "15:30" ? "17:00" : "15:30";
      const reopenedCheck = await page.evaluate(ct => {
        const slots = [...document.querySelectorAll("#salon-app .slot")].map(n => ({
          text: n.textContent.trim(),
          on: n.classList.contains("is-on"),
          busy: n.classList.contains("is-busy"),
        }));
        const target = slots.find(s => s.text === ct);
        return { target, notice: document.querySelector("#salon-app .phone-notice")?.textContent.trim() || "" };
      }, cancelTimeExpected);
      if (!reopenedCheck.target || reopenedCheck.target.busy || !reopenedCheck.target.on) {
        recordFail(label, `${tag05c2}: Randevu al sekmesinde ${cancelTimeExpected} açık görünmüyor → ${JSON.stringify(reopenedCheck)}`);
      }
      await tap('[data-tab="mine"]');
      await settled();
    }

    // 05c2 -> 06 Final
    await tap("#primary-btn");
    taps += 1;
    const r06 = await inspectScreen(label, "06-final", capturePrimarySet ? shot("06-final.png") : null);
    trackProgress(r06, "06");

    // V7-06: final özeti ve alt bölüm kontrolü
    const s06Check = await page.evaluate(() => {
      const rules = [...document.querySelectorAll("#salon-frame .final-rules li")].map(n => n.textContent.trim());
      const takeaway = document.querySelector("#salon-frame .takeaway-box")?.textContent.trim() || "";
      const footerBtns = [...document.querySelectorAll("#drawer button")].filter(b => !b.closest("[hidden]") && b.getBoundingClientRect().height > 0);
      const rows = new Set(footerBtns.map(b => Math.round(b.getBoundingClientRect().top / 10)));
      return {
        headTag: document.querySelector("#salon-frame .head-tag")?.textContent.trim(),
        rules,
        takeaway,
        footerRows: rows.size,
        footerLabels: footerBtns.map(b => b.textContent.trim()),
      };
    });
    if (s06Check.headTag !== "Sürüm 3" || s06Check.rules.length !== 2 || !s06Check.takeaway.includes("Aklında kalsın")) {
      recordFail(label, "06-final: özet kartı eksik → " + JSON.stringify(s06Check));
    }
    if (s06Check.footerRows > 2) {
      recordFail(label, `06-final: alt çekmece 2 satırdan fazla (${s06Check.footerRows})`);
    }
    const expectedConflictSummary = conflictRule === "lock" ? "Dolu saatler kilitli" : "Dolu saatler gizli";
    const expectedCancelSummary = cancelRule === "instant" ? "Tek tıkla iptal" : "Onaylı iptal";
    if (!norm(s06Check.rules[0]).includes(expectedConflictSummary) || !norm(s06Check.rules[1]).includes(expectedCancelSummary)) {
      recordFail(label, `06-final: seçilen kurallar özetle eşleşmiyor → ${s06Check.rules.join(" | ")}`);
    }

    // Paylaşım düğmesi doğrulaması + düğme konumu sabitliği (06-final)
    const shareRectsBefore = await page.evaluate(() => {
      const boxOf = id => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top, left: r.left, width: r.width, height: r.height };
      };
      return {
        primary: boxOf("primary-btn"),
        share: boxOf("share-btn"),
        restart: boxOf("restart-btn"),
      };
    });
    await tap("#share-btn");
    await page.waitForTimeout(150);
    const shareCheck = await page.evaluate(() => {
      const boxOf = id => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top, left: r.left, width: r.width, height: r.height };
      };
      const shareBtn = document.getElementById("share-btn");
      return {
        log: window.__shareLog || [],
        status: document.getElementById("share-status")?.textContent.trim() || "",
        shareBtnText: shareBtn ? shareBtn.textContent.trim() : "",
        shareBtnCopied: shareBtn ? shareBtn.classList.contains("is-copied") : false,
        hasTextarea: !!document.querySelector("#share-feedback textarea"),
        textareaVal: document.querySelector("#share-feedback textarea")?.value || "",
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        overflowY: document.documentElement.scrollHeight - window.innerHeight,
        rects: {
          primary: boxOf("primary-btn"),
          share: boxOf("share-btn"),
          restart: boxOf("restart-btn"),
        },
      };
    });
    const sharedText = (shareCheck.log[0] && shareCheck.log[0].text) || shareCheck.textareaVal;
    if (!sharedText || !sharedText.includes(salonName)) {
      recordFail(label, "06-final: paylaşım metni çalışmadı veya salon adını içermiyor → " + JSON.stringify(shareCheck));
    }
    if (!shareMode.share && shareMode.clipboard) {
      if (shareCheck.shareBtnText !== "Kopyalandı" || !shareCheck.shareBtnCopied) {
        recordFail(label, "06-final: Paylaş sonrası düğme içi Kopyalandı geri bildirimi görünmüyor → " + JSON.stringify(shareCheck));
      }
    }
    for (const [key, sel] of [["primary", "#primary-btn"], ["share", "#share-btn"], ["restart", "#restart-btn"]]) {
      const before = shareRectsBefore[key];
      const after = shareCheck.rects[key];
      if (!before || !after || Math.abs(after.top - before.top) > 1 || Math.abs(after.left - before.left) > 1) {
        recordFail(label, `06-final: Paylaş sonrası ${sel} konumu kaydı → önce=${JSON.stringify(before)}, sonra=${JSON.stringify(after)}`);
      }
    }
    if (shareCheck.overflowX > 0 || shareCheck.overflowY > 0) {
      recordFail(label, `06-final: Paylaş sonrası taşma/kaydırma oluştu (x=${shareCheck.overflowX}, y=${shareCheck.overflowY})`);
    }

    // İlerleme çubuğu / adım etiketi her geçişte değişti mi? (V7-08)
    for (let i = 1; i < progressLog.length; i++) {
      const prev = progressLog[i - 1];
      const curr = progressLog[i];
      if (!(curr.pct > prev.pct) || curr.label === prev.label) {
        recordFail(label, `V7-08 ilerleme değişmedi: ${prev.tag}(${prev.pct}%, "${prev.label}") -> ${curr.tag}(${curr.pct}%, "${curr.label}")`);
      }
    }

    // Metrik kaydı
    if (measureMetricKind === "shortest") metrics.shortestTaps.push({ label, taps });
    if (measureMetricKind === "typical") metrics.typicalTaps.push({ label, taps });

    // 06 -> 06-free Serbest deneme (seçilen kurallar gerçekten çalışır)
    await tap("#primary-btn");
    const rFree = await inspectScreen(label, "06b-serbest-deneme", capturePrimarySet ? shot("06b-serbest-deneme.png") : null);

    // 06 -> 06-free ilerleme etiketi değişimi + KK 3: Sürüm 3 ekranda yalnız 1 kez görünür
    if (rFree.progress.label === r06.progress.label) {
      recordFail(label, "06 -> 06-free adım etiketi değişmedi");
    }
    const v3CountFree = (norm(rFree.bodyText).match(/Sürüm 3/g) || []).length;
    if (v3CountFree !== 1) {
      recordFail(label, `06b-serbest-deneme: KK 3 ihlali — "Sürüm 3" tam 1 kez geçmeli (bulunan: ${v3CountFree})`);
    }

    // Serbest denemede seçilen çakışma kuralı doğrulaması
    const freeSlotsBefore = await page.evaluate(ft => ({
      slots: [...document.querySelectorAll("#salon-app [data-free-time]")].map(n => n.textContent.trim()),
      hasFirst: !!document.querySelector(`#salon-app [data-free-time="${ft}"]`),
    }), firstTime);
    if (conflictRule === "lock") {
      if (!freeSlotsBefore.slots.includes(`${firstTime} Dolu`)) {
        recordFail(label, `06-free: lock modunda ${firstTime} Dolu görünmüyor`);
      }
      await tap(`[data-free-time="${firstTime}"]`);
      const busyNotice = await page.locator("#salon-app .phone-notice").innerText();
      if (!busyNotice.includes("dolu")) {
        recordFail(label, "06-free: lock modunda dolu saate dokununca uyarı çıkmadı");
      }
    } else {
      if (freeSlotsBefore.hasFirst || freeSlotsBefore.slots.length !== 5) {
        recordFail(label, `06-free: hide modunda ${firstTime} gizlenmemiş → ` + JSON.stringify(freeSlotsBefore));
      }
    }

    // Serbest denemede yeni randevu al + seçilen iptal kuralını dene
    const newFreeTime = firstTime === "11:00" ? "12:30" : "11:00";
    await tap(`[data-free-time="${newFreeTime}"]`);
    await tap('[data-free-customer="Deniz"]');
    await tap('[data-action="submit-free"]');
    await settled();

    const freeMineAfterBook = await page.evaluate(t => ({
      rows: [...document.querySelectorAll("#salon-app .book-row")].map(r => r.textContent.trim()),
      cancelBtns: [...document.querySelectorAll("#salon-app [data-free-cancel]")].map(b => ({
        id: b.dataset.freeCancel,
        row: b.closest(".book-row")?.textContent.trim() || "",
      })),
    }), newFreeTime);
    const targetCancel = freeMineAfterBook.cancelBtns.find(b => b.row.includes(newFreeTime) && b.row.includes("Deniz"));
    if (!targetCancel) {
      recordFail(label, "06-free: yeni alınan Deniz randevusu listede yok");
    } else {
      await tap(`[data-free-cancel="${targetCancel.id}"]`);
      if (cancelRule === "confirm") {
        await settled();
        const midBtn = await page.locator(`[data-free-cancel="${targetCancel.id}"]`).innerText();
        if (midBtn.trim() !== "Onayla") {
          recordFail(label, `06-free: confirm iptal ilk dokunuşta Onayla olmadı (${midBtn})`);
        }
        await tap(`[data-free-cancel="${targetCancel.id}"]`);
      }
      await settled();
      const stillThere = await page.locator(`[data-free-cancel="${targetCancel.id}"]`).count();
      if (stillThere !== 0) {
        recordFail(label, "06-free: iptal sonrası randevu silinmedi");
      }
    }

    // Özete dön -> Baştan oyna -> 01 -> 02a tam sıfırlama doğrulaması
    await tap("#primary-btn");
    await settled();
    await tap("#restart-btn");
    await page.waitForSelector("#cover:not([hidden])");
    await settled();

    await tap("#start-btn");
    await page.waitForSelector("#stage:not([hidden])");
    await settled();
    const afterRestart = await page.evaluate(() => ({
      screen: document.getElementById("app").dataset.screen,
      inputVal: document.getElementById("salon-name-input").value,
      salonColor: document.getElementById("salon-frame").dataset.salonColor,
      primaryDisabled: document.getElementById("primary-btn").disabled,
    }));
    if (afterRestart.screen !== "02a" || afterRestart.inputVal !== "" || afterRestart.salonColor !== "adacayi" || !afterRestart.primaryDisabled) {
      recordFail(label, "baştan oyna tam sıfırlamadı → " + JSON.stringify(afterRestart));
    }
  } finally {
    await sess.finish(label);
  }
}

// ---------------------------------------------------------------------------
// Senaryo 2: Zor durumlar (boş ad, >28 kar. ad, ç/ş/ğ adları, hızlı çift dokunma)
// ---------------------------------------------------------------------------
async function runStressCases(browser, base) {
  const label = "390x844 [zor-durumlar]";
  const sess = await createSession(browser, base, [390, 844], { shareMode: { share: false, clipboard: false } });
  const { page, tap, settled, inspectScreen } = sess;

  try {
    await page.goto(base, { waitUntil: "load" });
    await page.evaluate(() => document.fonts && document.fonts.ready);

    // Hızlı çift dokunma 1: kapakta art arda çift tıklama (01 -> 02a, ekran atlamamalı)
    await settled();
    await page.locator("#start-btn").dblclick();
    await settled();
    const afterCoverDbl = await page.evaluate(() => document.getElementById("app").dataset.screen);
    if (afterCoverDbl !== "02a") {
      recordFail(label, `kapak çift dokunma ekranı bozdu: ${afterCoverDbl}`);
    }

    // Ek işlem çipleri seçme / kaldırma döngüsü ("+ Boya" <-> "Boya", "+ Bakım" <-> "Bakım")
    for (const [id, name] of [["boya", "Boya"], ["bakim", "Bakım"]]) {
      await tap(`[data-extra="${id}"]`);
      const onState = await page.evaluate(ex => {
        const b = document.querySelector(`[data-extra="${ex}"]`);
        return { text: b.textContent.trim(), pressed: b.getAttribute("aria-pressed"), selected: b.classList.contains("is-selected"), hasCheck: !!b.querySelector(".choice-check") };
      }, id);
      if (onState.text !== name || onState.pressed !== "true" || !onState.selected || !onState.hasCheck) {
        recordFail(label, `02a: ${id} çipi seçili duruma geçmedi → ${JSON.stringify(onState)}`);
      }
      await tap(`[data-extra="${id}"]`);
      const offState = await page.evaluate(ex => {
        const b = document.querySelector(`[data-extra="${ex}"]`);
        return { text: b.textContent.trim(), pressed: b.getAttribute("aria-pressed"), selected: b.classList.contains("is-selected"), hasCheck: !!b.querySelector(".choice-check") };
      }, id);
      if (offState.text !== `+ ${name}` || offState.pressed !== "false" || offState.selected || offState.hasCheck) {
        recordFail(label, `02a: ${id} çipi seçim kaldırılınca "+ ${name}" durumuna dönmedi → ${JSON.stringify(offState)}`);
      }
    }

    // Boş ad -> pasif
    await page.locator("#salon-name-input").fill("   ");
    const emptyState = await page.evaluate(() => ({
      screen: document.getElementById("app").dataset.screen,
      disabled: document.getElementById("primary-btn").disabled,
      reason: document.getElementById("reason-line").textContent.trim(),
    }));
    if (emptyState.screen !== "02a" || !emptyState.disabled || !emptyState.reason) {
      recordFail(label, "boş ad pasif değil: " + JSON.stringify(emptyState));
    }

    // 1 karakter -> pasif + aria-invalid
    await page.locator("#salon-name-input").fill("Ç");
    const oneChar = await page.evaluate(() => ({
      screen: document.getElementById("app").dataset.screen,
      disabled: document.getElementById("primary-btn").disabled,
      invalid: document.getElementById("salon-name-input").getAttribute("aria-invalid"),
      reason: document.getElementById("reason-line").textContent.trim(),
    }));
    if (oneChar.screen !== "02a" || !oneChar.disabled || oneChar.invalid !== "true" || !/en az 2/i.test(oneChar.reason)) {
      recordFail(label, "1 karakter reddi hatalı: " + JSON.stringify(oneChar));
    }

    // >28 karakter çok uzun ad -> pasif + aria-invalid + metin korunur
    const longName = "Muhafazakâr Muhsin Muhammet Mustafa Saç Salonu";
    await page.locator("#salon-name-input").fill(longName);
    const tooLong = await page.evaluate(() => ({
      screen: document.getElementById("app").dataset.screen,
      val: document.getElementById("salon-name-input").value,
      disabled: document.getElementById("primary-btn").disabled,
      invalid: document.getElementById("salon-name-input").getAttribute("aria-invalid"),
      reason: document.getElementById("reason-line").textContent.trim(),
    }));
    if (tooLong.screen !== "02a" || tooLong.val !== longName || !tooLong.disabled || tooLong.invalid !== "true" || !/28/.test(tooLong.reason)) {
      recordFail(label, ">28 karakter kontrolü hatalı: " + JSON.stringify(tooLong));
    }
    await inspectScreen(label, "02a-uzun-ad-hatasi", null);

    // "ç/ş/ğ" ile biten adlar tek tek denenir ve "Bağ" ile tam akış oynanır
    for (const trName of ["Saç", "Güneş", "Kılıç", "Nehir", "Bağ"]) {
      await page.locator("#salon-name-input").fill(trName);
      const okState = await page.evaluate(() => ({
        screen: document.getElementById("app").dataset.screen,
        phoneName: document.querySelector("#salon-app .salon-name")?.textContent.trim(),
        aiBand: document.getElementById("ai-band").textContent.trim(),
        disabled: document.getElementById("primary-btn").disabled,
      }));
      if (okState.screen !== "02b" || okState.phoneName !== trName || !okState.aiBand.includes(trName) || okState.disabled) {
        recordFail(label, `ç/ş/ğ adı "${trName}" kabul edilmedi: ` + JSON.stringify(okState));
      }
      if (new RegExp(trName + "['’]").test(okState.aiBand)) {
        recordFail(label, `"${trName}" için AI bandında bozuk ek var: ${okState.aiBand}`);
      }
    }

    // "Bağ" ile devam et + 03b'de hızlı çift dokunma koruması (03b -> 04a'yı atlayıp 04b'ye geçmemeli!)
    await tap("#primary-btn");
    await tap('[data-pick-time="15:30"]');
    await tap('[data-pick-customer="Kerem"]');
    await tap('[data-action="submit-first"]');
    await settled();

    // Hızlı ardışık 2 tıklama (settle süresi dolmadan)
    await page.evaluate(() => {
      const btn = document.getElementById("primary-btn");
      btn.click();
      btn.click();
    });
    await settled();
    const afterRapid03b = await page.evaluate(() => document.getElementById("app").dataset.screen);
    if (afterRapid03b !== "04a") {
      recordFail(label, `hızlı çift dokunma 04a'yı atladı → ${afterRapid03b}`);
    }

    // 04a -> 04b -> hide -> 04c -> 04c2 -> 05a -> 05b -> confirm -> 05c
    await tap("#primary-btn");
    await tap('[data-rule-conflict="hide"]');
    await tap("#primary-btn");
    await tap('[data-verify-slot="14:00"]');
    await tap("#primary-btn");
    await tap("#primary-btn");
    await tap('[data-rule-cancel="confirm"]');
    await tap("#primary-btn");
    await settled();

    // 05c yanlış satır tıklanınca telefon içi uyarı aktifken alt ipucu gizlenir (KK 4 / MINOR-5)
    await tap('[data-verify-cancel="first"]');
    await settled();
    const wrongRowCheck = await page.evaluate(() => ({
      notice: document.querySelector("#salon-app .phone-notice")?.textContent.trim() || "",
      reasonHidden: document.getElementById("reason-line").hidden,
    }));
    if (!wrongRowCheck.notice.includes("Önce Ayşe satırını iptal et.") || !wrongRowCheck.reasonHidden) {
      recordFail(label, `05c yanlış satır uyarısı çift yönerge gösteriyor → ${JSON.stringify(wrongRowCheck)}`);
    }

    // Hızlı çift dokunma 3: 05c onaylı iptalde Ayşe düğmesine anında 2 kez tıklama 05c1'i ATLAMAMALI
    await page.evaluate(() => {
      const b1 = document.querySelector('[data-verify-cancel="ayse"]');
      if (b1) b1.click();
      const b2 = document.querySelector('[data-verify-cancel="ayse"]');
      if (b2) b2.click();
    });
    await settled();
    const afterRapidCancel = await page.evaluate(() => ({
      screen: document.getElementById("app").dataset.screen,
      ayseExists: !!document.querySelector('[data-verify-cancel="ayse"]'),
    }));
    if (afterRapidCancel.screen !== "05c1" || !afterRapidCancel.ayseExists) {
      recordFail(label, `onaylı iptalde hızlı çift dokunma 05c1 onay adımını atladı → ${JSON.stringify(afterRapidCancel)}`);
    }

    // Onayla -> 05c2 -> 06 -> elle kopyalama textarea paylaşım yedeği testi
    await tap('[data-verify-cancel="ayse"]');
    await tap("#primary-btn");
    await settled();
    await tap("#share-btn");
    await page.waitForTimeout(100);
    const manualShare = await page.evaluate(() => ({
      status: document.getElementById("share-status")?.textContent.trim() || "",
      textarea: document.querySelector("#share-feedback textarea")?.value || "",
    }));
    if (!manualShare.textarea.includes("Bağ için ")) {
      recordFail(label, "elle kopyalama paylaşım yedeği çalışmadı → " + JSON.stringify(manualShare));
    }
  } finally {
    await sess.finish(label);
  }
}

// ---------------------------------------------------------------------------
// Senaryo 3: Klavye açık viewport testi (390×464 ~%55 ve 390×400)
// ---------------------------------------------------------------------------
async function runKeyboardViewport(browser, base, [w, h]) {
  const label = `${w}x${h} [klavye-acik]`;
  const sess = await createSession(browser, base, [w, h]);
  const { page, tap, settled } = sess;

  try {
    await page.goto(base, { waitUntil: "load" });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await tap("#start-btn");
    await page.waitForSelector("#stage:not([hidden])");
    await settled();

    // Giriş kutusuna odaklan (gerçek klavye açık durumu)
    await page.locator("#salon-name-input").focus();
    await page.waitForTimeout(80);

    const kb = await page.evaluate(() => {
      const head = document.querySelector("#salon-app .salon-head");
      const input = document.getElementById("salon-name-input");
      const primary = document.getElementById("primary-btn");
      const appEl = document.getElementById("app");
      const hr = head ? head.getBoundingClientRect() : null;
      const ir = input ? input.getBoundingClientRect() : null;
      const pr = primary ? primary.getBoundingClientRect() : null;
      const overflowX = document.documentElement.scrollWidth - window.innerWidth;
      return {
        viewportH: window.innerHeight,
        keyboardAttr: appEl.dataset.keyboard || "",
        overflowX,
        head: hr ? { top: Math.round(hr.top), bottom: Math.round(hr.bottom), height: Math.round(hr.height), text: head.textContent.trim() } : null,
        input: ir ? { top: Math.round(ir.top), bottom: Math.round(ir.bottom), height: Math.round(ir.height) } : null,
        primary: pr ? { top: Math.round(pr.top), bottom: Math.round(pr.bottom), height: Math.round(pr.height) } : null,
        bodyHidden: getComputedStyle(document.querySelector("#salon-app .salon-body")).display === "none",
      };
    });

    // Ana düğme kaydırarak erişilebilir mi?
    await page.locator("#primary-btn").scrollIntoViewIfNeeded();
    const primaryAfterScroll = await page.evaluate(() => {
      const r = document.getElementById("primary-btn").getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), inView: r.top >= 0 && r.bottom <= window.innerHeight + 1 };
    });

    metrics.keyboardChecks.push({ size: `${w}x${h}`, kb, primaryAfterScroll });

    if (kb.overflowX > 0) recordFail(label, `yatay taşma: ${kb.overflowX}px`);
    if (!kb.head || kb.head.height < 24 || kb.head.top < 0 || kb.head.bottom > kb.viewportH + 1) {
      recordFail(label, "telefon üst şeridi görünür değil → " + JSON.stringify(kb.head));
    }
    if (!kb.input || kb.input.height < 44 || kb.input.top < 0 || kb.input.bottom > kb.viewportH + 1) {
      recordFail(label, "salon adı girişi görünür değil → " + JSON.stringify(kb.input));
    }
    if (!kb.primary || kb.primary.height < 44 || !primaryAfterScroll.inView) {
      recordFail(label, "ana düğme erişilebilir değil → " + JSON.stringify({ initial: kb.primary, afterScroll: primaryAfterScroll }));
    }

    // Yazınca canlı güncellenip ana düğme aktif oluyor mu?
    await page.locator("#salon-name-input").fill("Defne");
    const afterType = await page.evaluate(() => ({
      head: document.querySelector("#salon-app .salon-head")?.textContent.trim(),
      disabled: document.getElementById("primary-btn").disabled,
    }));
    if (!afterType.head.includes("Defne") || afterType.disabled) {
      recordFail(label, "klavye açıkken yazma canlı güncellemedi → " + JSON.stringify(afterType));
    }
  } finally {
    await sess.finish(label);
  }
}

// ---------------------------------------------------------------------------
// Senaryo 4: prefers-reduced-motion: reduce (120ms solma doğrulaması)
// ---------------------------------------------------------------------------
async function runReducedMotionCheck(browser, base) {
  const label = "390x844 [reduced-motion]";
  const sess = await createSession(browser, base, [390, 844], { reducedMotion: "reduce" });
  const { page, tap, settled } = sess;

  try {
    await page.goto(base, { waitUntil: "load" });
    await tap("#start-btn");
    await page.waitForSelector("#stage:not([hidden])");

    const frameMotion = await page.evaluate(() => {
      const frame = document.querySelector(".stage .salon-frame");
      const progSpan = document.querySelector(".progress span");
      const csF = getComputedStyle(frame);
      const csP = getComputedStyle(progSpan);
      return {
        frameAnimName: csF.animationName,
        frameAnimDur: csF.animationDuration,
        progTransDur: csP.transitionDuration,
      };
    });

    await tap('[data-quick-name="Defne"]');
    const nameMotion = await page.evaluate(() => {
      const el = document.querySelector(".salon-name.is-fresh");
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { animName: cs.animationName, animDur: cs.animationDuration };
    });

    await tap("#primary-btn");
    await tap('[data-pick-time="14:00"]');
    await tap('[data-pick-customer="Selin"]');
    await tap('[data-action="submit-first"]');
    await tap("#primary-btn");
    await page.waitForSelector("#feedback-card:not([hidden])");

    const noticeMotion = await page.evaluate(() => {
      const el = document.querySelector(".notice-system");
      const cs = getComputedStyle(el);
      return { animName: cs.animationName, animDur: cs.animationDuration };
    });

    metrics.reducedMotion = { frameMotion, nameMotion, noticeMotion };

    if (frameMotion.frameAnimName !== "fade-in" || frameMotion.frameAnimDur !== "0.12s") {
      recordFail(label, "salon-frame animasyonu 120ms fade-in değil → " + JSON.stringify(frameMotion));
    }
    if (frameMotion.progTransDur !== "0s") {
      recordFail(label, "progress transition kapatılmamış → " + frameMotion.progTransDur);
    }
    if (!nameMotion || nameMotion.animName !== "fade-in" || nameMotion.animDur !== "0.12s") {
      recordFail(label, "salon-name.is-fresh animasyonu 120ms fade-in değil → " + JSON.stringify(nameMotion));
    }
    if (noticeMotion.animName !== "fade-in" || noticeMotion.animDur !== "0.12s") {
      recordFail(label, "notice-system animasyonu 120ms fade-in değil → " + JSON.stringify(noticeMotion));
    }
  } finally {
    await sess.finish(label);
  }
}

// ---------------------------------------------------------------------------
// Senaryo 4b: Kapak (01) sözleşme testi (tek düğme, 02a geçişi, damga, reduced-motion)
// ---------------------------------------------------------------------------
async function runCoverContractCheck(browser, base) {
  const label = "390x844+360x640 [kapak-sozlesme]";
  const results = {};

  for (const vp of VIEWPORTS) {
    const [w, h] = vp;
    const sz = `${w}x${h}`;

    // 1) Normal hareket modunda kapak denetimi + 02a geçişi
    const sessAnim = await createSession(browser, base, vp, { reducedMotion: "no-preference" });
    try {
      await sessAnim.page.goto(base, { waitUntil: "load" });
      await sessAnim.page.evaluate(() => document.fonts && document.fonts.ready);
      await sessAnim.page.waitForSelector("#cover:not([hidden])");

      const animCheck = await sessAnim.page.evaluate(() => {
        const cover = document.getElementById("cover");
        const interactive = [...cover.querySelectorAll("button, a[href], input, select, textarea, [role='button'], [role='tab'], [tabindex='0']")]
          .filter(el => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
          });
        const btn = document.getElementById("start-btn");
        const br = btn.getBoundingClientRect();
        const stampText = cover.querySelector("#cover-stamp text")?.textContent.trim() || "";
        const shopText = cover.querySelector("#cover-salon-shop text")?.textContent.trim() || "";
        const l2 = cover.querySelector(".cover-art-svg .layer-v2");
        const l3 = cover.querySelector(".cover-art-svg .layer-v3");
        const dashedArcs = [...cover.querySelectorAll(".cover-art-svg path[stroke-dasharray]")].length;
        const sparkleEls = cover.querySelectorAll(".sparkle-v3").length;
        const fakeButtons = cover.querySelectorAll(".slot, .svc, .cover-badge, .eyebrow, .chip").length;
        return {
          interactiveIds: interactive.map(el => el.id || el.tagName),
          btnAction: btn.dataset.action,
          btnText: btn.textContent.trim(),
          btnSize: { w: Math.round(br.width), h: Math.round(br.height) },
          btnInViewport: br.top >= 0 && br.bottom <= window.innerHeight + 1,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          overflowY: document.documentElement.scrollHeight - window.innerHeight,
          stampText,
          shopText,
          dashedArcs,
          sparkleEls,
          fakeButtons,
          l2Anim: l2 ? getComputedStyle(l2).animationName : "",
          l3Anim: l3 ? getComputedStyle(l3).animationName : "",
        };
      });

      if (animCheck.interactiveIds.length !== 1 || animCheck.interactiveIds[0] !== "start-btn") {
        recordFail(label, `${sz}: kapakta tek etkileşimli öğe #start-btn olmalı → ${JSON.stringify(animCheck.interactiveIds)}`);
      }
      if (animCheck.btnAction !== "start" || animCheck.btnSize.w < 44 || animCheck.btnSize.h < 44 || !animCheck.btnInViewport) {
        recordFail(label, `${sz}: ana düğme dokunma alanı/görünürlüğü hatalı → ${JSON.stringify(animCheck)}`);
      }
      if (animCheck.overflowX > 0 || animCheck.overflowY > 0) {
        recordFail(label, `${sz}: kapakta taşma/kaydırma var (x=${animCheck.overflowX}, y=${animCheck.overflowY})`);
      }
      if (animCheck.fakeButtons > 0 || animCheck.dashedArcs > 0 || animCheck.sparkleEls > 0) {
        recordFail(label, `${sz}: sahte düğme/parıltı/yörünge artığı var → ${JSON.stringify(animCheck)}`);
      }
      if (!animCheck.stampText.includes("Defne") || /v\d/i.test(animCheck.stampText) || animCheck.stampText.includes("·")) {
        recordFail(label, `${sz}: damga metni kural dışı ("${animCheck.stampText}")`);
      }
      if (animCheck.shopText !== "DEFNE KUAFÖR") {
        recordFail(label, `${sz}: kapak dükkan tabelası sabit DEFNE KUAFÖR değil ("${animCheck.shopText}")`);
      }
      if (animCheck.l2Anim !== "cover-grow-v2" || animCheck.l3Anim !== "cover-grow-v3") {
        recordFail(label, `${sz}: normal modda sakin kapak döngüsü çalışmıyor → ${animCheck.l2Anim}, ${animCheck.l3Anim}`);
      }

      // Düğme -> 02a akış kontrolü
      await sessAnim.tap("#start-btn");
      await sessAnim.page.waitForSelector("#stage:not([hidden])");
      await sessAnim.settled();
      const afterStart = await sessAnim.page.evaluate(() => ({
        screen: document.getElementById("app").dataset.screen,
        coverHidden: document.getElementById("cover").hidden,
      }));
      if (afterStart.screen !== "02a" || !afterStart.coverHidden) {
        recordFail(label, `${sz}: #start-btn 02a ekranını açmadı → ${JSON.stringify(afterStart)}`);
      }

      // Kurulumda başka salon adı seçilse bile kapaktaki damga sabit Defne kalır
      await sessAnim.tap('[data-quick-name="Nehir"]');
      const stampAfterSetupName = await sessAnim.page.evaluate(() =>
        document.querySelector("#cover-stamp text")?.textContent.trim() || ""
      );
      if (!stampAfterSetupName.includes("Defne") || stampAfterSetupName.includes("Nehir")) {
        recordFail(label, `${sz}: kapak damgası oyuncunun seçtiği salon adına bağlanmış ("${stampAfterSetupName}")`);
      }

      results[sz] = { animCheck };
    } finally {
      await sessAnim.finish(`${label} ${sz} anim`);
    }

    // 2) prefers-reduced-motion: reduce altında sabit, eksiksiz kare kontrolü
    const sessRed = await createSession(browser, base, vp, { reducedMotion: "reduce" });
    try {
      await sessRed.page.goto(base, { waitUntil: "load" });
      await sessRed.page.evaluate(() => document.fonts && document.fonts.ready);
      await sessRed.page.waitForSelector("#cover:not([hidden])");

      const redCheck = await sessRed.page.evaluate(() => {
        const l2 = document.querySelector(".cover-art-svg .layer-v2");
        const l3 = document.querySelector(".cover-art-svg .layer-v3");
        const cs2 = getComputedStyle(l2);
        const cs3 = getComputedStyle(l3);
        return {
          l2: { anim: cs2.animationName, opacity: cs2.opacity, transform: cs2.transform },
          l3: { anim: cs3.animationName, opacity: cs3.opacity, transform: cs3.transform },
        };
      });

      if (redCheck.l2.anim !== "none" || redCheck.l2.opacity !== "1" || redCheck.l2.transform !== "none" ||
          redCheck.l3.anim !== "none" || redCheck.l3.opacity !== "1" || redCheck.l3.transform !== "none") {
        recordFail(label, `${sz}: reduced-motion altında kapak sabit tam kare değil → ${JSON.stringify(redCheck)}`);
      }
      results[sz].redCheck = redCheck;
    } finally {
      await sessRed.finish(`${label} ${sz} reduced-motion`);
    }
  }

  metrics.coverContract = results;
}

// ---------------------------------------------------------------------------
// Ana koşucu
// ---------------------------------------------------------------------------
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launchBrowser();

  async function runCase(name, fn) {
    const before = failures.length;
    try {
      await fn();
    } catch (err) {
      recordFail(name, "koşu yarıda kaldı → " + (err && err.message ? err.message.split("\n")[0] : String(err)));
    }
    const ok = failures.length === before;
    suiteResults.push({ name, ok });
    console.log(`${ok ? "ok  " : "HATA"} ${name}`);
  }

  // KK 2 statik kontrol: styles.css'te renkli border-left vurgusu = 0
  const cssSource = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const borderLeftMatches = cssSource.match(/border-left/gi) || [];
  if (borderLeftMatches.length > 0) {
    recordFail("styles.css", `KK 2 ihlali — styles.css içinde ${borderLeftMatches.length} adet border-left bulundu`);
  }

  try {
    for (const vp of VIEWPORTS) {
      const sz = `${vp[0]}x${vp[1]}`;
      // 1) lock + instant (ana 15 ekran görüntüsü + en kısa yol dokunuş ölçümü)
      await runCase(`${sz} lock+instant (en kısa yol + ana ekranlar)`, () =>
        runFullRuleCombo(browser, base, vp, {
          conflictRule: "lock",
          cancelRule: "instant",
          salonName: "Defne",
          useQuickChip: true,
          testCompare: false,
          capturePrimarySet: true,
          measureMetricKind: vp[0] === 390 ? "shortest" : null,
        })
      );

      // 2) hide + confirm (alternatif 4 ekran görüntüsü + kıyas aç/kapat + tipik yol)
      await runCase(`${sz} hide+confirm (kıyas + onaylı iptal + alt ekranlar)`, () =>
        runFullRuleCombo(browser, base, vp, {
          conflictRule: "hide",
          cancelRule: "confirm",
          salonName: "Defne",
          useQuickChip: true,
          testCompare: true,
          captureAltSet: true,
          measureMetricKind: vp[0] === 390 ? "typical" : null,
        })
      );

      // 3) lock + confirm (4 hizmet + renk + kıyas açıkken devam + tipik yol)
      await runCase(`${sz} lock+confirm (4 hizmet + renk + kıyas)`, () =>
        runFullRuleCombo(browser, base, vp, {
          conflictRule: "lock",
          cancelRule: "confirm",
          salonName: "Nehir",
          useQuickChip: true,
          extras: ["boya", "bakim"],
          color: "kiremit",
          firstTime: "15:30",
          firstCustomer: "Kerem",
          testCompare: true,
          keepCompareOpen: true,
          measureMetricKind: vp[0] === 390 ? "typical" : null,
          shareMode: { share: true, clipboard: true },
        })
      );

      // 4) hide + instant (depolama engelli + en kısa gizle yolu)
      await runCase(`${sz} hide+instant (depolama engelli)`, () =>
        runFullRuleCombo(browser, base, vp, {
          conflictRule: "hide",
          cancelRule: "instant",
          salonName: "Nehir",
          useQuickChip: true,
          testCompare: false,
          measureMetricKind: vp[0] === 390 ? "shortest" : null,
          blockStorage: true,
        })
      );
    }

    // 5) Zor durumlar (boş/1 kar/>28 kar ad, ç/ş/ğ adları, hızlı çift dokunma, manuel paylaşım)
    await runCase("390x844 zor durumlar (ad sınırları, ç/ş/ğ, hızlı çift dokunma)", () =>
      runStressCases(browser, base)
    );

    // 5b) 360x640 uç durum: tam 28 karakter salon adı + 4 hizmet
    await runCase("360x640 28 karakter salon adı + 4 hizmet taşma kontrolü", () =>
      runFullRuleCombo(browser, base, [360, 640], {
        conflictRule: "lock",
        cancelRule: "instant",
        salonName: "Defne Güzellik ve Saç Salonu",
        useQuickChip: false,
        extras: ["boya", "bakim"],
        color: "murdu",
        testCompare: false,
      })
    );

    // 6) Klavye açık viewport testleri (390x464 ~%55 ve 390x400)
    await runCase("390x464 klavye açık viewport (~%55)", () =>
      runKeyboardViewport(browser, base, [390, 464])
    );
    await runCase("390x400 klavye açık viewport (400px)", () =>
      runKeyboardViewport(browser, base, [390, 400])
    );

    // 7) prefers-reduced-motion: reduce (120ms solma)
    await runCase("390x844 prefers-reduced-motion (120ms solma)", () =>
      runReducedMotionCheck(browser, base)
    );

    // 8) Kapak (01) sözleşme testi (tek düğme, 02a geçişi, sabit damga, reduced-motion sabit kare)
    await runCase("390x844+360x640 kapak sözleşmesi (tek düğme, 02a, reduced-motion)", () =>
      runCoverContractCheck(browser, base)
    );
  } finally {
    await browser.close();
    server.close();
  }

  // Otomatik akış metrikleri ve E2E özet raporu
  const minShortest = metrics.shortestTaps.length ? Math.min(...metrics.shortestTaps.map(x => x.taps)) : null;
  const typVals = metrics.typicalTaps.map(x => x.taps);
  const typRange = typVals.length ? `${Math.min(...typVals)}-${Math.max(...typVals)}` : "n/a";
  const passedCount = suiteResults.filter(r => r.ok).length;
  const failedCount = suiteResults.length - passedCount;

  console.log("\n=== E2E Akış Metrikleri & Kapı Ölçümleri ===");
  console.log(`En kısa dokunuş (E2E)     : ${minShortest} (hedef <= 18) [${metrics.shortestTaps.map(x => `${x.taps}`).join(", ")}]`);
  console.log(`Tipik dokunuş (E2E)       : ${typRange} (hedef <= 22) [${metrics.typicalTaps.map(x => `${x.taps}`).join(", ")}]`);
  console.log(`Yazma alanı (maks görünür): ${metrics.maxTextInputsSeen} (müşteri metin kutusu=${metrics.customerTextInputsSeen}, hedef <= 1)`);
  console.log(`Çıkmaz sayısı             : ${metrics.deadEnds} (hedef = 0)`);
  console.log(`Harici ağ isteği          : ${metrics.externalRequests} (hedef = 0)`);
  console.log(`Konsol/sayfa hatası       : ${metrics.consoleErrors} (hedef = 0)`);
  console.log(`390×844 kapak boşlukları  : ${JSON.stringify(metrics.coverGap390)} (hedef maks <= 48px)`);
  console.log(`360×640 kapak boşlukları  : ${JSON.stringify(metrics.coverGap360)} (hedef maks <= 48px)`);
  console.log(`360×640 "14:00 Dolu"      : ${JSON.stringify(metrics.singleLine1400Dolu360)}`);
  console.log(`Klavye açık ölçümler      : ${JSON.stringify(metrics.keyboardChecks)}`);
  console.log(`Reduced-motion            : ${JSON.stringify(metrics.reducedMotion)}`);
  console.log(`Ekran görüntüleri         : ${path.relative(root, outDir)}`);

  if (failures.length) {
    console.error(`\n${passedCount}/${suiteResults.length} senaryo geçti, ${failedCount} senaryo kaldı (${failures.length} hata):\n- ` + failures.join("\n- "));
    process.exit(1);
  }
  console.log(`\nTüm E2E senaryoları geçti (${passedCount}/${suiteResults.length}).`);
})();
