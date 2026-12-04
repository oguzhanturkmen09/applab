"use strict";

const ORDER_DELAY_MS = 2400;
const orderThemes = {
  kuafor: { title: "Bugünkü randevular", label: "Müşteri adı" },
  klinik: { title: "Bugünkü randevular", label: "Hasta adı" },
  spor: { title: "Bugünkü dersler", label: "Üye adı" },
};
const orderOptions = {
  kuafor: "Kuaförüm için randevu uygulaması",
  klinik: "Kliniğim için randevu uygulaması",
  spor: "Spor salonum için randevu uygulaması",
};
const requestFields = ["İhtiyaç", "Beklenen davranış", "Kontrol 1", "Kontrol 2"];
const validRequests = { b1: [1, 0, 1, 0], b2: [2, 0, 0, 1], b3: [1, 2, 0, 1] };
const requestPassReason = "Dört alan birlikte sorunu ve nasıl sınanacağını anlatıyor.";

const solutions = {
  b1: {
    "memory": {
      label: "Sayfa yenilenince silinir",
      reason: "Sayfa yenilenince kayıt silindiği için liste boşalır.",
      checks: [[false, "Yenileyince kayıt silindi."], [false, "Diğer cihazda kayıt yok."]],
    },
    "browser": {
      label: "Bu telefonda kalır",
      reason: "Kayıt yalnız bu telefonda kaldığı için başka cihazda görünmez.",
      checks: [[true, "Yenileyince kayıt kaldı."], [false, "Diğer cihazda kayıt yok."]],
    },
    "shared": {
      label: "Herkes için ortak kalır",
      reason: "Kayıt ortak yerde durduğu için her cihazda görünür.",
      checks: [[true, "Yenileyince kayıt kaldı."], [true, "Diğer cihazda kayıt var."]],
    },
  },
  b2: {
    "refresh-ui": {
      label: "Ekranı yenile",
      reason: "Ekranda iki satır görünse de eksik kayıt geri gelmedi.",
      checks: [[false, "Kayıt yerinde 10:30 eksik."], [true, "Ekranda iki kayıt var."]],
    },
    "protect-record": {
      label: "Kaydı koru ve kontrol et",
      reason: "İki kayıt da korununca takvimde ikisi de görünür.",
      checks: [[true, "Kayıt yerinde ikisi duruyor."], [true, "Ekranda iki kayıt var."]],
    },
    "manual-ui": {
      label: "Satırı elle ekle",
      reason: "Elle eklenen satır yalnız ekranda göründüğü için kayıt hâlâ eksik.",
      checks: [[false, "Kayıt yerinde 10:30 eksik."], [true, "Ekranda iki kayıt var."]],
    },
  },
  b3: {
    "replace-old": {
      label: "Eski kaydı sil",
      reason: "İlk kayıt silinince dolu saate ikinci istek kabul edildi.",
      checks: [[false, "Dolu saat yine onaylandı."], [true, "Boş saat onaylandı."]],
    },
    "mark-clash": {
      label: "Çakışmayı işaretle",
      reason: "İşaret çakışmayı gösterse de ikinci onayı engellemedi.",
      checks: [[false, "Dolu saat yine onaylandı."], [true, "Boş saat onaylandı."]],
    },
    "reject-second": {
      label: "İkinci isteği reddet",
      reason: "Dolu saat korundu ve boş saat için randevu verildi.",
      checks: [[true, "Dolu saat reddedildi."], [true, "Boş saat onaylandı."]],
    },
  },
};

const requestData = {
  b1: [
    [
      ["Randevu ekranının tasarımını değiştir", "Tasarım değişikliği kaybı ele almıyor."],
      ["Randevuların kaybolmasını önle", "Müşterinin kaybolan kaydını tarif ediyor."],
      ["Takvime renk ekle", "Takvim rengi kaybolan kaydı açıklamıyor."],
    ],
    [
      ["Sayfayı yenileyince kayıt kalsın, başka cihazda da görünsün", "Kayıt hem yenilemeden sonra hem de başka cihazda görünmeli."],
      ["Yalnız açık ekranda görünsün", "Açık ekranda görünmesi sonraki ziyareti kapsamıyor."],
      ["Onay mesajı uzasın", "Uzun bir onay mesajı kaydı korumuyor."],
    ],
    [
      ["Logoyu kontrol et", "Logo kaydın durumunu göstermiyor."],
      ["Sayfayı yenileyip kaydı kontrol et", "Yenileme sonrasında kayda ne olduğunu sınar."],
      ["Rengi karşılaştır", "Renk karşılaştırması kaybı sınamıyor."],
    ],
    [
      ["Başka cihazdan açıp kaydı kontrol et", "İkinci cihazda kaydın bulunup bulunmadığını sınar."],
      ["Başlığı oku", "Başlık müşterinin kaydını göstermiyor."],
      ["Düğmeye iki kez bas", "Çift dokunuş cihazlar arasındaki görünürlüğü sınamıyor."],
    ],
  ],
  b2: [
    [
      ["Takvimin rengini değiştir", "Takvim rengi eksik saati açıklamıyor."],
      ["Eksik satırı gizle", "Satırı gizlemek kaybı görünmez kılıyor."],
      ["Randevuların kaybolmasını önle", "Eksilen randevuyu sorun olarak tanımlıyor."],
    ],
    [
      ["Kayıt yerinde kalır ve ekranda görünür", "Kaydın durmasını ve görünmesini birlikte tarif ediyor."],
      ["Yalnız ekranda satır görünür", "Satır görünse de kayıt eksik kalabilir."],
      ["Kayda yeni ad verilir", "Yeni ad eksilen saati geri getirmiyor."],
    ],
    [
      ["Kayıt yerinde iki kaydı kontrol et", "İki saatin gerçekten saklanıp saklanmadığını sınar."],
      ["Başlığı kontrol et", "Başlık kayıt sayısını doğrulamıyor."],
      ["Rengi kontrol et", "Renk kayıp saatin durumunu göstermiyor."],
    ],
    [
      ["Düğmeyi kontrol et", "Düğme takvimdeki kayıt sayısını göstermiyor."],
      ["Takvimde iki randevuyu kontrol et", "İki saatin takvimde görünüp görünmediğini sınar."],
      ["Saati seç", "Saat seçmek iki randevunun göründüğünü doğrulamıyor."],
    ],
  ],
  b3: [
    [
      ["Takvime etiket ekle", "Etiket ikinci onayı engellemiyor."],
      ["Çakışan randevuları önle", "Aynı saate verilen iki onayı ele alıyor."],
      ["Saatleri boya", "Saatlerin rengi çakışmayı önlemiyor."],
    ],
    [
      ["İki kayıt kabul edilir", "İki onay aynı saati iki kişiye veriyor."],
      ["Eski kayıt silinir", "Eski kaydı silmek ilk müşterinin saatini kaybettiriyor."],
      ["Dolu saat reddedilir, boş saat kabul edilir", "Her iki saat durumunun sonucunu tanımlıyor."],
    ],
    [
      ["Dolu saate ikinci isteğin reddini kontrol et", "İkinci isteğin dolu saate etkisini sınar."],
      ["Rengi kontrol et", "Renk ikinci isteğe verilen yanıtı göstermiyor."],
      ["Başlığı kontrol et", "Başlık dolu saatin korunduğunu göstermiyor."],
    ],
    [
      ["İsteği yinele", "İsteği yinelemek boş saat davranışını ayırt etmiyor."],
      ["Boş saate isteğin kabulünü kontrol et", "Uygun saatin alınabildiğini sınar."],
      ["Etiketi kontrol et", "Etiket boş saate verilen yanıtı doğrulamıyor."],
    ],
  ],
};

