"use strict";
// Uçtan uca kalite kapısı: üç ekran boyutunda iki oyuncu yolu, ölçüm kuralları ve teknik sınırlar.
// Çalıştırma: node tests/e2e.js [çıktı-klasörü]
// Gerekenler: Playwright ve bir Chromium (CHROMIUM_PATH ile yolu verilebilir). Oyunun kendisi bağımlılık kullanmaz.
const fs = require("fs");
const http = require("http");
const path = require("path");
const pw = require("playwright");

const root = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "docs", "v3-ekranlar"));
const sizes = [[360, 640], [375, 700], [390, 844]];
const shotSize = process.env.SHOT_SIZE || "390x844"; // Belgeye giren ekran görüntüleri bu boyuttan; diğerleri yalnız kontrol edilir.
const turkish = "ğüşiöçĞÜŞİÖÇı";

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
const fail = (where, message) => failures.push(`${where}: ${message}`);

async function run(browser, base, [width, height], pathName) {
  const label = `${width}x${height} ${pathName}`;
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  const outside = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("request", request => {
    const url = request.url();
    if (!url.startsWith(base) && !url.startsWith("data:")) outside.push(url);
  });

  const progress = [];
  let shotIndex = 0;
  const shoot = `${width}x${height}` === shotSize && pathName === "dikkatli";

  // Every screen we stop on is checked for overflow, small targets and the progress value.
  async function check(name) {
    await page.waitForTimeout(150);
    const report = await page.evaluate(() => {
      const doc = document.documentElement;
      const small = [];
      for (const node of document.querySelectorAll("button, input, a[href], [role=button]")) {
        const box = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        if (!box.width || !box.height || style.visibility === "hidden" || node.closest("[hidden],[inert]")) continue;
        if (box.width < 44 || box.height < 44) small.push(`${(node.textContent || node.id || node.name).trim().slice(0, 30)} ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
      const bar = document.getElementById("progress");
      return {
        overflow: doc.scrollWidth - window.innerWidth,
        small,
        progress: bar && !bar.closest("[hidden]") ? Number(bar.getAttribute("aria-valuenow")) : null,
        label: (document.getElementById("progress-label") || {}).textContent || "",
      };
    });
    if (report.overflow > 0) fail(label, `${name}: ${report.overflow}px yatay taşma`);
    if (report.small.length) fail(label, `${name}: 44px altı dokunma alanı → ${report.small.join(", ")}`);
    if (report.progress !== null) progress.push({ name, value: report.progress, label: report.label });
    if (shoot) await page.screenshot({ path: path.join(out, `${String(++shotIndex).padStart(2, "0")}-${name}.png`) });
  }
  const tap = async (selector, name) => {
    const target = page.locator(selector).first();
    if (!(await target.count())) throw new Error(`${name || selector} bulunamadı`);
    await target.click();
    await page.waitForTimeout(80);
    if (name) await check(name);
  };
  const latest = () => page.evaluate(() => (window.applabTestOzeti() || []).slice(-1)[0] || null);
  const records = () => page.evaluate(() => (window.applabTestOzeti() || []).length);

  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await check("kapak");

  // Measurement rule: reloading the cover never opens a session.
  await page.reload();
  await page.waitForTimeout(200);
  if ((await records()) !== 0) fail(label, "kapak yenilemesi boş oturum açtı");

  // load() returns only the faces whose glyph range covers the Turkish letters.
  const fonts = await page.evaluate(text => Promise.all(["Bricolage", "Jakarta"].map(async family => {
    const faces = await document.fonts.load(`16px "${family}"`, text);
    return { family, faces: faces.length, ready: faces.length > 0 && faces.every(face => face.status === "loaded") };
  })), turkish);
  fonts.forEach(font => { if (!font.ready || !font.faces) fail(label, `${font.family} gömülü fontu yüklenmedi`); });

  await tap("[data-intro-start]", "salon-adi");
  if ((await records()) !== 1) fail(label, "Başla tek oturum açmadı");
  const chips = () => page.evaluate(() => [...document.querySelectorAll(".setup-track .warm-step")]
    .map(step => step.dataset.state + ":" + step.querySelector(".warm-label").textContent));
  const topBar = () => page.evaluate(() => document.getElementById("slogan").textContent + " " + document.getElementById("progress-label").textContent);
  if (JSON.stringify(await chips()) !== JSON.stringify(["now:Salon adı", "later:Uygulama rengi"])) fail(label, "1. kurulum adımı çipleri yanlış: " + (await chips()).join(", "));
  if ((await topBar()) !== "Yeni uygulama 1 / 2") fail(label, "1. kurulum adımı üst çubuk: " + (await topBar()));
  const salonName = await page.locator("[data-action=salon]").first().textContent();
  await tap("[data-action=salon]", "uygulama-rengi");
  if (!(await page.locator("#start[data-view=color]").count())) fail(label, "ad seçimi renk adımını açmadı");
  if (JSON.stringify(await chips()) !== JSON.stringify(["done:Salon adı", "now:Uygulama rengi"])) fail(label, "2. kurulum adımı çipleri yanlış: " + (await chips()).join(", "));
  if ((await topBar()) !== "Yeni uygulama 2 / 2") fail(label, "2. kurulum adımı üst çubuk: " + (await topBar()));
  const prompt = await page.locator("#color-ai .ai-quote").textContent();
  if (!prompt.startsWith(salonName.trim())) fail(label, "renk sorusu seçilen adı anmıyor: " + prompt);
  const colorCount = await page.locator("[data-action=color]").count();
  if (colorCount !== 3) fail(label, `renk seçeneği ${colorCount}`);
  // Careful players pick Zümrüt, hasty players Lacivert: both must repaint the inner salon app.
  const picked = pathName === "dikkatli" ? "zumrut" : "lacivert";
  const expectedBar = picked === "zumrut" ? "rgb(21, 107, 84)" : "rgb(30, 75, 143)";
  const defaultBar = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--app").trim());
  await tap(`[data-action=color][data-value=${picked}]`, "hazirlaniyor");
  const making = (await page.locator("#order-ai .ai-quote").textContent()).replace(/\s+/g, " ");
  if (!/randevu alma/.test(making) || !/sonraki güncellemelerde/.test(making)) fail(label, "hazırlık mesajı kapsamı söylemiyor: " + making);
  await page.waitForSelector("[data-decision=try]", { timeout: 4000 });
  await check("yayin-karari");
  const deviceLabel = () => page.evaluate(() => {
    const node = document.querySelector(".screen.active .phone-device") || document.querySelector(".phone-device");
    return node ? node.textContent.replace(/\s+/g, " ").trim() : "";
  });
  const expectLabel = async (expected, where) => {
    const value = await deviceLabel();
    if (value !== expected) fail(label, `${where}: cihaz etiketi "${value}", beklenen "${expected}"`);
  };
  await expectLabel("Taslak · Müşteriler henüz görmüyor", "yayın kararı");
  // Both release choices keep the same visual weight, so the screen does not steer the first decision.
  const weights = await page.evaluate(() => [...document.querySelectorAll("[data-decision]")].map(node => {
    const style = getComputedStyle(node);
    return [node.className, style.backgroundColor, style.borderColor, Math.round(node.getBoundingClientRect().height)].join("|");
  }));
  if (weights.length !== 2 || weights[0] !== weights[1]) fail(label, "yayın seçenekleri eşit ağırlıkta değil: " + weights.join(" / "));
  const appBar = () => page.evaluate(() => {
    const bar = document.querySelector(".phone:not(.phone-lock) .app-bar");
    return bar ? getComputedStyle(bar.parentElement).backgroundColor : null;
  });
  const barColor = await appBar();
  if (barColor !== expectedBar) fail(label, `iç uygulama başlık rengi ${barColor}, beklenen ${expectedBar} (${picked}); varsayılan ${defaultBar}`);
  const outer = await page.evaluate(() => ({
    page: getComputedStyle(document.documentElement).backgroundColor,
    fill: getComputedStyle(document.getElementById("progress-fill")).backgroundColor,
  }));
  if (outer.page !== "rgb(255, 250, 239)" || outer.fill !== "rgb(119, 81, 205)") fail(label, "dış oyun renkleri değişti: " + JSON.stringify(outer));
  let taps = 2; // salon adı + uygulama rengi
  let summary = await latest();
  if (summary.ilkYayinKarari !== null) fail(label, "kurulum ilk yayın kararını doldurdu");
  if (summary.ipucuSayisi !== 0) fail(label, "kurulumda ipucu sayıldı");
  if (summary.ilkKontrolSaniye !== null) fail(label, "ilkKontrolSaniye karar verilmeden ölçüldü");
  // The caught screen always shows the complaint as one that never arrived.
  const hypothetical = async where => {
    const notice = await page.evaluate(() => {
      const node = document.querySelector("#customer-message");
      return node ? { cls: node.className, text: node.textContent.replace(/\s+/g, " ") } : null;
    });
    if (!notice || !notice.cls.includes("notice-hypothetical") || !notice.text.includes("Yayında olsaydı gelecek mesaj")) {
      fail(label, `${where}: müşteri mesajı varsayımsal gösterilmiyor (${JSON.stringify(notice)})`);
    }
  };

  if (pathName === "dikkatli") {
    await tap("[data-decision=try]", "b1-dene");
    taps++;
    if (taps !== 3) fail(label, `Başla → yayın kararı ${taps} dokunuş (beklenen 3: ad + renk + karar)`);
    summary = await latest();
    if (summary.ilkKontrolSaniye === null) fail(label, "ilkKontrolSaniye ilk yayın kararında ölçülmedi");
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.tagName);
    if (focused !== "H1") fail(label, `"Önce kendim deneyeyim" sonrası odak ${focused} (klavye açılmamalı)`);
    await expectLabel("Müşteri ekranı · Taslak", "deneme");
    await tap("[data-action=chip]", "b1-kayit-eklendi");
    await tap("[data-check=refresh]", "b1-yenile-kayip");
    await hypothetical("dikkatli yakalama");
    await tap("[data-action=inspect]", "b1-perde-arkasi");
    await tap("[data-log-row='2']", "b1-kanit");
    await tap("[data-action=compose]", "b1-istek");
    const note = await page.locator(".choice-note").count();
    const boxes = await page.locator("[data-action=toggle] use[href='#icon-box']").count();
    if (!note || boxes !== 3) fail(label, `istek ekranı çoklu seçimi göstermiyor (not ${note}, kutu ${boxes})`);
    await tap("[data-action=toggle][data-value=screen]");
    await tap("[data-action=toggle][data-value=refresh]");
    await tap("[data-action=toggle][data-value=device]");
    await tap("[data-action=fix]", "b1-celdirici-geri-bildirim");
    await tap("[data-action=toggle][data-value=screen]");
    await tap("[data-action=fix]", "b1-dogrula");
    await tap("[data-action=repeat]");
    await tap("[data-action=test][data-value=refresh]");
    await tap("[data-action=test][data-value=device]", "b1-ikinci-cihaz");
    await tap("[data-action=approve]", "b1-tamam");
    const release = (await page.locator("[data-primary]").textContent()).trim();
    if (release !== "Uygulamayı yayına al") fail(label, `B1 sonu ana tuş "${release}"`);
    await tap("[data-action=next]", "b2-iddia");
    await expectLabel("Güncelleme · Müşteriler henüz görmüyor", "B2");
    const services = await page.locator(".app-row-service").allTextContents();
    if (services.join() !== "Saç kesimi") fail(label, "B2 bugünkü hizmet görünmüyor: " + services.join());
    await tap("[data-action=cancel]", "b2-iptal");
    await tap("[data-action=day][data-value=tomorrow]", "b2-yarin");
    await tap("[data-action=day][data-value=today]", "b2-bugune-don");
    await tap("[data-action=approve]", "b2-tamam");
    await tap("[data-action=next]", "b3-v0");
    await expectLabel("Güncelleme · Müşteriler henüz görmüyor", "B3");
    if ((await appBar()) !== expectedBar) fail(label, "B3'te iç uygulama rengi korunmadı: " + (await appBar()));
    let b3 = 0;
    const step = async (selector, name) => { b3++; await tap(selector, name); };
    await step("[data-action=try][data-value='10:30']", "b3-v0-cakisma");
    await step("[data-action=report]", "b3-v0-bildirim");
    await step("[data-action=fix]", "b3-v1");
    await step("[data-action=try][data-value='10:30']");
    await step("[data-action=try][data-value='11:00']", "b3-v1-iki-saat");
    await step("[data-action=report]", "b3-v1-hangi-yanit");
    await tap("[data-action=back]", "b3-v1-geri");
    await tap("[data-action=report]");
    await step("[data-action=mark][data-value='11:00']", "b3-v1-isaretli");
    await step("[data-action=fix]", "b3-v2");
    await step("[data-action=try][data-value='10:30']");
    await step("[data-action=try][data-value='11:00']", "b3-v2-iki-saat");
    await step("[data-action=approve]", "b3-tamam");
    if (b3 > 11) fail(label, `B3 hatasız yol ${b3} dokunuş`);
    await tap("[data-action=next]", "sonuc");
    await tap("[data-action=continue][data-value=tekrar]", "tekrar");
    await tap("[data-action=try][data-value='14:00']");
    await tap("[data-action=try][data-value='15:00']", "tekrar-iki-saat");
    summary = await latest();
    const version = summary.devamSurumu;
    await tap(version === 1 ? "[data-action=report]" : "[data-action=approve]", "tekrar-karar");
    await tap("[data-action=finish]", "kapanis-sorusu");
    await tap("[data-action=interest][data-value=evet]", "son");
    const record = await page.evaluate(() => {
      const box = document.querySelector(".test-summary");
      return box ? { open: box.open, terms: [...box.querySelectorAll("dt")].map(node => node.textContent) } : null;
    });
    if (!record || record.open || !record.terms.includes("Süre") || !record.terms.includes("Yanlış deneme")) {
      fail(label, "Pilot kaydı kapalı değil ya da süre/yanlış satırı yok: " + JSON.stringify(record));
    }
    summary = await latest();
    const last = summary.devamKararlari.slice(-1)[0] || {};
    if (summary.ilkYayinKarari !== "doğruladı") fail(label, `ilkYayinKarari ${summary.ilkYayinKarari}`);
    if (summary.ipucuSayisi !== 0) fail(label, `İpucu'na basılmadan ipucuSayisi ${summary.ipucuSayisi}`);
    if (!last.basarili) fail(label, `tekrar sürüm ${version}: doğru karar başarısız sayıldı`);
    if (summary.devamTercihi !== "tekrar" || !summary.devamTamamlandi) fail(label, "tekrar kaydı eksik");
    if (summary.yeniVakaIlgisi !== "evet" || !summary.yeniVakaSorusuGoruldu) fail(label, "kapanış cevabı kaydedilmedi");
    if (!summary.bolumler.every(chapter => chapter.tamamlandi)) fail(label, "bölümler tamamlanmış görünmüyor");
  } else {
    // Hasty player: launches blind, rewinds, uses one hint, reports a sound change, approves a wrong version.
    await tap("[data-decision=launch]", "kor-yayin");
    await tap("[data-action=rewind]", "geri-sar");
    await tap("[data-action=chip]");
    await tap("[data-check=device]", "cihaz-kayip");
    await hypothetical("kör yayın sonrası yakalama");
    await expectLabel("Salonun telefonu", "cihaz kontrolü");
    await tap("[data-action=inspect]");
    await tap("[data-log-row='0']");
    summary = await latest();
    if (summary.ipucuSayisi !== 0) fail(label, "yanlış satır ipucu sayısını artırdı");
    await tap("#hint:not([hidden])", "ipucu");
    summary = await latest();
    if (summary.ipucuSayisi !== 1) fail(label, `İpucu tuşu ipucuSayisi=${summary.ipucuSayisi}`);
    await tap("[data-log-row='2']");
    await tap("[data-action=compose]");
    await tap("[data-action=toggle][data-value=refresh]");
    await tap("[data-action=toggle][data-value=device]");
    await tap("[data-action=fix]");
    await tap("[data-action=repeat]");
    await tap("[data-action=approve]", "dogrulamadan-onay");
    await tap("[data-action=test][data-value=refresh]");
    await tap("[data-action=test][data-value=device]");
    await tap("[data-action=approve]");
    await tap("[data-action=next]");
    await tap("[data-action=report]", "b2-gereksiz-bildirim");
    await tap("[data-action=cancel]");
    await tap("[data-action=day][data-value=tomorrow]");
    await tap("[data-action=approve]");
    await tap("[data-action=next]");
    await tap("[data-action=try][data-value='10:30']");
    await tap("[data-action=approve]", "b3-hatali-onay");
    await tap("[data-action=report]");
    await tap("[data-action=fix]");
    await tap("[data-action=try][data-value='10:30']");
    await tap("[data-action=report]", "b3-eksik-kanit");
    await tap("[data-action=try][data-value='11:00']");
    await tap("[data-action=approve]", "b3-v1-hatali-onay");
    await tap("[data-action=report]");
    await tap("[data-action=mark][data-value='10:30']", "b3-yanlis-kanit");
    await tap("[data-action=mark][data-value='11:00']");
    await tap("[data-action=fix]");
    await tap("[data-action=try][data-value='10:30']");
    await tap("[data-action=try][data-value='11:00']");
    await tap("[data-action=approve]");
    await tap("[data-action=next]");
    await tap("[data-action=continue][data-value=gec]", "gec");
    await tap("[data-action=interest][data-value=hayir]", "son-hayir");
    summary = await latest();
    if (summary.ilkYayinKarari !== "hiç denemedi") fail(label, `kör yayın ilkYayinKarari ${summary.ilkYayinKarari}`);
    if (summary.ipucuSayisi !== 1) fail(label, `ipucuSayisi ${summary.ipucuSayisi}, beklenen 1`);
    if (summary.devamTercihi !== "gec" || summary.yeniVakaIlgisi !== "hayir") fail(label, "geç/hayır kaydı yanlış");
  }

  // Progress must never go back inside a case, except the explicit rewind after a blind release.
  for (let i = 1; i < progress.length; i++) {
    const before = progress[i - 1];
    const now = progress[i];
    if (now.value < before.value && now.name !== "geri-sar") fail(label, `ilerleme geriledi: ${before.name} ${before.value} → ${now.name} ${now.value}`);
  }
  if (outside.length) fail(label, `dış ağ isteği: ${[...new Set(outside)].join(", ")}`);
  if (errors.length) fail(label, `konsol hatası: ${errors.join(" | ")}`);
  const text = await page.evaluate(() => document.body.innerText);
  if (/(₺|\bTL\b|fiyat|ücret)/i.test(text)) fail(label, "kapanışta fiyat ifadesi var");

  const stored = await records();
  await context.close();
  return { label, taps: pathName === "dikkatli" ? taps : null, records: stored, progress: progress.map(p => p.value) };
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launchBrowser();
  const results = [];
  try {
    for (const size of sizes) {
      for (const pathName of ["dikkatli", "aceleci"]) results.push(await run(browser, base, size, pathName));
    }
  } catch (error) {
    failures.push("akış durdu: " + error.message);
  }
  await browser.close();
  server.close();
  results.forEach(result => console.log(`${result.label}: ${result.records} kayıt, ilerleme ${result.progress.join(" ")}`));
  if (failures.length) {
    console.error("\nBAŞARISIZ:\n- " + failures.join("\n- "));
    process.exit(1);
  }
  console.log(`\nTüm kontroller geçti (${results.length} koşu). Ekran görüntüleri: ${out}`);
})();
