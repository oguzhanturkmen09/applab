"use strict";
// AppLab mobil ve çoklu ekran genişliği düzen ihlal E2E testi.
// Kullanım: node tests/mobile.e2e.js [ekran_goruntusu_dizini]
//
// Ölçülen genel düzen ihlalleri (geçiş animasyonu ve data-settling bittikten sonra):
//   a) Kardeş / aynı kapsam görünür metin, düğme, satır veya kutuların kesişmesi (> 2px her iki eksende; ata-torun hariç)
//   b) Yatay taşma (belge veya görünür kapsayıcılarda scrollWidth > clientWidth)
//   c) overflow: hidden / clip atan yüzünden kırpılan içerik (overflow: auto / scroll kaydırılabilir alanlar hariç)
//   d) Dikey taşma (telefon önizlemesi .phone / .phone-screen içindeki görünür kutuların telefon çerçevesi dışına taşması)

const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require(process.env.PLAYWRIGHT_PATH || "/usr/local/lib/pnpm/5/.pnpm/node_modules/playwright");

const root = path.join(__dirname, "..");
const screenshotDir = process.argv[2] ? path.resolve(process.argv[2]) : null;

const VIEWPORTS = [
  { key: "390x844", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
  { key: "360x780", width: 360, height: 780, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
  { key: "768x1024", width: 768, height: 1024, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  { key: "1280x800", width: 1280, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];

// Tüm v1/v2/v3 kural kombinasyonları (lock/hide × instant/confirm) + 02b ek hizmet (+ Boya, + Bakım) durumları
const BRANCHES = [
  {
    id: "lock+instant",
    conflictRule: "lock",
    cancelRule: "instant",
    salonName: "Defne",
    useQuickChip: true,
    extras: [],
    color: "adacayi",
    firstTime: "14:00",
    firstCustomer: "Selin",
    checkSecondaryTabs: true,
    capture02b: false,
  },
  {
    id: "lock+confirm+ek-hizmet",
    conflictRule: "lock",
    cancelRule: "confirm",
    salonName: "Defne Kuaför",
    useQuickChip: false,
    extras: ["boya", "bakim"],
    color: "gece",
    firstTime: "14:00",
    firstCustomer: "Selin",
    checkSecondaryTabs: false,
    capture02b: true,
  },
  {
    id: "hide+instant",
    conflictRule: "hide",
    cancelRule: "instant",
    salonName: "Nehir",
    useQuickChip: true,
    extras: [],
    color: "kiremit",
    firstTime: "15:30",
    firstCustomer: "Kerem",
    checkSecondaryTabs: false,
    capture02b: false,
  },
  {
    id: "hide+confirm+ek-hizmet",
    conflictRule: "hide",
    cancelRule: "confirm",
    salonName: "Defne",
    useQuickChip: true,
    extras: ["boya", "bakim"],
    color: "adacayi",
    firstTime: "15:30",
    firstCustomer: "Deniz",
    checkSecondaryTabs: false,
    capture02b: false,
  },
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

// Tarayıcı içinde çalışan genel düzen ihlali denetçisi (ekrana özel kural içermez)
function runLayoutAuditInPage() {
  const OVERLAP_TOL = 2; // her iki eksende > 2px anlamlı kesişim
  const CLIP_TOL = 2;    // kırpma / çerçeve taşması eşiği (px)
  const SCROLL_TOL = 1;  // alt-piksel yuvarlama payı (px)

  const INLINE_ONLY_TAGS = new Set(["SPAN", "SVG", "EM", "STRONG", "SMALL", "B", "I", "U", "MARK", "BR", "WBR"]);
  const CONTROL_MEDIA_TAGS = new Set(["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A", "IMG", "SVG", "FIGURE"]);

  function isSvgInternal(el) {
    return el instanceof SVGElement && el.tagName.toLowerCase() !== "svg";
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isSvgInternal(el)) return false;
    if (el.classList && el.classList.contains("icon-sprite")) return false;
    if (el.closest("[hidden]")) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0.5 && r.height > 0.5;
  }

  function hasDirectText(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue.trim().length > 0) return true;
    }
    return false;
  }

  function hasVisualBoxDecoration(cs) {
    const bg = cs.backgroundColor;
    const hasBg = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && !/rgba\([^)]+,\s*0\s*\)/.test(bg);
    const hasBorder = (
      (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none") ||
      (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== "none") ||
      (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== "none") ||
      (parseFloat(cs.borderRightWidth) > 0 && cs.borderRightStyle !== "none")
    );
    return hasBg || hasBorder;
  }

  // Yalnız inline/span/svg torunları içeren, kendi kenarlığı/arka planı veya li rolü olan tek satır/kart kutusu mu?
  function isStyledLeafRow(el) {
    if (el instanceof SVGElement) return false;
    const tag = el.tagName.toUpperCase();
    if (CONTROL_MEDIA_TAGS.has(tag)) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "inline") return false;
    const descendants = el.querySelectorAll("*");
    if (descendants.length === 0) return false;
    let hasTextContent = false;
    for (const d of descendants) {
      if (isSvgInternal(d)) continue;
      if (!INLINE_ONLY_TAGS.has(d.tagName.toUpperCase())) return false;
      if (hasDirectText(d)) hasTextContent = true;
    }
    if (!hasTextContent && !hasDirectText(el)) return false;
    return tag === "LI" || hasVisualBoxDecoration(cs);
  }

  function describe(el) {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? "#" + el.id : "";
    const cls = typeof el.className === "string" && el.className.trim()
      ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".")
      : "";
    const rawTxt = (typeof el.innerText === "string" && el.innerText.trim())
      ? el.innerText
      : (el.textContent || el.getAttribute("aria-label") || "");
    const txt = rawTxt.replace(/\s+/g, " ").trim().slice(0, 40);
    return `${tag}${id}${cls}${txt ? ` "${txt}"` : ""}`;
  }

  function fmtBox(r) {
    return `[x:${Math.round(r.left)}..${Math.round(r.right)}, y:${Math.round(r.top)}..${Math.round(r.bottom)} (${Math.round(r.width)}x${Math.round(r.height)})]`;
  }

  // Öğenin taşma gizleyen/kaydıran atalarca kırpılmış görünür dikdörtgeni
  function getVisibleRect(el) {
    const r = el.getBoundingClientRect();
    let left = r.left;
    let right = r.right;
    let top = r.top;
    let bottom = r.bottom;
    let cur = el.parentElement;
    while (cur && cur !== document.documentElement) {
      const cs = getComputedStyle(cur);
      const cr = cur.getBoundingClientRect();
      if (cs.overflowX !== "visible") {
        left = Math.max(left, cr.left);
        right = Math.min(right, cr.right);
      }
      if (cs.overflowY !== "visible") {
        top = Math.max(top, cr.top);
        bottom = Math.min(bottom, cr.bottom);
      }
      cur = cur.parentElement;
    }
    return {
      left,
      right,
      top,
      bottom,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    };
  }

  const allVisible = [...document.querySelectorAll("body *")].filter(isVisible);
  const leafRows = new Set(allVisible.filter(isStyledLeafRow));

  function hasAtomicAncestor(el) {
    let cur = el.parentElement;
    while (cur && cur !== document.body) {
      const tag = cur.tagName.toUpperCase();
      if (tag === "BUTTON" || tag === "A" || tag === "SVG" || leafRows.has(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  // Tekil görünür içerik / kontrol / satır birimleri (aria-hidden ama görünür öğeler dahil)
  const atomicItems = allVisible.filter(el => {
    if (hasAtomicAncestor(el)) return false;
    if (CONTROL_MEDIA_TAGS.has(el.tagName.toUpperCase())) return true;
    if (leafRows.has(el)) return true;
    if (hasDirectText(el)) return true;
    return false;
  });

  const violations = [];

  // -------------------------------------------------------------------------
  // (a) Kardeş ve aynı kapsam görünür metin/düğme/satır kutularının kesişmesi
  // -------------------------------------------------------------------------
  const reportedOverlapKeys = new Set();
  const elIds = new WeakMap();
  let nextElId = 1;
  const getElId = el => {
    let id = elIds.get(el);
    if (!id) {
      id = nextElId++;
      elIds.set(el, id);
    }
    return id;
  };

  function recordOverlap(a, ra, b, rb, kindLabel) {
    const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
    const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (ox <= OVERLAP_TOL || oy <= OVERLAP_TOL) return;
    const idA = getElId(a);
    const idB = getElId(b);
    const pairKey = idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
    if (reportedOverlapKeys.has(pairKey)) return;
    reportedOverlapKeys.add(pairKey);
    violations.push({
      type: "a",
      elements: [describe(a), describe(b)],
      boxes: [fmtBox(ra), fmtBox(rb)],
      detail: `${kindLabel}: ${describe(a)} ${fmtBox(ra)} ∩ ${describe(b)} ${fmtBox(rb)} (kesişim ${Math.round(ox)}x${Math.round(oy)}px)`,
    });
  }

  // Geçiş 1: Aynı ebeveynin doğrudan görünür çocukları (kardeş öğeler)
  const parents = new Set(allVisible.map(el => el.parentElement).filter(Boolean));
  for (const parent of parents) {
    if (parent instanceof SVGElement) continue;
    const kids = [...parent.children].filter(isVisible);
    if (kids.length < 2) continue;
    const rects = kids.map(getVisibleRect);
    for (let i = 0; i < kids.length; i++) {
      if (rects[i].width <= 0.5 || rects[i].height <= 0.5) continue;
      for (let j = i + 1; j < kids.length; j++) {
        if (rects[j].width <= 0.5 || rects[j].height <= 0.5) continue;
        recordOverlap(kids[i], rects[i], kids[j], rects[j], "Kardeş kesişimi");
      }
    }
  }

  // Geçiş 2: Ata-torun olmayan görünür içerik/düğme/satır kutuları
  // (ör. overflow:visible flex kapsayıcısından taşarak komşu bloğun satırına/düğmesine binen kutular)
  const atomicRects = atomicItems.map(getVisibleRect);
  for (let i = 0; i < atomicItems.length; i++) {
    const a = atomicItems[i];
    const ra = atomicRects[i];
    if (ra.width <= 0.5 || ra.height <= 0.5) continue;
    for (let j = i + 1; j < atomicItems.length; j++) {
      const b = atomicItems[j];
      if (a.contains(b) || b.contains(a)) continue;
      const rb = atomicRects[j];
      if (rb.width <= 0.5 || rb.height <= 0.5) continue;
      recordOverlap(a, ra, b, rb, "Öğe kesişimi");
    }
  }

  // -------------------------------------------------------------------------
  // (b) Yatay taşma: belge ve görünür kapsayıcılarda scrollWidth > clientWidth
  // -------------------------------------------------------------------------
  const docEl = document.documentElement;
  if (docEl.scrollWidth > docEl.clientWidth + SCROLL_TOL) {
    violations.push({
      type: "b",
      elements: ["html"],
      boxes: [`scrollWidth=${docEl.scrollWidth}, clientWidth=${docEl.clientWidth}`],
      detail: `Belge yatay taşması: scrollWidth=${docEl.scrollWidth} > clientWidth=${docEl.clientWidth} (+${docEl.scrollWidth - docEl.clientWidth}px)`,
    });
  }
  for (const el of allVisible) {
    if (el instanceof SVGElement) continue;
    if (el.clientWidth <= 0) continue;
    if (el.scrollWidth > el.clientWidth + SCROLL_TOL) {
      const r = el.getBoundingClientRect();
      violations.push({
        type: "b",
        elements: [describe(el)],
        boxes: [fmtBox(r)],
        detail: `Kapsayıcı yatay taşması: ${describe(el)} scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth} (+${el.scrollWidth - el.clientWidth}px) ${fmtBox(r)}`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // (c) Bir atanın overflow: hidden / clip olması yüzünden kırpılan içerik
  //     (kaydırılabilir overflow: auto / scroll alanları kırpma sayılmaz)
  // -------------------------------------------------------------------------
  for (const el of atomicItems) {
    const r = el.getBoundingClientRect();
    let cur = el.parentElement;
    let stopX = false;
    let stopY = false;

    while (cur && cur !== document.documentElement && (!stopX || !stopY)) {
      const cs = getComputedStyle(cur);
      const cr = cur.getBoundingClientRect();

      if (!stopX) {
        if (cs.overflowX === "auto" || cs.overflowX === "scroll") {
          stopX = true;
        } else if (cs.overflowX === "hidden" || cs.overflowX === "clip") {
          if (r.left < cr.left - CLIP_TOL || r.right > cr.right + CLIP_TOL) {
            violations.push({
              type: "c",
              elements: [describe(el), describe(cur)],
              boxes: [fmtBox(r), fmtBox(cr)],
              detail: `Yatay kırpma (overflow:${cs.overflowX}): ${describe(el)} ${fmtBox(r)} ⊄ ata ${describe(cur)} ${fmtBox(cr)}`,
            });
            stopX = true;
          }
        }
      }

      if (!stopY) {
        if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
          stopY = true;
        } else if (cs.overflowY === "hidden" || cs.overflowY === "clip") {
          if (r.top < cr.top - CLIP_TOL || r.bottom > cr.bottom + CLIP_TOL) {
            violations.push({
              type: "c",
              elements: [describe(el), describe(cur)],
              boxes: [fmtBox(r), fmtBox(cr)],
              detail: `Dikey kırpma (overflow:${cs.overflowY}): ${describe(el)} ${fmtBox(r)} ⊄ ata ${describe(cur)} ${fmtBox(cr)}`,
            });
            stopY = true;
          }
        }
      }

      cur = cur.parentElement;
    }
  }

  // -------------------------------------------------------------------------
  // (d) Telefon önizlemesi (.phone / #salon-frame ve .phone-screen) dikey taşması
  // -------------------------------------------------------------------------
  const phones = [...document.querySelectorAll(".phone")].filter(isVisible);
  for (const phone of phones) {
    const phoneScreen = phone.querySelector(".phone-screen");
    const boundEl = phoneScreen && isVisible(phoneScreen) ? phoneScreen : phone;
    const br = boundEl.getBoundingClientRect();

    for (const el of atomicItems) {
      if (!phone.contains(el) || el === phone || el === phoneScreen) continue;
      const r = el.getBoundingClientRect();
      if (r.top < br.top - CLIP_TOL || r.bottom > br.bottom + CLIP_TOL) {
        const overflowPx = Math.max(br.top - r.top, r.bottom - br.bottom);
        violations.push({
          type: "d",
          elements: [describe(el), describe(boundEl)],
          boxes: [fmtBox(r), fmtBox(br)],
          detail: `Telefon dikey taşması (+${Math.round(overflowPx)}px): ${describe(el)} ${fmtBox(r)} ⊄ ${describe(boundEl)} ${fmtBox(br)}`,
        });
      }
    }
  }

  const appEl = document.getElementById("app");
  const stepLabelEl = document.getElementById("step-label");
  return {
    screenId: appEl ? appEl.dataset.screen : "",
    stepLabel: stepLabelEl && !stepLabelEl.closest("[hidden]") ? stepLabelEl.textContent.trim() : "Kapak",
    violations,
  };
}

async function runBranchForViewport(browser, base, vp, branch) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    deviceScaleFactor: vp.deviceScaleFactor,
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", err => pageErrors.push("pageerror: " + String(err)));
  page.on("console", msg => {
    if (msg.type() === "error") pageErrors.push("console.error: " + msg.text());
  });

  const screenReports = [];

  async function waitSettled() {
    await page.waitForSelector("#app:not([data-settling])", { state: "attached", timeout: 5000 });
    await page.waitForFunction(() => document.getAnimations().every(a => {
      const t = a.effect && a.effect.getComputedTiming();
      return a.playState !== "running" || (t && t.iterations === Infinity);
    }), null, { timeout: 5000 });
  }

  async function expectScreen(expectedScreen) {
    await waitSettled();
    const actual = await page.evaluate(() => document.getElementById("app")?.dataset.screen || "");
    if (actual !== expectedScreen) {
      throw new Error(`${vp.key} [${branch.id}]: beklenen ekran "${expectedScreen}", bulunan "${actual}"`);
    }
  }

  async function tap(selector) {
    await waitSettled();
    const loc = page.locator(selector).first();
    if (!(await loc.count())) {
      throw new Error(`${vp.key} [${branch.id}]: tıklanacak öğe bulunamadı: ${selector}`);
    }
    await loc.scrollIntoViewIfNeeded();
    await loc.click({ timeout: 5000 });
  }

  async function inspect(tag, expectedScreen, shotFile) {
    await expectScreen(expectedScreen);
    const res = await page.evaluate(runLayoutAuditInPage);
    screenReports.push({
      branch: branch.id,
      tag,
      screenId: res.screenId,
      stepLabel: res.stepLabel,
      violations: res.violations,
    });
    if (shotFile) {
      fs.mkdirSync(path.dirname(shotFile), { recursive: true });
      await page.screenshot({ path: shotFile });
    }
    return res;
  }

  try {
    await page.goto(base, { waitUntil: "load" });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForSelector("#cover:not([hidden])", { timeout: 5000 });

    // 01 Kapak
    await inspect("01", "01");

    // 01 -> 02a (mountApp başlangıç settling'i bitince #start-btn tıklanır)
    await tap("#start-btn");
    await page.waitForSelector("#stage:not([hidden])", { timeout: 5000 });
    await inspect("02a", "02a");

    // 02a -> 02b
    if (branch.useQuickChip) {
      await tap(`[data-quick-name="${branch.salonName}"]`);
    } else {
      await waitSettled();
      await page.locator("#salon-name-input").fill(branch.salonName);
    }
    for (const ex of branch.extras) {
      await tap(`[data-extra="${ex}"]`);
    }
    if (branch.color !== "adacayi") {
      await tap(`[data-color="${branch.color}"]`);
    }
    const shot02b = screenshotDir && branch.capture02b
      ? path.join(screenshotDir, `${vp.key}-02b.png`)
      : null;
    await inspect("02b", "02b", shot02b);

    // 02b -> 03a
    await tap("#primary-btn");
    await inspect("03a", "03a");

    // 03a -> 03b
    await tap(`[data-pick-time="${branch.firstTime}"]`);
    await tap(`[data-pick-customer="${branch.firstCustomer}"]`);
    await tap('[data-action="submit-first"]');
    await inspect("03b", "03b");
    if (branch.checkSecondaryTabs) {
      await tap('[data-tab="book"]');
      await inspect("03b-book-tab", "03b");
      await tap('[data-tab="mine"]');
    }

    // 03b -> 04a
    await tap("#primary-btn");
    await inspect("04a", "04a");

    // 04a -> 04b
    await tap("#primary-btn");
    await inspect("04b", "04b");
    if (branch.checkSecondaryTabs) {
      await tap('[data-tab="book"]');
      await inspect("04b-book-tab", "04b");
      await tap('[data-tab="mine"]');
    }

    // 04b -> 04c
    await tap(`[data-rule-conflict="${branch.conflictRule}"]`);
    await tap("#primary-btn");
    await inspect(`04c-${branch.conflictRule}`, "04c");

    // 04c -> 04c2
    const altTime = branch.firstTime === "15:30" ? "17:00" : "15:30";
    const verifySlot = branch.conflictRule === "lock" ? branch.firstTime : altTime;
    await tap(`[data-verify-slot="${verifySlot}"]`);
    await inspect(`04c2-${branch.conflictRule}`, "04c2");

    // 04c2 kıyas görünümü
    await tap("#compare-btn");
    await inspect(`04c2-${branch.conflictRule}-kiyas`, "04c2");
    await tap("#compare-btn");

    // 04c2 -> 05a
    await tap("#primary-btn");
    await inspect("05a", "05a");

    // 05a -> 05b
    await tap("#primary-btn");
    await inspect("05b", "05b");

    // 05b -> 05c
    await tap(`[data-rule-cancel="${branch.cancelRule}"]`);
    await tap("#primary-btn");
    await inspect(`05c-${branch.cancelRule}`, "05c");

    // 05c -> (05c1) -> 05c2
    await tap('[data-verify-cancel="ayse"]');
    if (branch.cancelRule === "confirm") {
      await inspect("05c1-confirm", "05c1");
      await tap('[data-verify-cancel="ayse"]');
    }
    await inspect(`05c2-${branch.cancelRule}`, "05c2");
    if (branch.checkSecondaryTabs) {
      await tap('[data-tab="book"]');
      await inspect(`05c2-${branch.cancelRule}-book-tab`, "05c2");
      await tap('[data-tab="mine"]');
    }

    // 05c2 -> 06
    await tap("#primary-btn");
    await inspect("06", "06");

    // 06 -> 06-free (Randevu al & Randevular sekmeleri)
    await tap("#primary-btn");
    await inspect("06-free-book", "06-free");

    const freeTime = branch.firstTime === "11:00" ? "12:30" : "11:00";
    await tap(`[data-free-time="${freeTime}"]`);
    await tap('[data-free-customer="Deniz"]');
    await tap('[data-action="submit-free"]');
    await inspect("06-free-mine", "06-free");

    // Serbest denemede iptal (confirm dalında onay adımını da denetle)
    const cancelId = await page.evaluate(t => {
      const btns = [...document.querySelectorAll("#salon-app [data-free-cancel]")];
      const hit = btns.find(b => (b.closest(".book-row")?.textContent || "").includes(t));
      return hit ? hit.dataset.freeCancel : "";
    }, freeTime);
    if (!cancelId) {
      throw new Error(`${vp.key} [${branch.id}]: 06-free yeni alınan ${freeTime} randevusu listede bulunamadı`);
    }
    await tap(`[data-free-cancel="${cancelId}"]`);
    if (branch.cancelRule === "confirm") {
      await inspect("06-free-mine-confirm", "06-free");
      await tap(`[data-free-cancel="${cancelId}"]`);
    }

    if (pageErrors.length) {
      throw new Error(`${vp.key} [${branch.id}]: konsol/sayfa hatası -> ${pageErrors.join(" | ")}`);
    }

    return { branch: branch.id, screenReports, error: null };
  } catch (err) {
    return {
      branch: branch.id,
      screenReports,
      error: err && err.message ? err.message : String(err),
    };
  } finally {
    await context.close();
  }
}

function countByType(violations) {
  const counts = { a: 0, b: 0, c: 0, d: 0 };
  for (const v of violations) {
    if (counts[v.type] !== undefined) counts[v.type] += 1;
  }
  return counts;
}

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launchBrowser();

  const viewportSummaries = [];
  const runtimeErrors = [];

  try {
    for (const vp of VIEWPORTS) {
      // Her genişlikte 4 kural dalını paralel çalıştır, çıktıyı sabit sırayla raporla
      const branchResults = await Promise.all(
        BRANCHES.map(branch => runBranchForViewport(browser, base, vp, branch))
      );

      const vpCounts = { a: 0, b: 0, c: 0, d: 0, total: 0, screens: 0, failingScreens: 0 };

      console.log(`\n======================================================================`);
      console.log(`GENİŞLİK: ${vp.key} (isMobile=${vp.isMobile}, hasTouch=${vp.hasTouch}, dpr=${vp.deviceScaleFactor})`);
      console.log(`======================================================================`);

      for (const br of branchResults) {
        console.log(`\n--- Dal: ${br.branch} ---`);
        for (const sr of br.screenReports) {
          vpCounts.screens += 1;
          const c = countByType(sr.violations);
          const total = sr.violations.length;
          vpCounts.a += c.a;
          vpCounts.b += c.b;
          vpCounts.c += c.c;
          vpCounts.d += c.d;
          vpCounts.total += total;
          if (total > 0) vpCounts.failingScreens += 1;

          const statusMark = total > 0 ? "İHLAL" : "OK   ";
          console.log(
            `  [${statusMark}] ${sr.tag} (${sr.stepLabel || sr.screenId}) -> toplam=${total} (a:${c.a}, b:${c.b}, c:${c.c}, d:${c.d})`
          );
          for (const v of sr.violations) {
            console.log(`          (${v.type}) [${sr.tag} | ${br.branch}] ${v.detail}`);
          }
        }
        if (br.error) {
          runtimeErrors.push(br.error);
          console.error(`  [HATA] Dal yarıda kaldı: ${br.error}`);
        }
      }

      viewportSummaries.push({ key: vp.key, ...vpCounts });
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log(`\n======================================================================`);
  console.log(`GENİŞLİK BAŞINA TOPLAM ÖZET TABLOSU`);
  console.log(`======================================================================`);
  console.log(`Genişlik   | Ekran | İhlalli | (a) Kesişim | (b) Yatay | (c) Kırpma | (d) Tel.Dikey | Toplam`);
  console.log(`-----------+-------+---------+-------------+-----------+------------+---------------+-------`);
  let grandTotal = 0;
  for (const s of viewportSummaries) {
    grandTotal += s.total;
    console.log(
      `${s.key.padEnd(10)} | ${String(s.screens).padStart(5)} | ${String(s.failingScreens).padStart(7)} | ` +
      `${String(s.a).padStart(11)} | ${String(s.b).padStart(9)} | ${String(s.c).padStart(10)} | ` +
      `${String(s.d).padStart(13)} | ${String(s.total).padStart(6)}`
    );
  }
  console.log(`-----------+-------+---------+-------------+-----------+------------+---------------+-------`);
  const totA = viewportSummaries.reduce((n, s) => n + s.a, 0);
  const totB = viewportSummaries.reduce((n, s) => n + s.b, 0);
  const totC = viewportSummaries.reduce((n, s) => n + s.c, 0);
  const totD = viewportSummaries.reduce((n, s) => n + s.d, 0);
  const totScr = viewportSummaries.reduce((n, s) => n + s.screens, 0);
  const totFailScr = viewportSummaries.reduce((n, s) => n + s.failingScreens, 0);
  console.log(
    `${"TOPLAM".padEnd(10)} | ${String(totScr).padStart(5)} | ${String(totFailScr).padStart(7)} | ` +
    `${String(totA).padStart(11)} | ${String(totB).padStart(9)} | ${String(totC).padStart(10)} | ` +
    `${String(totD).padStart(13)} | ${String(grandTotal).padStart(6)}`
  );

  if (screenshotDir) {
    console.log(`\n02b ekran görüntüleri kaydedildi: ${path.relative(root, screenshotDir) || screenshotDir}`);
  }

  if (runtimeErrors.length > 0) {
    console.error(`\nÇalışma/gezinme hataları (${runtimeErrors.length}):`);
    for (const e of runtimeErrors) console.error(`- ${e}`);
    process.exit(1);
  }

  if (grandTotal > 0) {
    console.error(`\nTEST KALDI: Toplam ${grandTotal} düzen ihlali bulundu.`);
    process.exit(1);
  }

  console.log(`\nTEST GEÇTİ: Tüm genişlik ve dallarda 0 düzen ihlali.`);
  process.exit(0);
})();