const chapterContent = {
  b1: {
    scenario: ["İlk müşterin", "randevu almak", "randevusu listede yok"],
    pending: "ilk deneme",
    frames: ["randevu listede", "liste boş"],
    discovery: ["Alttaki düğmeyle kayıt yolunu aç.", "Kayıt yolunu göster"],
    findings: ["Kayıt anı: randevu onaylanmıştı", "Yenileme sonrası: liste boş"],
    flow: [["Ekran", "Randevu göründü"], ["Mesaj", "Kayıt istendi"], ["Kayıt yeri", "Sayfa yenilenince silinir"]],
    solution: ["Kaydın kalacağı yeri seç.", "apply-solution", "b1-retry", "to-complete"],
    finishTask: "İlk bölümün dersini oku.",
    lesson: [
      "AI 'çalışıyor' dediğinde kendin dene.",
      "AI güvenli göründüğü yerde de yanılabilir.",
      "'Sayfayı yenilesem veri kalır mı?'",
    ],
  },
  b2: {
    scenario: ["iki müşteri", "10:30 ve 14:30 randevusu", "10:30 kaydı yok"],
    pending: "takvim inceleniyor",
    inspect: ["İki takvim izini incele.", "b2-to-xray"],
    claim: "Kayıtları kontrol ettim. Hiçbiri silinmiyor.",
    evidence: [["before", "10:30 ve 14:30 kayıtlıydı."], ["now", "Yalnız 14:30 görünüyor."]],
    frames: ["iki kayıt", "10:30 kayıp"],
    discovery: ["Alttaki düğmeyle kaydın izini sür.", "Eksik kaydı izle"],
    findings: ["Bulgu: kesin neden bilinmiyor."],
    flow: [["Ekran", "Bir kayıt görünüyor"], ["Kayıt yeri", "10:30 bulunamadı"]],
    solution: ["Kaybı önleyecek yolu seç.", "b2-run-tests", "b2-retry", "b2-finish"],
    finishTask: "İkinci bölümün dersini oku.",
    lesson: [
      "Ekrandaki kayıtla kayıt yerini ayrı kontrol et.",
      "Görünen düzeltme, kayıp veriyi geri getirmez.",
      "'Kayıt gerçekten duruyor mu?'",
    ],
  },
  b3: {
    scenario: ["Elif ve Can", "ikisi de 10:30", "ikisine de onay gitti"],
    pending: "istekler inceleniyor",
    inspect: ["İki saat isteğini incele.", "b3-to-discovery"],
    claim: "Aynı saate iki kişi giremez. Kontrol ettim.",
    evidence: [["first", "Elif'in 10:30 isteği onaylandı."], ["second", "Can'ın 10:30 isteği de onaylandı."]],
    frames: ["Elif'e onay", "Can'a da onay"],
    discovery: ["Alttaki düğmeyle saat kontrolünü aç.", "Saat kontrolünü göster"],
    findings: ["Bulgu: iki istek de doğrudan kaydedildi."],
    flow: [["Ekran", "İki onay gösterdi"], ["Mesaj", "İki istek gönderildi"], ["Kayıt yeri", "Saat kontrol edilmedi"]],
    solution: ["Dolu saati koruyacak yolu seç.", "b3-run-tests", "b3-retry", "b3-finish"],
    finishTask: "Son bölümün dersini oku.",
    lesson: [
      "İş kuralını iki zıt durumla dene.",
      "Onay mesajı çakışmayı önlediğini göstermez.",
      "'Dolu saat yeniden seçilebilir mi?'",
    ],
  },
};
const sportsScenario = ["İlk üyen", "derse katılmak", "dersi listede yok"];
const sportsFrames = ["ders listede", "liste boş"];
const gatePrompt = "Üç ücretsiz bölümü tamamladın. Devam bölümlerine erişmek için bir seçenek seç.";
const gateExplanation = "Bu gerçek bir ödeme ekranı değildi; ödeme isteğini anlamak için yapılan bir testti. Sizden para alınmadı ve ödeme bilgisi istenmedi. Seçiminizi değiştirmek veya yanıtınızı araştırma verisinden çıkarmak isterseniz moderatöre söyleyebilirsiniz.";
const chapterKeys = Object.keys(chapterContent);
const stepKeys = ["start", "discovery", "request", "solution", "complete"];
const stepLabels = ["Yakala", "Bul", "AI'a iste", "Dene", "Bitir"];

function screenId(chapter, step) {
  return chapter === 1 ? step : `b${chapter}-${step}`;
}

