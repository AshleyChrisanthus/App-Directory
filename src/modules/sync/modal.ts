import { syncManager } from './sync-manager';
import { DEFAULT_CLOUDFLARE_WORKER_URL, validateSyncEndpoint } from './backend';
import { generateQrSvg } from './qr';
import { QrCameraScanner } from './scanner';
import { escapeHtml, showToast } from '../../utils/dom';
import { modalDialogController } from '../../utils/dialog';
import { clearFormErrors, setFieldError } from '../../utils/formValidation';

let scanner: QrCameraScanner | null = null;

export function openSyncModal(): void {
  const backdrop = document.getElementById('syncModalBackdrop');
  if (!backdrop) return;
  const dialogEl = backdrop.querySelector<HTMLElement>('.sync-modal-dialog') || backdrop;

  renderSyncModalContent();
  backdrop.classList.add('active');

  const unsubscribe = syncManager.onStatusChange(() => {
    if (backdrop.classList.contains('active')) {
      renderSyncModalContent();
    }
  });

  (backdrop as any).__cleanup = () => {
    unsubscribe();
    if (scanner) {
      scanner.stop();
      scanner = null;
    }
  };

  modalDialogController.open({
    backdropEl: backdrop,
    dialogEl,
    initialFocus: () => backdrop.querySelector<HTMLElement>('button, input, textarea') || dialogEl,
    onRequestClose: closeSyncModal
  });
}

export function closeSyncModal(): void {
  const backdrop = document.getElementById('syncModalBackdrop');
  if (!backdrop) return;

  if ((backdrop as any).__cleanup) {
    (backdrop as any).__cleanup();
  }
  backdrop.classList.remove('active');
  modalDialogController.close(backdrop);
}

