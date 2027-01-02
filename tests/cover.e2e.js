"use strict";
// AppLab v7 Kapak A (Vitrindeki Dükkan) bağımsız E2E sözleşme testleri.
// Mevcut tests/e2e.js'te kapsanmayan ek kapak kontrollerini doğrular:
// - document.getAnimations() ile reduced-motion'da 0 çalışan animasyon + tam sabit kare
// - cursor:pointer sahte düğme yokluğu ve tek etkileşimli öğe (#start-btn >= 44x44)
// - Görsel SVG sınırları ve damga altı -> vaat üstü boşluğu (<= 48px)
// - Vaat cümlesi font boyutu (mockup'tan büyük: 390x844 > 18px, 360x640 > 15px)
// - Gömülü Bricolage ve Jakarta fontlarının tarayıcıda yüklenmesi
// - Deslop-ui kontrolleri (üst etiket, ✦/parıltı, kesik çizgili yörünge, damgada · ve sürüm dili yokluğu)
// - file:// ve http:// altında harici istek = 0 ve #start-btn -> 02a geçişi
// Çalıştırma: node tests/cover.e2e.js
const assert = require("assert");
const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_PATH || "/usr/local/lib/pnpm/5/.pnpm/node_modules/playwright");

const root = path.join(__dirname, "..");
const VIEWPORTS = [
  { width: 390, height: 844, minPromisePx: 18 },
  { width: 360, height: 640, minPromisePx: 15 },
];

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