const screens = Object.fromEntries(chapterKeys.flatMap((key, index) => {
  const chapter = index + 1;
  return stepKeys.map((kind, step) => {
    const id = screenId(chapter, kind);
    return [id, { id, key, chapter, step: step + 1, kind }];
  });
}));
screens["b3-kapi"] = { id: "b3-kapi", key: "b3", chapter: 3, step: 5, kind: "gate" };

function keepLastWords(text) {
  return text.replace(/(\S)\s+(?=\S+\s*$)/u, "$1\u00a0");
}

function normalizeCustomerName(value) {
  return String(value || "").trim().slice(0, 24).trimEnd();
}

function evaluateRequest(chapter, values) {
  const fields = values.map((option, field) => ({
    pass: option === validRequests[chapter][field],
    reason: requestData[chapter][field][option]?.[1] || "",
  }));
  const firstFailure = fields.find(field => !field.pass);
  return { pass: !firstFailure, reason: firstFailure ? firstFailure.reason : requestPassReason, fields };
}

function evaluateSolution(chapter, choice) {
  const { checks, reason } = solutions[chapter][choice];
  return { pass: checks.every(([pass]) => pass), reason, checks };
}

function createGateCounter() {
  const counts = { evet: 0, simdiDegil: 0 };
  return {
    increment(key) {
      if (!Object.hasOwn(counts, key)) return false;
      counts[key]++;
      return true;
    },
    snapshot() { return { ...counts }; },
  };
}

function newChapterState() {
  return {
    caught: false,
    completed: false,
    seen: new Set(),
    xrayOpen: false,
    request: { values: Array(4).fill(null), tried: requestFields.map(() => new Set()), attempt: 1, result: null },
    solution: { selected: null, tried: new Set(), attempt: 1, result: null },
  };
}

function createGame({ setTimer = setTimeout, clearTimer = clearTimeout, onReady = () => {} } = {}) {
  const chapters = chapterKeys.map(newChapterState);
  const gateCounter = createGateCounter();
  let current = screens.start;
  let order = { view: "order", theme: null, name: "" };
  let orderTimer = null;
  let gateView = "question";

  const game = {
    chapters,
    get current() { return current; },
    get state() { return chapters[current.chapter - 1]; },
    get order() { return order; },
    get sport() { return current.chapter === 1 && order.theme === "spor"; },
    get result() {
      const { kind } = current;
      return kind === "request" || kind === "solution" ? game.state[kind].result : null;
    },
    get view() {
      switch (current.kind) {
        case "start": return current.chapter === 1 ? order.view : game.state.caught ? "caught" : "inspect";
        case "discovery": return game.state.xrayOpen ? "open" : "closed";
        case "request": return game.result ? resultView(game.result) : game.state.request.values.includes(null) ? "edit" : "summary";
        case "solution": return game.result ? resultView(game.result) : "choose";
        case "complete": return "complete";
        case "gate": return gateView;
      }
    },

    enter(id) {
      const next = screens[id];
      if (!next) return false;
      if (orderTimer !== null) clearTimer(orderTimer);
      orderTimer = null;
      current = next;
      if (next.kind === "start") {
        for (let index = next.chapter - 1; index < chapters.length; index++) {
          chapters[index] = newChapterState();
        }
        if (next.chapter === 1) order = { view: "order", theme: null, name: "" };
      }
      if (next.kind === "gate") gateView = "question";
      return true;
    },

    placeOrder(theme) {
      if (current.id !== "start" || order.view !== "order" || !Object.hasOwn(orderThemes, theme)) return false;
      order.theme = theme;
      order.view = "making";
      const pending = order;
      orderTimer = setTimer(() => {
        if (current.id !== "start" || order !== pending || order.view !== "making") return;
        orderTimer = null;
        order.view = "ready";
        onReady();
      }, ORDER_DELAY_MS);
      return true;
    },

    addBooking(value) {
      const name = normalizeCustomerName(value);
      if (current.id !== "start" || order.view !== "ready" || !name) return false;
      order.name = name;
      order.view = "added";
      return true;
    },

    refreshBooking() {
      if (current.id !== "start" || order.view !== "added") return false;
      order.view = "caught";
      game.state.caught = true;
      return true;
    },

    inspect(key) {
      if (current.kind !== "start" || current.chapter === 1 || game.state.seen.has(key)) return false;
      if (!chapterContent[current.key].evidence.some(([value]) => value === key)) return false;
      game.state.seen.add(key);
      if (game.state.seen.size === 2) game.state.caught = true;
      return true;
    },

    openXray() {
      if (current.kind !== "discovery" || game.state.xrayOpen) return false;
      game.state.xrayOpen = true;
      return true;
    },

    selectField(field, option) {
      const { values, tried } = game.state.request;
      if (current.kind !== "request" || game.view !== "edit" || field !== values.indexOf(null)) return false;
      if (!requestData[current.key][field][option] || tried[field].has(option)) return false;
      values[field] = option;
      return true;
    },

    editLastField() {
      if (current.kind !== "request" || game.view !== "summary") return false;
      game.state.request.values[3] = null;
      return true;
    },

    selectSolution(key) {
      const state = game.state.solution;
      if (current.kind !== "solution" || game.view !== "choose" || state.tried.has(key)) return false;
      if (!Object.hasOwn(solutions[current.key], key)) return false;
      state.selected = key;
      return true;
    },

    submit() {
      if (current.kind === "request" && game.view === "summary") {
        const state = game.state.request;
        state.result = evaluateRequest(current.key, state.values);
        return true;
      }
      if (current.kind === "solution" && game.view === "choose" && game.state.solution.selected) {
        const state = game.state.solution;
        state.result = evaluateSolution(current.key, state.selected);
        return true;
      }
      return false;
    },

    retry() {
      if (game.view !== "fail") return false;
      const state = game.state[current.kind];
      if (current.kind === "request") {
        state.result.fields.forEach(({ pass }, index) => {
          if (pass) return;
          state.tried[index].add(state.values[index]);
          state.values[index] = null;
        });
      } else {
        state.tried.add(state.selected);
        state.selected = null;
      }
      state.result = null;
      state.attempt++;
      return true;
    },

    finishChapter() {
      if (current.kind !== "solution" || game.view !== "pass") return false;
      game.state.completed = true;
      return game.enter(screenId(current.chapter, "complete"));
    },

    answerGate(choice) {
      if (current.kind !== "gate" || gateView !== "question" || !gateCounter.increment(choice)) return false;
      gateView = "explanation";
      return true;
    },
    gateCounts: gateCounter.snapshot,
  };
  return game;
}

