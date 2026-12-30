"use strict";

const APP_VERSION = "2026-12-30-v7";
const SETTLE_MS = 300;
const NAME_LIMIT = 28;

const COLORS = {
  adacayi: { id: "adacayi", label: "Adaçayı", hex: "#1F6F54" },
  kiremit: { id: "kiremit", label: "Kiremit", hex: "#B84A39" },
  gece: { id: "gece", label: "Gece Laciverti", hex: "#1E3A5F" },
  murdu: { id: "murdu", label: "Mürdüm", hex: "#6B2D5C" },
  komur: { id: "komur", label: "Kömür", hex: "#211D2A" },
};

const TIMES_DEFAULT = ["11:00", "12:30", "14:00", "15:30", "17:00", "18:30"];
const SAMPLE_NAMES = ["Selin", "Kerem", "Deniz"];

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function keepLastWords(text) {
  if (String(text).length < 32) return text;
  return text.replace(/(\S)\s+(?=\S+\s*$)/u, "$1\u00a0");
}

function fold(text) {
  return String(text || "").toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();
}

function normalizeSpaces(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function createGame(options) {
  const opts = options || {};
  const onChange = opts.onChange || function () {};
  const state = {
    screen: "01",
    salon: { name: "", color: "adacayi" },
  };
  function emit() { onChange(state); }
  return { state, emit };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    APP_VERSION,
    SETTLE_MS,
    NAME_LIMIT,
    COLORS,
    TIMES_DEFAULT,
    SAMPLE_NAMES,
    hasOwn,
    keepLastWords,
    fold,
    normalizeSpaces,
    createGame,
  };
}

function mountApp(doc) {
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const app = byId("app");
  if (!app) return;
  let settleTimer = null;

  function settle() {
    app.dataset.settling = "";
    if (settleTimer) win.clearTimeout(settleTimer);
    settleTimer = win.setTimeout(() => {
      delete app.dataset.settling;
      settleTimer = null;
    }, SETTLE_MS);
  }

  app.addEventListener("mousedown", event => {
    const field = event.target && event.target.closest && event.target.closest("input, textarea");
    if (event.detail > 1 && !field) event.preventDefault();
  });

  createGame();
  settle();
}

if (typeof document !== "undefined") mountApp(document);
