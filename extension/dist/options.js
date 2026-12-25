"use strict";
(() => {
  // src/extension/options.ts
  var DEFAULT_MODELS = [
    { name: "gemini-3.5-flash-lite", displayName: "Gemini 3.5 Flash-Lite" },
    { name: "gemini-3.8-flash", displayName: "Gemini 3.8 Flash" },
    { name: "gemini-3.6-flash", displayName: "Gemini 3.6 Flash" },
    { name: "gemini-2.5-flash-lite", displayName: "Gemini 2.5 Flash-Lite" }
  ];
  var form = document.getElementById("optionsForm");
  var geminiKeyInput = document.getElementById("geminiKeyInput");
  var braveKeyInput = document.getElementById("braveKeyInput");
  var geminiModelSelect = document.getElementById("geminiModelSelect");
  var autoClassifyCheck = document.getElementById("autoClassifyCheck");
  var decisionFastPathCheck = document.getElementById("decisionFastPathCheck");
  var statusMessage = document.getElementById("statusMessage");
  var toggleGeminiKeyBtn = document.getElementById("toggleGeminiKeyBtn");
  var toggleBraveKeyBtn = document.getElementById("toggleBraveKeyBtn");
  var loadedSettings = null;
  function setStatus(text, type = "") {
    if (!statusMessage) return;
    statusMessage.textContent = text;
    statusMessage.className = type ? `status ${type}` : "status";
  }
  function wireVisibilityToggle(btn, input) {
    if (!btn || !input) return;
    btn.addEventListener("click", () => {
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? "Hide" : "Show";
    });
  }
  function populateModels(settings) {
    if (!geminiModelSelect) return;
    const models = Array.isArray(settings.discoveredModels) && settings.discoveredModels.length > 0 ? settings.discoveredModels : DEFAULT_MODELS;
    geminiModelSelect.innerHTML = "";
    for (const m of models) {
      const opt = document.createElement("option");
      opt.value = m.name;
      opt.textContent = `${m.displayName || m.name} (${m.name})`;
      if (m.name === (settings.geminiModel || "gemini-3.5-flash-lite")) {
        opt.selected = true;
      }
      geminiModelSelect.appendChild(opt);
    }
  }
  function loadSettings() {
    chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (response) => {
      if (chrome.runtime.lastError || !response || response.error) {
        setStatus(chrome.runtime.lastError?.message || response?.error || "Failed to load settings.", "error");
        return;
      }
      loadedSettings = response;
      if (geminiKeyInput) geminiKeyInput.value = response.geminiApiKey || "";
      if (braveKeyInput) braveKeyInput.value = response.braveApiKey || "";
      populateModels(response);
      if (autoClassifyCheck) autoClassifyCheck.checked = response.autoClassify !== false;
      if (decisionFastPathCheck) decisionFastPathCheck.checked = response.useDecisionFastPath !== false;
    });
  }
  wireVisibilityToggle(toggleGeminiKeyBtn, geminiKeyInput);
  wireVisibilityToggle(toggleBraveKeyBtn, braveKeyInput);
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      setStatus("Saving...", "");
      const nextSettings = {
        geminiApiKey: geminiKeyInput?.value.trim() || "",
        geminiModel: geminiModelSelect?.value || "gemini-3.5-flash-lite",
        geminiFallbackModels: loadedSettings?.geminiFallbackModels || ["gemini-3.8-flash"],
        discoveredModels: loadedSettings?.discoveredModels,
        braveApiKey: braveKeyInput?.value.trim() || "",
        autoClassify: autoClassifyCheck?.checked ?? true,
        useDecisionFastPath: decisionFastPathCheck?.checked ?? true,
        decisionConfidenceThreshold: loadedSettings?.decisionConfidenceThreshold ?? 0.75
      };
      chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", settings: nextSettings }, (res) => {
        if (chrome.runtime.lastError || !res || res.success === false) {
          setStatus(chrome.runtime.lastError?.message || res?.error || "Failed to save settings.", "error");
          return;
        }
        loadedSettings = nextSettings;
        setStatus("Settings saved \u2713", "success");
        setTimeout(() => {
          if (statusMessage?.textContent === "Settings saved \u2713") {
            setStatus("");
          }
        }, 2500);
      });
    });
  }
  loadSettings();
})();
//# sourceMappingURL=options.js.map
