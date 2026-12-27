import type { ExtensionSettings } from './types';

const DEFAULT_MODELS = [
  { name: 'gemini-3.5-flash-lite', displayName: 'Gemini 3.5 Flash-Lite' },
  { name: 'gemini-3.8-flash', displayName: 'Gemini 3.8 Flash' },
  { name: 'gemini-3.6-flash', displayName: 'Gemini 3.6 Flash' },
  { name: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash-Lite' }
];

const form = document.getElementById('optionsForm') as HTMLFormElement | null;
const geminiKeyInput = document.getElementById('geminiKeyInput') as HTMLInputElement | null;
const braveKeyInput = document.getElementById('braveKeyInput') as HTMLInputElement | null;
const geminiModelSelect = document.getElementById('geminiModelSelect') as HTMLSelectElement | null;
const autoClassifyCheck = document.getElementById('autoClassifyCheck') as HTMLInputElement | null;
const decisionFastPathCheck = document.getElementById('decisionFastPathCheck') as HTMLInputElement | null;
const statusMessage = document.getElementById('statusMessage');
const toggleGeminiKeyBtn = document.getElementById('toggleGeminiKeyBtn');
const toggleBraveKeyBtn = document.getElementById('toggleBraveKeyBtn');

let loadedSettings: ExtensionSettings | null = null;

function setStatus(text: string, type: 'success' | 'error' | '' = ''): void {
  if (!statusMessage) return;
  statusMessage.textContent = text;
  statusMessage.className = type ? `status ${type}` : 'status';
}

function wireVisibilityToggle(btn: HTMLElement | null, input: HTMLInputElement | null, keyLabel: string): void {
  if (!btn || !input) return;
  btn.addEventListener('click', () => {
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    btn.textContent = isPassword ? 'Hide' : 'Show';
    btn.setAttribute('aria-pressed', String(isPassword));
    btn.setAttribute('aria-label', `${isPassword ? 'Hide' : 'Show'} ${keyLabel}`);
  });
}

function populateModels(settings: ExtensionSettings): void {
  if (!geminiModelSelect) return;
  const models =
    Array.isArray(settings.discoveredModels) && settings.discoveredModels.length > 0
      ? settings.discoveredModels
      : DEFAULT_MODELS;

  geminiModelSelect.innerHTML = '';
  for (const m of models) {
    const opt = document.createElement('option');
    opt.value = m.name;
    opt.textContent = `${m.displayName || m.name} (${m.name})`;
    if (m.name === (settings.geminiModel || 'gemini-3.5-flash-lite')) {
      opt.selected = true;
    }
    geminiModelSelect.appendChild(opt);
  }
}

function loadSettings(): void {
  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response: ExtensionSettings & { error?: string }) => {
    if (chrome.runtime.lastError || !response || response.error) {
      setStatus(chrome.runtime.lastError?.message || response?.error || 'Failed to load settings.', 'error');
      return;
    }
    loadedSettings = response;
    if (geminiKeyInput) geminiKeyInput.value = response.geminiApiKey || '';
    if (braveKeyInput) braveKeyInput.value = response.braveApiKey || '';
    populateModels(response);
    if (autoClassifyCheck) autoClassifyCheck.checked = response.autoClassify !== false;
    if (decisionFastPathCheck) decisionFastPathCheck.checked = response.useDecisionFastPath !== false;
  });
}

wireVisibilityToggle(toggleGeminiKeyBtn, geminiKeyInput, 'Google Gemini API key');
wireVisibilityToggle(toggleBraveKeyBtn, braveKeyInput, 'Brave Search API key');

if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    setStatus('Saving...', '');

    const nextSettings: ExtensionSettings = {
      geminiApiKey: geminiKeyInput?.value.trim() || '',
      geminiModel: geminiModelSelect?.value || 'gemini-3.5-flash-lite',
      geminiFallbackModels: loadedSettings?.geminiFallbackModels || ['gemini-3.8-flash'],
      discoveredModels: loadedSettings?.discoveredModels,
      braveApiKey: braveKeyInput?.value.trim() || '',
      autoClassify: autoClassifyCheck?.checked ?? true,
      useDecisionFastPath: decisionFastPathCheck?.checked ?? true,
      decisionConfidenceThreshold: loadedSettings?.decisionConfidenceThreshold ?? 0.75
    };

    chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', settings: nextSettings }, (res: { success?: boolean; error?: string }) => {
      if (chrome.runtime.lastError || !res || res.success === false) {
        setStatus(chrome.runtime.lastError?.message || res?.error || 'Failed to save settings.', 'error');
        return;
      }
      loadedSettings = nextSettings;
      setStatus('Settings saved ✓', 'success');
      setTimeout(() => {
        if (statusMessage?.textContent === 'Settings saved ✓') {
          setStatus('');
        }
      }, 2500);
    });
  });
}

loadSettings();
