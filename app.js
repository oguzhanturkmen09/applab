(() => {
  "use strict";

  const screens = [...document.querySelectorAll(".screen")];
  const progressNames = {
    start: "Başlangıç", booking: "1 / 7", problem: "2 / 7", discovery: "3 / 7",
    request: "4 / 7", solution: "5 / 7", test: "6 / 7", transfer: "7 / 7", complete: "Bölüm 1 tamamlandı",
    "b2-start": "Bölüm 2", "b2-problem": "1 / 4", "b2-discovery": "2 / 4",
    "b2-request": "3 / 4", "b2-test": "4 / 4", "b2-complete": "Bölüm 2 tamamlandı",
    "b3-start": "Bölüm 3", "b3-problem": "1 / 4", "b3-discovery": "2 / 4",
    "b3-request": "3 / 4", "b3-test": "4 / 4", "b3-complete": "Bölüm 3 tamamlandı"
  };
  const state = { time: "10:30", evidence: new Set(), storageSeen: new Set(), solution: "", transfer: "" };

  function show(id) {
    screens.forEach((screen) => screen.classList.toggle("active", screen.id === id));
    document.getElementById("progress").textContent = progressNames[id];
    window.scrollTo(0, 0);
    const heading = document.querySelector(`#${id} h1`);
    if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus(); }
  }

  document.querySelectorAll("[data-next]").forEach((button) => {
    button.addEventListener("click", () => show(button.dataset.next));
  });

  document.getElementById("booking-form").addEventListener("submit", (event) => {
    event.preventDefault();
    state.time = document.getElementById("time").value;
    document.getElementById("appointment").innerHTML = `<strong>Deneme müşterisi</strong><span>${state.time} · Onaylandı</span>`;
    document.getElementById("appointment").classList.remove("hidden");
    document.getElementById("booking-success").classList.remove("hidden");
    document.getElementById("to-refresh").classList.remove("hidden");
    document.getElementById("saved-time").textContent = `${state.time} · Onaylandı`;
    document.getElementById("test-time").textContent = `${state.time} · Onaylandı`;
  });

  document.getElementById("refresh-once").addEventListener("click", () => {
    document.getElementById("refresh-content").innerHTML = "<p class='subtle'>Bugün için kayıt bulunamadı.</p>";
    document.getElementById("lost-message").classList.remove("hidden");
    document.getElementById("investigate").classList.remove("hidden");
  });

  document.querySelectorAll("[data-evidence]").forEach((button) => {
    button.addEventListener("click", () => {
      state.evidence.add(button.dataset.evidence);
      button.classList.add("seen");
      button.setAttribute("aria-pressed", "true");
      document.getElementById("evidence-status").textContent = `${state.evidence.size} / 2 kanıt incelendi`;
      if (state.evidence.size === 2) document.getElementById("open-discovery").classList.remove("hidden");
    });
  });

  document.getElementById("xray-toggle").addEventListener("click", (event) => {
    const open = event.currentTarget.getAttribute("aria-expanded") === "true";
    event.currentTarget.setAttribute("aria-expanded", String(!open));
    event.currentTarget.innerHTML = `<span aria-hidden="true">◎</span> X-Ray Mode'u ${open ? "aç" : "kapat"}`;
    document.getElementById("xray-panel").classList.toggle("hidden", open);
    document.getElementById("storage-area").classList.toggle("hidden", open);
  });

  const impacts = {
    memory: ["Geçici bellek", false, false, "Yenilemeyle sıfırlanır."],
    browser: ["Bu tarayıcıda sakla", true, false, "Aynı cihaz için geçerli bir seçimdir."],
    shared: ["Paylaşılan işletme kaydı", true, true, "İki kabul testini de karşılar."]
  };
  document.querySelectorAll("[data-storage]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-storage]").forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
      const value = button.dataset.storage;
      state.storageSeen.add(value);
      const info = impacts[value];
      const mark = (pass) => `<span class="${pass ? "pass" : "fail"}">${pass ? "Geçer" : "Geçmez"}</span>`;
      const impact = document.getElementById("impact");
      impact.innerHTML = `<strong>${info[0]}</strong><div><span>Aynı cihazda yenileme</span>${mark(info[1])}</div><div><span>Farklı cihazdan erişim</span>${mark(info[2])}</div><small>${info[3]}</small>`;
      impact.classList.remove("hidden");
      if (state.storageSeen.size === 3) document.getElementById("to-request").classList.remove("hidden");
    });
  });

  document.getElementById("request-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.currentTarget.reportValidity()) show("solution");
  });

  document.querySelectorAll("[data-solution]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-solution]").forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
      state.solution = button.dataset.solution;
      const shared = state.solution === "shared";
      const result = document.getElementById("prediction");
      result.innerHTML = shared
        ? "<strong>Tahmin:</strong> İki kabul testi de geçer. Bu talep için uygun."
        : "<strong>Tahmin:</strong> Yenileme testi geçer; farklı cihaz testi geçmez. Yalnız tek cihaz ihtiyacı olsaydı yeterliydi.";
      result.classList.remove("hidden");
      const apply = document.getElementById("apply-solution");
      apply.classList.toggle("hidden", !shared);
    });
  });

  document.getElementById("apply-solution").addEventListener("click", () => show("test"));
  document.getElementById("test-refresh").addEventListener("click", () => {
    document.getElementById("test-appointment").classList.remove("hidden");
    const check = document.getElementById("check-refresh");
    check.classList.add("passed");
    check.innerHTML = "<span>✓</span><p><strong>Aynı cihazda yenile</strong><small>Geçti: randevu listede kaldı</small></p>";
    document.getElementById("other-device").classList.remove("hidden");
    document.querySelector("#check-device small").textContent = "Test edilmeye hazır";
  });
  document.getElementById("other-device").addEventListener("click", () => {
    const check = document.getElementById("check-device");
    check.classList.add("passed");
    check.innerHTML = "<span>✓</span><p><strong>Farklı cihazdan eriş</strong><small>Geçti: aynı işletme randevusu göründü</small></p>";
    document.getElementById("to-transfer").classList.remove("hidden");
  });

  document.querySelectorAll("[data-transfer]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-transfer]").forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
      state.transfer = button.dataset.transfer;
      const shared = state.transfer === "shared";
      const result = document.getElementById("transfer-result");
      result.innerHTML = shared
        ? "<strong>Uygun seçim.</strong> Liste kalır ve telefonla tablet aynı kaydı görür."
        : "<strong>İhtiyacın bir kısmı eksik.</strong> Liste bu cihazda kalır; tablette aynı liste görünmez. Tarayıcı depolaması tek cihazlı bir liste için uygun olabilirdi.";
      result.classList.remove("hidden");
      document.getElementById("reopen-list").classList.toggle("hidden", !shared);
    });
  });
  document.getElementById("reopen-list").addEventListener("click", () => {
    document.getElementById("transfer-check").classList.remove("hidden");
    document.getElementById("finish").classList.remove("hidden");
    document.getElementById("reopen-list").disabled = true;
  });
  document.getElementById("restart").addEventListener("click", () => window.location.reload());

  const b2Evidence = new Set();
  document.querySelectorAll("[data-b2-evidence]").forEach((button) => {
    button.addEventListener("click", () => {
      b2Evidence.add(button.dataset.b2Evidence);
      button.classList.add("seen");
      button.setAttribute("aria-pressed", "true");
      document.getElementById("b2-evidence-status").textContent = `${b2Evidence.size} / 2 kanıt incelendi`;
      if (b2Evidence.size === 2) document.getElementById("b2-to-xray").classList.remove("hidden");
    });
  });

  document.getElementById("b2-xray-toggle").addEventListener("click", (event) => {
    const open = event.currentTarget.getAttribute("aria-expanded") === "true";
    event.currentTarget.setAttribute("aria-expanded", String(!open));
    event.currentTarget.innerHTML = `<span aria-hidden="true">◎</span> X-Ray Mode'u ${open ? "aç" : "kapat"}`;
    document.getElementById("b2-xray-panel").classList.toggle("hidden", open);
    document.getElementById("b2-finding-actions").classList.toggle("hidden", open);
  });

  document.getElementById("b2-request-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.currentTarget.reportValidity()) show("b2-test");
  });

  document.getElementById("b2-apply").addEventListener("click", (event) => {
    event.currentTarget.disabled = true;
    event.currentTarget.textContent = "Düzeltme uygulandı";
    document.getElementById("b2-tests").classList.remove("hidden");
  });

  document.getElementById("b2-test-storage").addEventListener("click", (event) => {
    const check = document.getElementById("b2-check-storage");
    check.classList.add("passed");
    check.innerHTML = "<span>✓</span><p><strong>Depolamadaki kayıtlar</strong><small>Geçti: 10:30 ve 14:30 bulundu</small></p>";
    event.currentTarget.disabled = true;
    document.getElementById("b2-test-ui").classList.remove("hidden");
    document.querySelector("#b2-check-ui small").textContent = "Kontrol edilmeye hazır";
  });

  document.getElementById("b2-test-ui").addEventListener("click", (event) => {
    const check = document.getElementById("b2-check-ui");
    check.classList.add("passed");
    check.innerHTML = "<span>✓</span><p><strong>Takvimdeki kayıtlar</strong><small>Geçti: iki randevu da görünüyor</small></p>";
    event.currentTarget.disabled = true;
    document.getElementById("b2-restored").classList.remove("hidden");
    document.getElementById("b2-finish").classList.remove("hidden");
  });

  const b3Evidence = new Set();
  document.querySelectorAll("[data-b3-evidence]").forEach((button) => {
    button.addEventListener("click", () => {
      b3Evidence.add(button.dataset.b3Evidence);
      button.classList.add("seen");
      button.setAttribute("aria-pressed", "true");
      document.getElementById("b3-evidence-status").textContent = `${b3Evidence.size} / 2 istek incelendi`;
      if (b3Evidence.size === 2) document.getElementById("b3-to-discovery").classList.remove("hidden");
    });
  });

  document.getElementById("b3-xray-toggle").addEventListener("click", (event) => {
    const open = event.currentTarget.getAttribute("aria-expanded") === "true";
    event.currentTarget.setAttribute("aria-expanded", String(!open));
    event.currentTarget.innerHTML = `<span aria-hidden="true">◎</span> X-Ray Mode'u ${open ? "aç" : "kapat"}`;
    document.getElementById("b3-xray-panel").classList.toggle("hidden", open);
    document.getElementById("b3-finding-actions").classList.toggle("hidden", open);
  });

  document.getElementById("b3-request-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.currentTarget.reportValidity()) show("b3-test");
  });

  document.getElementById("b3-apply-rule").addEventListener("click", (event) => {
    event.currentTarget.disabled = true;
    event.currentTarget.textContent = "Kural uygulandı";
    document.getElementById("b3-tests").classList.remove("hidden");
  });

  document.getElementById("b3-test-same-time").addEventListener("click", (event) => {
    const check = document.getElementById("b3-check-same");
    check.classList.add("passed");
    check.innerHTML = "<span>✓</span><p><strong>10:30 için ikinci istek reddedildi</strong><small>Bu saat dolu. Başka bir saat seç.</small></p>";
    event.currentTarget.disabled = true;
    document.getElementById("b3-test-other-time").classList.remove("hidden");
    document.querySelector("#b3-check-other small").textContent = "Test edilmeye hazır";
  });

  document.getElementById("b3-test-other-time").addEventListener("click", (event) => {
    const check = document.getElementById("b3-check-other");
    check.classList.add("passed");
    check.innerHTML = "<span>✓</span><p><strong>11:00 isteği kabul edildi</strong><small>Farklı saat için randevu oluşturuldu.</small></p>";
    event.currentTarget.disabled = true;
    document.getElementById("b3-final-calendar").classList.remove("hidden");
    document.getElementById("b3-finish").classList.remove("hidden");
  });
})();