function renderSyncModalContent(): void {
  const bodyEl = document.getElementById('syncModalBody');
  if (!bodyEl) return;
  const previousActiveId =
    document.activeElement instanceof HTMLElement && bodyEl.contains(document.activeElement)
      ? document.activeElement.id
      : '';

  const isConfigured = syncManager.isConfigured();
  const config = syncManager.getConfig();
  const status = syncManager.getStatus();
  const pendingPairing = syncManager.getPendingPairing();

  let bodyHtml = '';

  if (pendingPairing) {
    // ── Explicit Pairing Confirmation View ───────────────────
    const replacingWarning = isConfigured && config
      ? `<div style="margin: 12px 0; padding: 10px 12px; border-radius: 8px; background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.35); color: #fca5a5; font-size: 12px;">
          <strong>Warning:</strong> Confirming will replace your currently paired vault (<code>${escapeHtml(config.vaultId)}</code>) and upload your local bookmarks to the server below.
        </div>`
      : '';

    bodyHtml = `
      <div class="sync-intro-banner">
        <div class="sync-intro-text">
          <h3>Confirm Cloud Sync Pairing</h3>
          <p>This link requested to pair your App Directory with an external sync vault. Verify the details below before continuing.</p>
        </div>
      </div>
      ${replacingWarning}
      <div class="sync-form-group" style="margin-top: 12px;">
        <label class="sync-label" for="syncPendingVaultIdInput">Target Vault ID</label>
        <input id="syncPendingVaultIdInput" type="text" class="sync-input" value="${escapeHtml(pendingPairing.vaultId)}" readonly style="font-family: monospace; font-size: 12px;" />
      </div>
      <div class="sync-form-group" style="margin-top: 10px;">
        <label class="sync-label" for="syncPendingEndpointOriginInput">Sync Server Origin</label>
        <input id="syncPendingEndpointOriginInput" type="text" class="sync-input" value="${escapeHtml(pendingPairing.customEndpoint || pendingPairing.endpointOrigin)}" readonly style="font-family: monospace; font-size: 12px;" />
      </div>
      <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
        <button type="button" class="btn btn-ghost" id="btnCancelPendingPairing">Cancel</button>
        <button type="button" class="btn btn-primary" id="btnConfirmPendingPairing">Confirm &amp; Pair</button>
      </div>
    `;
  } else if (!isConfigured) {
    // ── Setup View (Create or Join) ──────────────────────────
    bodyHtml = `
      <div class="sync-intro-banner">
        <div class="sync-intro-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
            <path d="m9 13 2 2 4-4"/>
          </svg>
        </div>
        <div class="sync-intro-text">
          <h3>Zero-Knowledge Cloud Sync</h3>
          <p>Seamlessly synchronize bookmarks, folders, and tags between your desktop and mobile devices. All data is encrypted client-side with <strong>AES-GCM (256-bit)</strong> before leaving your browser.</p>
        </div>
      </div>

      <div class="sync-form-group" style="margin-bottom: 14px;">
        <label class="sync-label" for="syncSetupEndpointInput">Sync Server Endpoint (Cloudflare Worker URL)</label>
        <input
          type="url"
          id="syncSetupEndpointInput"
          class="sync-input"
          placeholder="https://your-sync-worker.workers.dev"
          value="${escapeHtml(DEFAULT_CLOUDFLARE_WORKER_URL)}"
        />
        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
          Deploy <code>server/cloudflare-sync-worker.js</code> and paste your Worker URL here. (Optional if joining with a full QR pairing link.)
        </div>
      </div>

      <div class="sync-actions-grid" id="syncSetupChoices">
        <div class="sync-choice-card" id="btnCreateNewVault">
          <div class="sync-choice-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          </div>
          <h4>Create New Vault</h4>
          <p>Generate a new private encryption vault and get a QR code to pair your phone in 1 second.</p>
          <button type="button" class="btn btn-primary" style="margin-top: 10px; width: 100%;">Create Vault</button>
        </div>

        <div class="sync-choice-card" id="btnJoinExistingVault">
          <div class="sync-choice-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          </div>
          <h4>Join Existing Vault</h4>
          <p>Already created a vault on your other device? Scan a QR code or paste your secret key.</p>
          <button type="button" class="btn btn-secondary" style="margin-top: 10px; width: 100%;">Pair Device</button>
        </div>
      </div>

      <div class="sync-join-form" id="syncJoinForm" style="display: none;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <h4 style="margin: 0; font-size: 15px;">Enter Vault Credentials</h4>
          <button type="button" class="btn btn-ghost btn-sm" id="btnBackToChoices">← Back</button>
        </div>

        <div class="sync-form-group">
          <label class="sync-label" for="syncPairingInput">Pairing Link or Key</label>
          <textarea id="syncPairingInput" class="sync-input" rows="2" placeholder="Paste pairing link or secret key..."></textarea>
        </div>

        <div id="syncScannerContainer" style="display: none; margin-bottom: 12px;">
          <video id="syncCameraVideo" style="width: 100%; border-radius: 8px; background: #000; max-height: 220px;"></video>
          <div style="font-size: 11px; text-align: center; color: var(--text-muted); margin-top: 4px;">Point camera at the QR code on your desktop</div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 12px;">
          <button type="button" class="btn btn-secondary" id="btnStartCamera" style="flex: 1;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Scan QR
          </button>
          <button type="button" class="btn btn-primary" id="btnSubmitJoin" style="flex: 1.5;">Join Vault</button>
        </div>
      </div>
    `;
  } else {
    // ── Active Vault View ────────────────────────────────────
    const pairingUrl = syncManager.getPairingUrl();
    let qrSvg = '';
    try {
      qrSvg = generateQrSvg(pairingUrl, { padding: 2 });
    } catch (err: any) {
      console.warn('[Sync] Failed generating QR SVG:', err);
      qrSvg = `<div style="padding: 24px; text-align: center; color: var(--text-muted); font-size: 13px;">Copy the pairing link below to connect your device.</div>`;
    }

    const lastSyncStr = status.lastSyncedAt
      ? status.lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Never';

    let statusPill = `<span class="sync-badge sync-badge-synced">● Synced</span>`;
    if (status.state === 'syncing') {
      statusPill = `<span class="sync-badge sync-badge-syncing">↻ Syncing…</span>`;
    } else if (status.state === 'offline') {
      statusPill = `<span class="sync-badge sync-badge-offline">○ Offline</span>`;
    } else if (status.state === 'error') {
      statusPill = `<span class="sync-badge sync-badge-error" title="${escapeHtml(status.errorMessage || '')}">⚠ Error</span>`;
    }

    bodyHtml = `
      <div class="sync-status-card">
        <div class="sync-status-header">
          <div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <h4 style="margin: 0; font-size: 15px;">Encrypted Sync Active</h4>
              ${statusPill}
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
              Last synced: ${lastSyncStr} &bull; Provider: Cloudflare Worker
            </div>

          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnManualSync" ${status.state === 'syncing' ? 'disabled' : ''}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="${status.state === 'syncing' ? 'spin' : ''}"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
            Sync Now
          </button>
        </div>
      </div>

      <div class="sync-pair-section">
        <h5 style="margin: 0 0 6px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted);">Pair Mobile Device</h5>
        <p style="font-size: 12px; color: var(--text-secondary); margin: 0 0 12px 0;">Open your phone's camera and scan this code to link devices instantly:</p>

        <div class="sync-qr-wrapper">
          <div class="sync-qr-code">${qrSvg}</div>
        </div>

        <div class="sync-form-group" style="margin-top: 14px;">
          <label class="sync-label" for="syncPairingUrlInput">Pairing URL (Fragment contains secret key):</label>
          <div style="display: flex; gap: 6px;">
            <input type="text" class="sync-input" id="syncPairingUrlInput" value="${escapeHtml(pairingUrl)}" readonly />
            <button type="button" class="btn btn-secondary btn-sm" id="btnCopyPairingUrl" title="Copy pairing URL">Copy</button>
          </div>
        </div>

        <div class="sync-form-group" style="margin-top: 10px;">
          <label class="sync-label" for="syncVaultIdInput">Vault ID:</label>
          <input id="syncVaultIdInput" type="text" class="sync-input" value="${escapeHtml(config?.vaultId || '')}" readonly style="font-family: monospace; font-size: 11px;" />
        </div>

        <div class="sync-form-group" style="margin-top: 10px;">
          <label class="sync-label" for="syncActiveEndpointInput">Sync Server Endpoint:</label>
          <div style="display: flex; gap: 6px;">
            <input
              type="url"
              class="sync-input"
              id="syncActiveEndpointInput"
              placeholder="https://your-sync-worker.workers.dev"
              value="${escapeHtml(syncManager.getEffectiveEndpoint())}"
            />
            <button type="button" class="btn btn-secondary btn-sm" id="btnSaveSyncEndpoint">Save</button>
          </div>
        </div>
      </div>

      <div class="sync-danger-section" style="margin-top: 20px; border-top: 1px solid var(--border-color); padding-top: 14px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 12px; font-weight: 600; color: var(--text-primary);">Disconnect Sync</div>
          <div style="font-size: 11px; color: var(--text-muted);">Stop syncing on this device (local bookmarks remain intact).</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="btnDisconnectVault" style="color: #ef4444;">Disconnect</button>
      </div>
    `;
  }

  bodyEl.innerHTML = bodyHtml;
  attachSyncModalEvents();
  if (previousActiveId) {
    const restored = document.getElementById(previousActiveId);
    if (restored && bodyEl.contains(restored) && typeof restored.focus === 'function') {
      restored.focus();
    }
  }
}