function resultView(result) {
  return result.pass ? "pass" : "fail";
}

function taskText(game) {
  const { id, key, kind } = game.current;
  const { view } = game;
  const content = chapterContent[key];
  switch (kind) {
    case "start":
      if (id === "start") {
        return {
          order: "Bir işletme seç.",
          making: "Uygulamanın hazırlanmasını bekle.",
          ready: "Bir deneme adı yaz.",
          added: "Listeyi yenile.",
          caught: "Kaybı incele.",
        }[view];
      }
      return view === "caught" ? "İki izi karşılaştır." : content.inspect[0];
    case "discovery": return view === "open" ? "Bulguları oku." : content.discovery[0];
    case "request":
      return { edit: "Talebin dört parçasını seç.", summary: "Talebini gönder." }[view] || "Dört alanı incele.";
    case "solution": return view === "choose" ? content.solution[0] : "İki kontrolü incele.";
    case "complete": return content.finishTask;
    case "gate": return view === "question" ? "Devam etmek ister misin?" : "Açıklamayı oku.";
  }
}

function processOf(game) {
  if (game.current.id === "start") {
    if (game.view === "order") return "fikir";
    if (game.view === "making") return "yap";
  }
  return ["request", "complete", "gate"].includes(game.current.kind) ? "duzelt" : "dene";
}

function progressFill(game, chapter, step) {
  const state = game.chapters[chapter - 1];
  if (state.completed) return "done";
  if (chapter !== game.current.chapter || step > game.current.step) return "empty";
  if (step < game.current.step || game.result?.pass) return "done";
  return "current";
}

function roadmapStatus(chapters, index) {
  if (chapters[index].completed) return "done";
  return index === chapters.findIndex(chapter => !chapter.completed) ? "next" : "later";
}

function primaryAction(game) {
  const { id, kind, chapter, key } = game.current;
  const { view } = game;
  const localId = name => screenId(chapter, name);
  const active = (label, options = {}) => ({ label, state: "aktif", ...options });
  const submit = (label, ready, options = {}) => ({
    label, state: ready ? "aktif" : "pasif", perform: "submit", ...options,
  });

  switch (kind) {
    case "start":
      if (id === "start") {
        return {
          order: null,
          making: null,
          ready: active(game.sport ? "Ders ekle" : "Randevu ekle", { form: "booking-form" }),
          added: active("Yenile", { id: "refresh-once", perform: "refreshBooking" }),
          caught: active("İçine bak", { id: "to-discovery", next: "discovery" }),
        }[view];
      }
      return active("Devam", {
        id: chapterContent[key].inspect[1], next: localId("discovery"),
        state: view === "caught" ? "aktif" : "pasif",
      });
    case "discovery": {
      const open = view === "open";
      return active(open ? "Devam" : chapterContent[key].discovery[1], {
        id: localId("xray-toggle"), controls: localId("xray-panel"), expanded: open,
        ...open ? { next: localId("request") } : { perform: "openXray" },
      });
    }
    case "request":
      if (!game.result) return submit("Talebi gönder", view === "summary");
      if (view === "fail") return { label: "Tekrar dene", state: "tekrar", perform: "retry" };
      return { label: "Devam", state: "devam", next: localId("solution") };
    case "solution": {
      const [, checkId, retryId, finishId] = chapterContent[key].solution;
      if (view === "choose") return submit("Kontrol et", game.state.solution.selected !== null, { id: checkId });
      if (view === "fail") return { label: "Tekrar dene", state: "tekrar", id: retryId, perform: "retry" };
      return { label: "Devam", state: "devam", id: finishId, next: localId("complete"), perform: "finishChapter" };
    }
    case "complete":
      return [
        active("Bölüm 2'ye geç", { next: "b2-start" }),
        active("Bölüm 3'e geç", { next: "b3-start" }),
        active("Devam et", { next: "b3-kapi" }),
      ][chapter - 1];
    case "gate":
      return view === "question" ? null : active("Bölüm 3'e dön", { next: "b3-complete" });
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    ORDER_DELAY_MS, orderThemes, keepLastWords, normalizeCustomerName, evaluateRequest, evaluateSolution,
    createGateCounter, createGame, screens, requestData, solutions, validRequests,
    taskText, processOf, progressFill, roadmapStatus, primaryAction, chapterContent,
  };
}