(async () => {
  const server = await serve();
  const httpBase = `http://127.0.0.1:${server.address().port}/`;
  const fileUrl = `file://${path.join(root, "index.html")}`;
  const browser = await launchBrowser();

  let passed = 0;
  let failed = 0;
  const failures = [];

  async function runTest(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`ok  ${name}`);
    } catch (err) {
      failed++;
      const msg = err && err.message ? err.message : String(err);
      failures.push(`${name}: ${msg}`);
      console.error(`HATA ${name}\n  ${msg}`);
    }
  }

  try {
    // 1) file:// protokolünde harici istek = 0 ve gömülü fontlar yükleniyor
    await runTest("file:// yüklemesinde dış istek = 0 ve Bricolage + Jakarta yüklü", async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const external = [];
      const errors = [];
      page.on("request", req => {
        const u = req.url();
        if (!u.startsWith("file:") && !u.startsWith("data:")) external.push(u);
      });
      page.on("pageerror", e => errors.push(String(e)));
      page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });

      try {
        await page.goto(fileUrl, { waitUntil: "load" });
        await page.evaluate(() => document.fonts && document.fonts.ready);
        const fonts = await page.evaluate(() =>
          [...document.fonts].filter(f => f.status === "loaded").map(f => f.family.replace(/^["']|["']$/g, ""))
        );
        assert.deepStrictEqual(external, [], `harici istek bulundu: ${external.join(", ")}`);
        assert.deepStrictEqual(errors, [], `konsol/sayfa hatası: ${errors.join(" | ")}`);
        assert.ok(fonts.includes("Bricolage"), `Bricolage yüklenmedi: ${fonts.join(", ")}`);
        assert.ok(fonts.includes("Jakarta"), `Jakarta yüklenmedi: ${fonts.join(", ")}`);
      } finally {
        await ctx.close();
      }
    });

    for (const vp of VIEWPORTS) {
      const sz = `${vp.width}x${vp.height}`;

      // 2) Normal modda görsel ritim, vaat boyutu, tek düğme, sahte düğme yokluğu, deslop, 02a geçişi
      await runTest(`${sz} kapak düzen, görsel boşluklar (<=48px), vaat boyutu, tek düğme, deslop ve 02a`, async () => {
        const ctx = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          reducedMotion: "no-preference",
        });
        const page = await ctx.newPage();
        const external = [];
        const errors = [];
        page.on("request", req => {
          const u = req.url();
          if (!u.startsWith(httpBase) && !u.startsWith("data:") && !u.startsWith("file:")) external.push(u);
        });
        page.on("pageerror", e => errors.push(String(e)));
        page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });

        try {
          await page.goto(httpBase, { waitUntil: "load" });
          await page.evaluate(() => document.fonts && document.fonts.ready);
          await page.waitForSelector("#cover:not([hidden])");

          const rep = await page.evaluate(() => {
            const cover = document.getElementById("cover");
            const docEl = document.documentElement;
            const identity = cover.querySelector(".cover-identity");
            const svg = cover.querySelector(".cover-art-svg");
            const stamp = cover.querySelector("#cover-stamp");
            const promise = cover.querySelector(".cover-promise");
            const btn = document.getElementById("start-btn");

            const touchableSel = "button, a[href], input, select, textarea, [role='button'], [role='link'], [role='tab'], [tabindex]:not([tabindex='-1'])";
            const touchables = [...cover.querySelectorAll(touchableSel)].filter(el => {
              const cs = getComputedStyle(el);
              const r = el.getBoundingClientRect();
              return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
            }).map(el => ({
              id: el.id || el.tagName,
              w: el.getBoundingClientRect().width,
              h: el.getBoundingClientRect().height,
              top: el.getBoundingClientRect().top,
              bottom: el.getBoundingClientRect().bottom,
            }));

            const pointerNonButtons = [...cover.querySelectorAll("*")].filter(el => {
              if (el.tagName === "BUTTON" || el.closest("button")) return false;
              const cs = getComputedStyle(el);
              return cs.cursor === "pointer" || el.hasAttribute("onclick");
            }).length;

            const ir = identity.getBoundingClientRect();
            const sr = stamp.getBoundingClientRect();
            const pr = promise.getBoundingClientRect();
            const br = btn.getBoundingClientRect();
            const svgChildTops = [...svg.children].map(c => c.getBoundingClientRect().top);
            const visualSvgTop = Math.min(...svgChildTops);

            const stampText = stamp.querySelector("text")?.textContent.trim() || "";
            const coverText = cover.innerText || "";
            const coverHtml = cover.innerHTML || "";
            const dashedPaths = cover.querySelectorAll(".cover-art-svg path[stroke-dasharray]").length;
            const sparkleClasses = cover.querySelectorAll("[class*='sparkle'], [class*='star']").length;

            return {
              scrollWidth: docEl.scrollWidth,
              innerWidth: window.innerWidth,
              scrollHeight: docEl.scrollHeight,
              innerHeight: window.innerHeight,
              touchables,
              pointerNonButtons,
              logoToVisualArt: Math.round((visualSvgTop - ir.bottom) * 10) / 10,
              stampToPromise: Math.round((pr.top - sr.bottom) * 10) / 10,
              promiseToBtn: Math.round((br.top - pr.bottom) * 10) / 10,
              promiseFontSize: parseFloat(getComputedStyle(promise).fontSize),
              stampText,
              hasEyebrow: /UYGULAMA KURMA OYUNU/i.test(coverText),
              hasSparkleChar: coverText.includes("✦") || coverHtml.includes("✦") || coverHtml.includes("&#10022;"),
              sparkleClasses,
              dashedPaths,
              hasDotInStamp: stampText.includes("·"),
              hasVersionInStamp: /\bv\d+\b/i.test(stampText),
              loadedFonts: [...document.fonts].filter(f => f.status === "loaded").map(f => f.family.replace(/^["']|["']$/g, "")),
            };
          });

          assert.deepStrictEqual(external, [], `harici istek: ${external.join(", ")}`);
          assert.deepStrictEqual(errors, [], `konsol/sayfa hatası: ${errors.join(" | ")}`);
          assert.strictEqual(rep.scrollWidth, rep.innerWidth, `yatay taşma: ${rep.scrollWidth} !== ${rep.innerWidth}`);
          assert.strictEqual(rep.scrollHeight, rep.innerHeight, `dikey taşma: ${rep.scrollHeight} !== ${rep.innerHeight}`);

          assert.strictEqual(rep.touchables.length, 1, `kapakta tek etkileşimli öğe olmalı: ${JSON.stringify(rep.touchables)}`);
          assert.strictEqual(rep.touchables[0].id, "start-btn");
          assert.ok(rep.touchables[0].w >= 44 && rep.touchables[0].h >= 44, `ana düğme < 44x44: ${JSON.stringify(rep.touchables[0])}`);
          assert.ok(rep.touchables[0].top >= 0 && rep.touchables[0].bottom <= rep.innerHeight + 1, "ana düğme ilk ekranda görünmeli");
          assert.strictEqual(rep.pointerNonButtons, 0, "düğme dışı cursor:pointer öğe bulunmamalı");

          assert.ok(rep.logoToVisualArt <= 48, `logo -> illüstrasyon > 48px (${rep.logoToVisualArt}px)`);
          assert.ok(rep.stampToPromise <= 48, `damga -> vaat > 48px (${rep.stampToPromise}px)`);
          assert.ok(rep.promiseToBtn <= 48, `vaat -> düğme > 48px (${rep.promiseToBtn}px)`);
          assert.ok(rep.promiseFontSize > vp.minPromisePx, `vaat fontu mockup (${vp.minPromisePx}px) üstünde olmalı: ${rep.promiseFontSize}px`);

          assert.strictEqual(rep.hasEyebrow, false, "büyük harfli üst etiket olmamalı");
          assert.strictEqual(rep.hasSparkleChar, false, "✦ parıltı karakteri olmamalı");
          assert.strictEqual(rep.sparkleClasses, 0, "sparkle/star sınıfı olmamalı");
          assert.strictEqual(rep.dashedPaths, 0, "kesik çizgili yörünge yolu olmamalı");
          assert.strictEqual(rep.hasDotInStamp, false, `damgada · olmamalı: ${rep.stampText}`);
          assert.strictEqual(rep.hasVersionInStamp, false, `damgada sürüm dili olmamalı: ${rep.stampText}`);
          assert.ok(rep.stampText.includes("Defne"), `damga sabit Defne içermeli: ${rep.stampText}`);
          assert.ok(rep.loadedFonts.includes("Bricolage") && rep.loadedFonts.includes("Jakarta"), "Bricolage ve Jakarta yüklü olmalı");

          await page.waitForSelector("#app:not([data-settling])", { state: "attached" });
          await page.locator("#start-btn").click();
          await page.waitForSelector("#stage:not([hidden])");
          const screenAfter = await page.evaluate(() => document.getElementById("app").dataset.screen);
          assert.strictEqual(screenAfter, "02a", `ana düğme 02a açmadı: ${screenAfter}`);
        } finally {
          await ctx.close();
        }
      });

      // 3) prefers-reduced-motion: reduce altında 0 çalışan animasyon ve anlamlı sabit kare
      await runTest(`${sz} prefers-reduced-motion: reduce altında 0 animasyon ve eksiksiz sabit kare`, async () => {
        const ctx = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          reducedMotion: "reduce",
        });
        const page = await ctx.newPage();

        try {
          await page.goto(httpBase, { waitUntil: "load" });
          await page.evaluate(() => document.fonts && document.fonts.ready);
          await page.waitForSelector("#cover:not([hidden])");
          await page.waitForTimeout(100);

          const red = await page.evaluate(() => {
            const cover = document.getElementById("cover");
            const activeCoverAnims = document.getAnimations().filter(a => {
              const t = a.effect && a.effect.target;
              return t && t.closest && t.closest("#cover") && a.playState === "running";
            }).length;
            const cssAnimatedNodes = [...cover.querySelectorAll("*")].filter(el => {
              const name = getComputedStyle(el).animationName;
              return name && name !== "none";
            }).length;
            const layers = [".layer-v1", ".layer-v2", ".layer-v3"].map(sel => {
              const el = cover.querySelector(sel);
              const cs = el ? getComputedStyle(el) : null;
              return { sel, exists: !!el, opacity: cs ? cs.opacity : null, transform: cs ? cs.transform : null };
            });
            const shopRect = cover.querySelector("#cover-salon-shop").getBoundingClientRect();
            const stampRect = cover.querySelector("#cover-stamp").getBoundingClientRect();
            return {
              activeCoverAnims,
              cssAnimatedNodes,
              layers,
              shopVisible: shopRect.width > 0 && shopRect.height > 0,
              stampVisible: stampRect.width > 0 && stampRect.height > 0,
            };
          });

          assert.strictEqual(red.activeCoverAnims, 0, `reduced-motion'da çalışan animasyon var: ${red.activeCoverAnims}`);
          assert.strictEqual(red.cssAnimatedNodes, 0, `reduced-motion'da animationName!=none düğüm var: ${red.cssAnimatedNodes}`);
          for (const l of red.layers) {
            assert.strictEqual(l.exists, true, `${l.sel} bulunamadı`);
            assert.strictEqual(l.opacity, "1", `${l.sel} opacity 1 değil: ${l.opacity}`);
            assert.strictEqual(l.transform, "none", `${l.sel} transform none değil: ${l.transform}`);
          }
          assert.ok(red.shopVisible && red.stampVisible, "sabit karede dükkan ve damga görünür olmalı");
        } finally {
          await ctx.close();
        }
      });
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failed > 0) {
    console.error(`\n${passed}/${passed + failed} test geçti, ${failed} test kaldı:\n- ${failures.join("\n- ")}`);
    process.exit(1);
  }
  console.log(`\nTüm bağımsız kapak E2E testleri geçti (${passed}/${passed}).`);
})();