function attachSyncModalEvents(): void {
  const backdrop = document.getElementById('syncModalBackdrop');
  if (!backdrop) return;

  const closeBtn = document.getElementById('syncModalCloseBtn');
  if (closeBtn) {
    closeBtn.onclick = () => closeSyncModal();
  }

  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeSyncModal();
  };

  // Pending pairing confirmation events
  const btnCancelPending = backdrop.querySelector('#btnCancelPendingPairing');
  if (btnCancelPending) {
    btnCancelPending.addEventListener('click', () => {
      syncManager.clearPendingPairing();
      showToast('Sync pairing cancelled.');
      closeSyncModal();
    });
  }

  const btnConfirmPending = backdrop.querySelector('#btnConfirmPendingPairing') as HTMLButtonElement | null;
  if (btnConfirmPending) {
    btnConfirmPending.addEventListener('click', async () => {
      btnConfirmPending.disabled = true;
      try {
        await syncManager.confirmPendingPairing();
        showToast('Paired with Cloudflare Sync Vault and synchronized!');
        renderSyncModalContent();
      } catch (err: any) {
        btnConfirmPending.disabled = false;
        showToast(`Failed to pair: ${err.message}`, 4000);
        renderSyncModalContent();
      }
    });
  }

  // Setup view events
  const setupEndpointInput = backdrop.querySelector('#syncSetupEndpointInput') as HTMLInputElement | null;
  const btnCreate = backdrop.querySelector('#btnCreateNewVault');
  if (btnCreate) {
    btnCreate.addEventListener('click', async () => {
      clearFormErrors(backdrop);
      const endpoint = (setupEndpointInput?.value || DEFAULT_CLOUDFLARE_WORKER_URL).trim();
      try {
        validateSyncEndpoint(endpoint);
      } catch (err: any) {
        const msg = err?.message || 'Please enter a valid HTTPS Sync Server URL.';
        setFieldError(setupEndpointInput, msg);
        showToast(msg, 3000, 'assertive');
        setupEndpointInput?.focus();
        return;
      }
      try {
        btnCreate.classList.add('loading');
        await syncManager.createNewVault(endpoint);
        showToast('Sync vault created and paired!');
        renderSyncModalContent();
      } catch (err: any) {
        btnCreate.classList.remove('loading');
        showToast(`Error creating vault: ${err.message}`, 4000);
      }
    });
  }

  const btnJoinChoice = backdrop.querySelector('#btnJoinExistingVault');
  const setupChoices = backdrop.querySelector('#syncSetupChoices') as HTMLElement | null;
  const joinForm = backdrop.querySelector('#syncJoinForm') as HTMLElement | null;
  const btnBack = backdrop.querySelector('#btnBackToChoices');

  if (btnJoinChoice && setupChoices && joinForm) {
    btnJoinChoice.addEventListener('click', () => {
      setupChoices.style.display = 'none';
      joinForm.style.display = 'block';
    });
  }

  if (btnBack && setupChoices && joinForm) {
    btnBack.addEventListener('click', () => {
      joinForm.style.display = 'none';
      setupChoices.style.display = 'grid';
      if (scanner) {
        scanner.stop();
        scanner = null;
      }
    });
  }

  // Camera scan button
  const btnStartCamera = backdrop.querySelector('#btnStartCamera');
  const scannerContainer = backdrop.querySelector('#syncScannerContainer') as HTMLElement | null;
  const cameraVideo = backdrop.querySelector('#syncCameraVideo') as HTMLVideoElement | null;
  const pairingInput = backdrop.querySelector('#syncPairingInput') as HTMLTextAreaElement | null;

  if (btnStartCamera && cameraVideo && scannerContainer) {
    btnStartCamera.addEventListener('click', async () => {
      if (!QrCameraScanner.isSupported()) {
        showToast('Camera scanner is not supported on this browser. Please paste the pairing link.');
        return;
      }
      scannerContainer.style.display = 'block';
      scanner = new QrCameraScanner();
      await scanner.start(cameraVideo, {
        onDetected: (scannedText) => {
          if (pairingInput) {
            pairingInput.value = scannedText;
          }
          scannerContainer.style.display = 'none';
          showToast('QR Code scanned successfully!');
        },
        onError: (err) => {
          showToast(`Camera error: ${err}`);
          scannerContainer.style.display = 'none';
        }
      });
    });
  }

  // Submit Join
  const btnSubmitJoin = backdrop.querySelector('#btnSubmitJoin');
  if (btnSubmitJoin && pairingInput) {
    btnSubmitJoin.addEventListener('click', async () => {
      clearFormErrors(backdrop);
      const raw = pairingInput.value.trim();
      if (!raw) {
        const msg = 'Please enter a pairing link or secret key.';
        setFieldError(pairingInput, msg);
        showToast(msg, 3000, 'assertive');
        pairingInput.focus();
        return;
      }

      let vaultId = '';
      let secretKey = '';
      let provider: any = 'custom';
      let customEndpoint: string | undefined;

      if (raw.includes('sync=v1:')) {
        const match = raw.match(/sync=v1:([^:]+):([^:]+)(?::([^:]+))?(?::(.+))?/);
        if (match) {
          vaultId = match[1];
          secretKey = match[2];
          if (match[3]) provider = match[3];
          if (match[4]) customEndpoint = decodeURIComponent(match[4]);
        }
      } else if (raw.includes(':')) {
        const parts = raw.split(':');
        vaultId = parts[0];
        secretKey = parts[1];
      }

      if (!customEndpoint && provider === 'custom') {
        customEndpoint = (setupEndpointInput?.value || DEFAULT_CLOUDFLARE_WORKER_URL).trim();
      }

      if (!vaultId || !secretKey) {
        const msg = 'Invalid pairing format. Expected link or vaultId:secretKey.';
        setFieldError(pairingInput, msg);
        showToast(msg, 3000, 'assertive');
        pairingInput.focus();
        return;
      }

      if (provider === 'custom') {
        try {
          customEndpoint = validateSyncEndpoint(customEndpoint || '');
        } catch (err: any) {
          const msg = err?.message || 'Please enter a valid HTTPS Sync Server URL.';
          setFieldError(setupEndpointInput, msg);
          showToast(msg, 3000, 'assertive');
          setupEndpointInput?.focus();
          return;
        }
      }

      try {
        syncManager.joinVault(vaultId, secretKey, provider, customEndpoint);
        showToast('Connected to Cloudflare Vault! Syncing…');

        renderSyncModalContent();
        await syncManager.syncNow();
        showToast('Bookmarks synchronized!');
        renderSyncModalContent();
      } catch (err: any) {
        showToast(`Failed to pair: ${err.message}`, 4000);
      }
    });
  }

  // Active view events
  const btnManualSync = backdrop.querySelector('#btnManualSync');
  if (btnManualSync) {
    btnManualSync.addEventListener('click', async () => {
      try {
        await syncManager.syncNow();
        showToast('Bookmarks synchronized!');
      } catch (err: any) {
        showToast(`Sync failed: ${err.message}`, 4000);
      }
    });
  }

  const btnCopyPairingUrl = backdrop.querySelector('#btnCopyPairingUrl');
  const pairingUrlInput = backdrop.querySelector('#syncPairingUrlInput') as HTMLInputElement | null;
  if (btnCopyPairingUrl && pairingUrlInput) {
    btnCopyPairingUrl.addEventListener('click', () => {
      navigator.clipboard.writeText(pairingUrlInput.value).then(() => {
        showToast('Pairing link copied to clipboard!');
      });
    });
  }

  const btnSaveSyncEndpoint = backdrop.querySelector('#btnSaveSyncEndpoint');
  const activeEndpointInput = backdrop.querySelector('#syncActiveEndpointInput') as HTMLInputElement | null;
  if (btnSaveSyncEndpoint && activeEndpointInput) {
    btnSaveSyncEndpoint.addEventListener('click', () => {
      clearFormErrors(backdrop);
      const val = activeEndpointInput.value.trim();
      try {
        syncManager.updateEndpoint(val);
        showToast('Sync server endpoint updated!');
        renderSyncModalContent();
      } catch (err: any) {
        const msg = err?.message || 'Please enter a valid HTTPS Sync Server URL.';
        setFieldError(activeEndpointInput, msg);
        showToast(msg, 3000, 'assertive');
        activeEndpointInput.focus();
      }
    });
  }

  const btnDisconnect = backdrop.querySelector('#btnDisconnectVault');
  if (btnDisconnect) {
    btnDisconnect.addEventListener('click', () => {
      if (confirm('Disconnect from Cloud Sync? Your local bookmarks will remain on this device.')) {
        syncManager.disconnectVault();
        renderSyncModalContent();
      }
    });
  }
}