function mountApp(doc) {
  const byId = id => doc.getElementById(id);
  const app = byId("app");
  const intro = byId("intro");
  const content = byId("content");
  const start = byId("start");
  const actionBar = byId("action-bar");
  const gameChrome = [doc.querySelector(".chrome"), byId("scenario-card"), actionBar];
  const gameRoots = [...gameChrome, ...content.querySelectorAll(".screen")];
  const actionSlot = byId("action-slot");
  const band = byId("result-band");
  const live = byId("result-copy");
  const svgNamespace = doc.querySelector(".svg-library").namespaceURI;
  const game = createGame({ onReady: () => draw({ focus: "heading" }) });
  let screen = start;
  let primary = null;

  actionBar.addEventListener("keydown", event => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });

  function element(tag, className, value) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = keepLastWords(value);
    return node;
  }

  function icon(name, className = "icon") {
    const svg = doc.createElementNS(svgNamespace, "svg");
    const use = doc.createElementNS(svgNamespace, "use");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", `#${name}`);
    svg.append(use);
    return svg;
  }

  function labeledLine(tag, label, value) {
    const line = element(tag);
    line.append(element("strong", "", label), " ", keepLastWords(value));
    return line;
  }

  function appendTask(body) {
    const line = element("p", "task");
    line.dataset.task = "";
    line.append(element("span", "task-prefix", "Şimdi:"), " ", keepLastWords(taskText(game)));
    body.append(line);
  }

  function ai(message, embarrassed = false, id = "", making = false, confirmed = false) {
    const line = element("div", "ai");
    const avatar = icon(embarrassed ? "avatar-embarrassed" : "avatar-confident", "avatar");
    avatar.setAttribute("viewBox", "0 0 48 48");
    const copy = element("div", "ai-bubble");
    const text = element("p", making ? "is-making" : "", message);
    if (id) text.id = id;
    if (confirmed) text.append(" ", icon("icon-check"));
    copy.append(element("span", "ai-label", "AI Geliştirici"), text);
    line.append(avatar, copy);
    return line;
  }

  function choice(label, mark, handler, className = "") {
    const button = element("button", `choice ${className}`.trim());
    button.type = "button";
    button.append(element("span", "choice-copy", label), icon(mark));
    if (handler) button.addEventListener("click", () => {
      if (button.isConnected && !button.disabled) handler(button);
    });
    return button;
  }

  function secondary(label, next, handler) {
    const button = element("button", "secondary", label);
    button.type = "button";
    if (next) button.dataset.next = next;
    button.addEventListener("click", () => {
      if (!button.isConnected) return;
      if (next) enter(next);
      else handler();
    });
    return button;
  }

  function beforeAfter(animate = false) {
    const frames = game.sport ? sportsFrames : chapterContent[game.current.key].frames;
    const card = element("div", animate ? "before-after catch-cue" : "before-after");
    card.dataset.beforeAfter = "";
    for (const [index, frame] of ["before", "after"].entries()) {
      const cell = labeledLine("div", index === 0 ? "Önce:" : "Sonra:", frames[index]);
      cell.dataset.frame = frame;
      card.append(cell);
      cell.prepend(icon(`icon-${frame}`));
    }
    return card;
  }

  function catchBanner(message, id = "") {
    const banner = element("p", "catch-banner");
    if (id) banner.id = id;
    banner.append(icon("icon-fail"), element("strong", "", message));
    return banner;
  }

  function renderOrder(body) {
    const { view, theme, name } = game.order;
    const messages = {
      order: "Ne yapmamı istersin? Birini seç.",
      making: "Yapıyorum…",
      ready: "Hazır, test ettim",
      added: "Gördün mü? Çalışıyor.",
      caught: "Haklısın, kaçırmışım. Neden oldu?",
    };
    body.append(ai(messages[view], view === "caught", "order-ai", view === "making", view === "ready"));
    appendTask(body);

    if (view === "order") {
      const options = element("div", "choice-group");
      options.id = "order-options";
      for (const [key, label] of Object.entries(orderOptions)) {
        const button = choice(label, "icon-arrow", () => {
          if (game.placeOrder(key)) draw({ focus: "heading" });
        });
        button.dataset.order = key;
        options.append(button);
      }
      body.append(options);
      return;
    }

    if (view === "making") return;
    const booking = element("div", "booking-card");
    booking.id = "ready-app";
    const title = element("h2", "", orderThemes[theme].title);
    title.id = "booking-title";
    const list = element("div", "appointment-list");
    list.id = "appointment-list";
    booking.append(title, list);
    body.append(booking);

    if (view === "ready") {
      const form = element("form", "booking-form");
      form.id = "booking-form";
      const label = element("label", "", orderThemes[theme].label);
      label.id = "customer-label";
      label.htmlFor = "customer-name";
      const input = element("input");
      input.id = "customer-name";
      input.name = "customer-name";
      input.type = "text";
      input.required = true;
      input.maxLength = 24;
      input.placeholder = "Gerçek kişi adı yazma";
      input.autocomplete = "off";
      input.addEventListener("input", () => input.setCustomValidity(""));
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!form.isConnected) return;
        if (game.addBooking(input.value)) {
          draw({ focus: "primary" });
        } else {
          input.setCustomValidity(keepLastWords("Uydurma bir müşteri adı yaz."));
          input.reportValidity();
        }
      });
      form.append(label, input);
      booking.append(form);
    }

    if (view === "added") {
      const row = element("div", "appointment");
      const customer = element("strong");
      customer.textContent = name;
      row.append(customer, keepLastWords(" · 10:30 · Onaylandı"));
      list.append(row);
    }

    if (view === "caught") {
      const customerMessage = element("p", "customer-message",
        `${name}: Ben gelmiştim, ${game.sport ? "dersim yok?" : "randevum yok?"}`);
      customerMessage.id = "customer-message";
      const goal = element("p", "goal", "AppLab'de AI hata yapar; sen yakalar, düzelttirirsin.");
      goal.id = "goal-sentence";
      body.append(
        customerMessage,
        catchBanner(game.sport ? "AI yanıldı: dersin kayboldu" : "AI yanıldı: randevun kayboldu", "catch-banner"),
        goal,
        beforeAfter(true),
      );
    }
  }

  function renderEvidence(body) {
    const { key } = game.current;
    const { caught, seen } = game.state;
    const { claim, evidence } = chapterContent[key];
    body.append(ai(claim, caught));
    appendTask(body);
    if (caught) body.append(catchBanner("AI yanıldı"), beforeAfter(true));

    const group = element("div", "evidence-group");
    evidence.forEach(([value, observation], index) => {
      const inspected = seen.has(value);
      const button = choice(index === 0 ? "Önce" : "Şimdi", inspected ? "icon-check" : "icon-arrow", () => {
        if (!game.inspect(value)) return;
        draw({ focus: game.state.caught ? "primary" : "evidence" });
      });
      button.setAttribute(`data-${key}-evidence`, value);
      button.setAttribute("aria-pressed", String(inspected));
      button.disabled = caught;

      button.firstElementChild.classList.add("evidence-label");
      const detail = element("span", "", observation);
      detail.dataset.observation = "";
      button.append(detail);
      if (inspected) button.append(element("span", "inspected", "İncelendi"));
      group.append(button);
    });
    body.append(group);
  }

  function renderDiscovery(body) {
    appendTask(body);
    const { chapter, key } = game.current;
    const { flow, findings } = chapterContent[key];
    const panel = element("div", "xray");
    panel.id = screenId(chapter, "xray-panel");
    panel.hidden = game.view !== "open";
    if (!panel.hidden) {
      const stages = element("ol", "flow");
      for (const [name, text] of flow) {
        const row = element("li");
        row.append(element("strong", "", name), element("span", "", game.sport ? text.replace("Randevu", "Ders") : text));
        stages.append(row);
      }
      const notes = findings.map(note => element("p", "finding", game.sport ? note.replace("randevu", "ders") : note));
      if (key === "b1") panel.append(...notes, stages);
      else panel.append(stages, ...notes);
    } else {
      body.append(beforeAfter());
    }
    body.append(panel);
  }

  function attemptLabel(attempt) {
    const line = element("p", "attempt", `Deneme ${attempt}`);
    line.dataset.attempt = String(attempt);
    line.hidden = attempt === 1;
    return line;
  }

  function fieldOption(field, option) {
    const text = requestData[game.current.key][field][option][0];
    if (!game.sport || field !== 0) return text;
    return text
      .replace("Randevu ekranının", "Ders ekranının")
      .replace("Randevuların kaybolmasını önle", "Ders kayıtlarının kaybolmasını önle");
  }

  function requestResult(state) {
    const list = element("ol", "field-results");
    state.result.fields.forEach(({ pass, reason }, index) => {
      const row = element("li", "field-result");
      row.dataset.fieldIndex = String(index);
      row.dataset.pass = String(pass);
      const status = element("span", "field-status", pass ? "Uygun" : "Uymadı");
      status.prepend(icon(pass ? "icon-check" : "icon-cross"));
      const heading = element("div", "field-result-heading");
      heading.append(element("strong", "", requestFields[index]), status);
      row.append(
        heading,
        element("p", "field-selection", fieldOption(index, state.values[index])),
        element("p", "field-reason", reason),
      );
      list.append(row);
    });
    return list;
  }

  function markTried(button) {
    button.dataset.tried = "true";
    button.disabled = true;
    button.firstElementChild.append(element("span", "tried-label", "Denendi"));
  }

  function renderRequest(body) {
    const state = game.state.request;
    appendTask(body);
    const builder = element("div", "request-builder");
    builder.id = screenId(game.current.chapter, "request-builder");
    body.append(builder);
    builder.append(attemptLabel(state.attempt));

    if (state.result) {
      builder.append(requestResult(state));
      return;
    }

    const filled = state.values.filter(value => value !== null).length;
    builder.append(element("p", "request-count", `${filled}/4 alan`));
    if (filled) {
      const summary = element("ul", "request-summary");
      state.values.forEach((value, index) => {
        if (value !== null) summary.append(labeledLine("li", `${requestFields[index]}:`, fieldOption(index, value)));
      });
      builder.append(summary);
    }

    if (game.view === "summary") {
      builder.append(secondary("Son alanı düzelt", null, () => {
        if (game.editLastField()) draw({ focus: "field" });
      }));
      return;
    }

    const field = state.values.indexOf(null);
    const title = element("h2", "field-title", requestFields[field]);
    title.tabIndex = -1;
    title.id = `${builder.id}-title`;
    const group = element("div", "choice-group");
    group.setAttribute("role", "group");
    group.setAttribute("aria-labelledby", title.id);
    requestData[game.current.key][field].forEach((_, option) => {
      const tried = state.tried[field].has(option);
      const button = choice(fieldOption(field, option), tried ? "icon-cross" : "icon-arrow", () => {
        if (game.selectField(field, option)) draw({ focus: game.view === "edit" ? "field" : "primary" });
      });
      button.dataset.requestField = String(field);
      button.dataset.optionIndex = String(option);
      if (tried) markTried(button);
      group.append(button);
    });
    builder.append(title, group);
  }

  function renderSolution(body) {
    const { key, chapter } = game.current;
    const state = game.state.solution;
    const { result, selected, tried } = state;
    body.append(ai(result ? "İki kontrolü de çalıştırdım." : "Üç yol önerdim. Hangisi doğru?", result?.pass === false));
    appendTask(body);
    body.append(attemptLabel(state.attempt));
    const group = element("div", "choice-group solution-group");
    const choices = result ? [selected] : Object.keys(solutions[key]);
    for (const value of choices) {
      const label = solutions[key][value].label;
      const pressed = selected === value;
      const mark = result
        ? result.pass ? "icon-check" : "icon-cross"
        : tried.has(value) ? "icon-cross" : pressed ? "icon-radio-on" : "icon-radio";
      const button = choice(label, mark, () => {
        if (game.selectSolution(value)) draw({ focus: "selected" });
      });
      button.setAttribute(`data-${screenId(chapter, "solution")}`, value);
      button.setAttribute("aria-pressed", String(pressed));
      if (result) {
        button.disabled = true;
        button.dataset.outcome = resultView(result);
        if (!result.pass) button.dataset.tried = "true";
      } else if (tried.has(value)) markTried(button);
      group.append(button);
    }
    body.append(group);

    if (result) {
      const checks = element("ol", "checks");
      checks.id = `${key}-test-result`;
      result.checks.forEach(([pass, text], index) => {
        const row = element("li", "check-row");
        row.dataset.checkIndex = String(index + 1);
        row.dataset.pass = String(pass);
        const mark = icon(pass ? "icon-check" : "icon-cross");
        row.append(mark, element("span", "visually-hidden", pass ? "Geçti. " : "Geçmedi. "), element("span", "", text));
        checks.append(row);
      });
      body.append(checks);
    }
  }

  function renderRoadmap({ introduction = false } = {}) {
    const road = element("ol", "roadmap");
    if (introduction) {
      road.setAttribute("role", "list");
      road.setAttribute("aria-labelledby", "intro-road-title");
    } else {
      road.dataset.roadmap = "";
    }
    const stops = ["İlk müşterin", "Kaybolan kayıtlar", "Çifte rezervasyon"];
    stops.forEach((name, index) => {
      const status = roadmapStatus(game.chapters, index);
      const stop = element("li", "roadmap-stop");
      stop.dataset[introduction ? "introStop" : "stop"] = String(index + 1);
      stop.dataset.status = status;
      const marker = element("span", "roadmap-marker");
      marker.setAttribute("aria-hidden", "true");
      if (status === "done") marker.append(icon("icon-check"));
      const suffix = introduction ? "" : { done: " — bitti", next: " — sıradaki", later: "" }[status];
      stop.append(marker, element("span", "", name + suffix));
      road.append(stop);
    });
    return road;
  }

  function renderComplete(body) {
    const { key } = game.current;
    appendTask(body);

    const count = game.chapters.filter(chapter => chapter.caught).length;
    const badges = element("div", "badges");
    badges.dataset.badges = "";
    badges.setAttribute("role", "img");
    badges.setAttribute("aria-label", `Yakalanan hata ${count}/3`);
    badges.append(element("strong", "", "Yakalanan hata"));
    game.chapters.forEach((chapter, index) => {
      const badge = element("span", "badge");
      badge.dataset.badge = String(index + 1);
      badge.dataset.earned = String(chapter.caught);
      badge.setAttribute("aria-hidden", "true");
      badges.append(badge);
    });

    const road = renderRoadmap();

    const lesson = element("div", "lesson");
    const prefixes = ["Öğrendin:", "Neden önemli:", "Gerçek hayatta sor:"];
    chapterContent[key].lesson.forEach((sentence, index) => {
      lesson.append(labeledLine("p", prefixes[index], sentence));
    });
    body.append(badges, road, lesson);
  }

  function renderGate(body) {
    const question = game.view === "question";
    byId("b3-kapi-title").textContent = question ? "Ödemeye hazır mısın?" : "Bu bir araştırma testiydi";
    appendTask(body);
    const wrapper = element("div", "gate");
    wrapper.id = "b3-sahte-kapi-yeri";
    const intents = element("div", "gate-actions");
    intents.id = "b3-kapi-secimler";
    intents.hidden = !question;
    const explanation = element("div", "gate-explanation");
    explanation.id = "b3-kapi-aciklama";
    explanation.hidden = question;

    if (question) {
      const prompt = element("p", "", gatePrompt);
      prompt.dataset.gatePrompt = "";
      wrapper.append(prompt);
      const choices = [["evet", "Evet, devam bölümlerini istiyorum"], ["simdiDegil", "Şimdi değil"]];
      for (const [key, label] of choices) {
        const button = choice(label, "icon-arrow", () => {
          if (game.answerGate(key)) draw({ focus: "explanation" });
        });
        button.dataset.gateChoice = key;
        intents.append(button);
      }
    } else {
      const copy = element("p", "gate-disclosure", gateExplanation);
      copy.tabIndex = -1;
      const returns = element("div", "gate-returns");
      returns.append(secondary("Bölüm 2'ye dön", "b2-start"), secondary("Bölüm 1'e dön", "start"));
      explanation.append(copy, returns);
    }
    wrapper.append(intents, explanation);
    body.append(wrapper);
  }

  function renderChrome() {
    const { chapter, step, kind } = game.current;
    const gate = kind === "gate";
    byId("chapter-label").textContent = `Bölüm ${chapter}/3`;
    byId("progress-label").textContent = `Bölüm ${chapter} · Adım ${step}/5 · ${gate ? "Kapı" : stepLabels[step - 1]}`;
    for (const segment of doc.querySelectorAll("[data-segment]")) {
      const number = Number(segment.dataset.segment);
      segment.classList.toggle("is-current", number === chapter);
      for (const mark of segment.querySelectorAll("[data-step-mark]")) {
        const index = Number(mark.dataset.stepMark);
        mark.dataset.fill = progressFill(game, number, index);
        if (!gate && number === chapter && index === step) mark.setAttribute("aria-current", "step");
        else mark.removeAttribute("aria-current");
      }
    }

    const gateNode = doc.querySelector("[data-gate-node]");
    gateNode.hidden = chapter !== 3;
    gateNode.dataset.fill = gate ? "current" : "empty";
    if (gate) gateNode.setAttribute("aria-current", "step");
    else gateNode.removeAttribute("aria-current");

    const process = processOf(game);
    const nodes = [...byId("process-map").querySelectorAll("[data-process]")];
    const activeIndex = nodes.findIndex(node => node.dataset.process === process);
    // Dene comes up again after the player has reached Düzelt in İste.
    const reachedIndex = step >= 3 ? nodes.length - 1 : activeIndex;
    nodes.forEach((node, index) => {
      const active = index === activeIndex;
      node.dataset.state = active ? "active" : index <= reachedIndex ? "done" : "todo";
      node.classList.toggle("is-active", active);
      if (active) node.setAttribute("aria-current", "step");
      else node.removeAttribute("aria-current");
    });
  }

  function renderScenario() {
    const card = byId("scenario-card");
    const [person, goal, outcome] = card.querySelectorAll("[data-scenario-value]");
    const content = chapterContent[game.current.key];
    const values = game.sport ? sportsScenario : content.scenario;
    const { caught } = game.state;
    const outcomeRow = card.querySelector('[data-scenario-row="bozulan"]');
    outcomeRow.dataset.state = caught ? "caught" : "pending";
    outcomeRow.querySelector("strong").textContent = caught ? "Bozulan:" : "Durum:";
    person.textContent = keepLastWords(values[0]);
    goal.textContent = keepLastWords(values[1]);
    outcome.textContent = keepLastWords(caught ? values[2] : content.pending);

    const name = game.current.chapter === 1 ? game.order.name : "";
    if (name) {
      const words = name.split(/\s+/);
      const role = game.sport ? "(üyen)" : "(müşterin)";
      const visibleName = words.length <= 5 ? name : `${words.slice(0, 5).join(" ")}...`;
      const shortLabel = `${visibleName} ${role}`;
      if (words.length > 5) {
        // Keep the full text in the accessibility tree even on generic inline elements.
        const short = element("span", "", shortLabel);
        short.setAttribute("aria-hidden", "true");
        person.replaceChildren(short, element("span", "visually-hidden", `${name} ${role}`));
      } else {
        person.textContent = keepLastWords(shortLabel);
      }
    }
  }

  function renderActions() {
    const { id, kind, chapter } = game.current;
    const action = primaryAction(game);
    const result = game.result;
    const nextResult = result ? resultView(result) : "none";
    const changed = band.dataset.result !== nextResult;
    band.dataset.result = nextResult;
    actionBar.dataset.empty = String(!action);

    if (changed) {
      live.replaceChildren();
      if (result) {
        const mark = icon(result.pass ? "icon-pass" : "icon-fail");
        mark.dataset.resultIcon = "";
        const word = element("h2", "", result.pass ? "Doğru" : "Olmadı");
        word.dataset.resultWord = "";
        const heading = element("div", "result-heading");
        heading.append(mark, word);
        const reason = element("p", "result-reason", result.reason);
        reason.dataset.resultReason = "";
        live.append(heading, reason);
      }
    }

    const canReuse = action && primary && actionBar.dataset.owner === id && !changed && primary.id === (action.id || "");
    if (!canReuse) {
      primary?.remove();
      primary = null;
    }
    actionBar.dataset.owner = id;
    actionSlot.querySelector(".action-note")?.remove();
    if (!action) return;

    if (!primary) {
      primary = element("button", "primary");
      primary.dataset.primary = "";
    }
    primary.id = action.id || "";
    if (!action.id) primary.removeAttribute("id");
    primary.textContent = action.label;
    primary.dataset.state = action.state;
    primary.disabled = action.state === "pasif";
    primary.type = action.form ? "submit" : "button";
    if (action.form) primary.setAttribute("form", action.form);
    if (action.next) primary.dataset.next = action.next;
    else delete primary.dataset.next;
    if (action.controls) {
      primary.setAttribute("aria-controls", action.controls);
      primary.setAttribute("aria-expanded", String(action.expanded));
    }

    const button = primary;
    button.onclick = action.form ? null : event => {
      if (button !== primary || button.disabled || event.detail > 1) return;
      if (action.perform) {
        const focused = doc.activeElement === button;
        if (!game[action.perform]()) return;
        const focus = {
          submit: focused ? "primary" : "",
          retry: "choice",
          finishChapter: "heading",
          refreshBooking: "primary",
        }[action.perform];
        draw({ focus, resetScroll: action.perform !== "openXray" });
      } else if (action.next) enter(action.next);
    };

    const target = result ? band : actionSlot;
    if (button.parentElement !== target) target.append(button);
    let hintText;
    if (kind === "solution" && action.state === "pasif") hintText = "Birini seç";
    if (kind === "start" && game.view === "inspect") {
      hintText = game.state.seen.size === 0 ? "İki izi de incele" : "Diğer izi de incele";
    }
    if (hintText) {
      const hint = element("div", "action-note");
      hint.append(element("p", "hint", hintText));
      actionSlot.prepend(hint);
    }
    if (kind === "complete") {
      const suffix = ["1'i", "2'yi", "3'ü"][chapter - 1];
      const restart = element("div", "action-note");
      restart.append(secondary(`Bölüm ${suffix} yeniden başlat`, screenId(chapter, "start")));
      actionSlot.prepend(restart);
    }
  }

  function draw({ focus, resetScroll = true } = {}) {
    const active = byId(game.current.id);
    if (screen !== active) {
      screen.classList.remove("active");
      screen.hidden = true;
      screen.querySelector("[data-body]").replaceChildren();
      screen = active;
      screen.classList.add("active");
      screen.hidden = false;
    }
    screen.dataset.view = game.view;
    const body = screen.querySelector("[data-body]");
    body.replaceChildren();
    const renderers = {
      start: game.current.chapter === 1 ? renderOrder : renderEvidence,
      discovery: renderDiscovery,
      request: renderRequest,
      solution: renderSolution,
      complete: renderComplete,
      gate: renderGate,
    };
    renderers[game.current.kind](body);
    renderChrome();
    renderScenario();
    renderActions();
    if (resetScroll) content.scrollTop = 0;

    const selectors = {
      heading: "h1",
      field: ".field-title",
      choice: ".choice:not(:disabled)",
      selected: ".choice[aria-pressed='true']",
      evidence: ".choice[aria-pressed='false']",
      explanation: ".gate-disclosure",
    };
    const focusTarget = focus === "primary" ? primary : focus ? screen.querySelector(selectors[focus]) : null;
    focusTarget?.focus({ preventScroll: true });
    if (focusTarget && focus !== "heading" && focus !== "primary") {
      const bounds = focusTarget.getBoundingClientRect();
      const area = content.getBoundingClientRect();
      if (bounds.bottom > area.bottom || bounds.top < area.top) {
        focusTarget.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    }
  }

  function enter(next, { focus = "heading" } = {}) {
    if (game.enter(next)) draw({ focus });
  }

  function openOrder() {
    intro.hidden = true;
    intro.inert = true;
    delete intro.dataset.focusInput;
    app.dataset.mode = "game";
    for (const root of gameChrome) root.hidden = false;
    for (const root of gameRoots) root.inert = false;
    start.classList.add("active");
    start.hidden = false;
    enter("start", { focus: null });
    app.hidden = false;
    byId("start-title").focus({ preventScroll: true });
  }

  doc.defaultView.applabKapiSayac = game.gateCounts;
  let introSeen = false;
  try {
    introSeen = doc.defaultView.localStorage.getItem("applab-intro-seen") === "1";
  } catch {
    // A blocked store defaults to the first-visit view.
  }

  if (introSeen) {
    openOrder();
  } else {
    app.dataset.mode = "intro";
    for (const root of gameRoots) {
      root.hidden = true;
      root.inert = true;
    }
    start.classList.remove("active");
    byId("intro-road-title").after(renderRoadmap({ introduction: true }));
    intro.dataset.focusInput = "initial";
    intro.addEventListener("keydown", event => {
      if (event.isTrusted && !event.altKey && !event.ctrlKey && !event.metaKey) {
        intro.dataset.focusInput = "keyboard";
      }
    }, true);
    intro.addEventListener("pointerdown", () => {
      intro.dataset.focusInput = "pointer";
    }, true);
    intro.querySelector("[data-intro-start]").addEventListener("click", () => {
      if (app.dataset.mode !== "intro") return;
      try {
        doc.defaultView.localStorage.setItem("applab-intro-seen", "1");
      } catch {
        // Storage is optional for starting the game.
      }
      openOrder();
    });
    intro.hidden = false;
    app.hidden = false;
    byId("intro-title").focus({ preventScroll: true });
  }
}

if (typeof document !== "undefined") mountApp(document);
