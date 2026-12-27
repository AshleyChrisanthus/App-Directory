import { CAT_COLORS_KEY } from '../../core/constants';
import { state } from '../../core/state';
import { getLatestStoredEntries, saveEntriesBatch } from '../../core/storage';
import { escapeHtml, renderIconButtonHtml, showToast } from '../../utils/dom';
import { modalDialogController } from '../../utils/dialog';
import { getCategoryTagStyle } from '../theme/theme';
import { getUsedCategories } from './manager';

let catModalUpdateCallback: (() => void) | null = null;

export function openCatModal(onUpdate?: () => void): void {
  if (typeof onUpdate === 'function') {
    catModalUpdateCallback = onUpdate;
  }
  const catModalBackdrop = document.getElementById('catModalBackdrop');
  const catModal = document.getElementById('catModal');
  const catModalSearchInput = document.getElementById('catModalSearchInput') as HTMLInputElement | null;
  const catModalSearchClearBtn = document.getElementById('catModalSearchClearBtn');

  if (catModalSearchInput) {
    catModalSearchInput.value = '';
  }
  if (catModalSearchClearBtn) {
    catModalSearchClearBtn.style.display = 'none';
  }
  renderCatList('', catModalUpdateCallback || undefined);
  if (catModalBackdrop) {
    catModalBackdrop.classList.add('active');
    if (catModal) {
      modalDialogController.open({
        backdropEl: catModalBackdrop,
        dialogEl: catModal,
        initialFocus: catModalSearchInput || catModal,
        onRequestClose: closeCatModal
      });
    }
  }
}

export function closeCatModal(): void {
  const catModalBackdrop = document.getElementById('catModalBackdrop');
  if (catModalBackdrop) {
    catModalBackdrop.classList.remove('active');
    modalDialogController.close(catModalBackdrop);
  }
}

export function renameCategory(oldName: string, newName: string, onUpdate?: () => void): void {
  newName = newName.trim();
  if (!newName || newName === oldName) return;

  const diskList = getLatestStoredEntries();
  const modifiedEntries: typeof diskList = [];
  diskList.forEach(entry => {
    const idx = (entry.categories || []).indexOf(oldName);
    if (idx !== -1) {
      if (entry.categories.includes(newName)) {
        entry.categories.splice(idx, 1);
      } else {
        entry.categories[idx] = newName;
      }
      (entry as any).dateModified = new Date().toISOString();
      modifiedEntries.push(entry);
    }
  });

  const updated = modifiedEntries.length;
  if (updated > 0) {
    if (state.selectedFilterCategories.has(oldName)) {
      state.selectedFilterCategories.delete(oldName);
      state.selectedFilterCategories.add(newName);
    }
    if (state.categoryColors[oldName.toLowerCase()]) {
      state.categoryColors[newName.toLowerCase()] = state.categoryColors[oldName.toLowerCase()];
      delete state.categoryColors[oldName.toLowerCase()];
      localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
    }
    saveEntriesBatch(modifiedEntries);
    const cb = onUpdate || catModalUpdateCallback;
    if (cb) cb();
    showToast(`Renamed "${oldName}" → "${newName}" (${updated} site${updated !== 1 ? 's' : ''} updated)`);
  }
}

export function deleteCategory(catName: string, onUpdate?: () => void): void {
  const diskList = getLatestStoredEntries();
  const count = diskList.filter(e => (e.categories || []).includes(catName)).length;
  if (!confirm(`Remove "${catName}" from ${count} site${count !== 1 ? 's' : ''}?`)) return;

  const modifiedEntries: typeof diskList = [];
  diskList.forEach(entry => {
    if ((entry.categories || []).includes(catName)) {
      entry.categories = (entry.categories || []).filter(c => c !== catName);
      (entry as any).dateModified = new Date().toISOString();
      modifiedEntries.push(entry);
    }
  });

  if (state.categoryColors[catName.toLowerCase()]) {
    delete state.categoryColors[catName.toLowerCase()];
    localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
  }

  state.selectedFilterCategories.delete(catName);
  if (modifiedEntries.length > 0) {
    saveEntriesBatch(modifiedEntries);
  }
  const cb = onUpdate || catModalUpdateCallback;
  if (cb) cb();
  showToast(`Deleted category "${catName}"`);

  const catModalSearchInput = document.getElementById('catModalSearchInput') as HTMLInputElement | null;
  const q = catModalSearchInput ? catModalSearchInput.value : '';
  renderCatList(q, cb || undefined);
}

export function renderCatList(query = '', onUpdate?: () => void): void {
  if (typeof onUpdate === 'function') {
    catModalUpdateCallback = onUpdate;
  }
  const effectiveCallback = onUpdate || catModalUpdateCallback;

  const catList = document.getElementById('catList');
  const catEmptyMsg = document.getElementById('catEmptyMsg');
  const catModalSearchInput = document.getElementById('catModalSearchInput') as HTMLInputElement | null;
  const catModalSearchClearBtn = document.getElementById('catModalSearchClearBtn');

  if (!catList) return;

  const allUsed = getUsedCategories();
  const cleanQuery = (typeof query === 'string' ? query : '').toLowerCase().trim();

  if (catModalSearchClearBtn) {
    catModalSearchClearBtn.style.display = cleanQuery ? 'inline-flex' : 'none';
  }

  const filtered = cleanQuery ? allUsed.filter(([name]) => name.toLowerCase().includes(cleanQuery)) : allUsed;

  catList.innerHTML = '';

  if (allUsed.length === 0) {
    if (catEmptyMsg) {
      catEmptyMsg.textContent = 'No categories in use yet.';
      catEmptyMsg.style.display = 'block';
    }
    return;
  }

  if (filtered.length === 0) {
    if (catEmptyMsg) {
      catEmptyMsg.textContent = `No categories match "${cleanQuery}".`;
      catEmptyMsg.style.display = 'block';
    }
    return;
  }

  if (catEmptyMsg) catEmptyMsg.style.display = 'none';

  filtered.forEach(([cat, count]) => {
    const row = document.createElement('div');
    row.className = 'cat-row';
    const safeCat = escapeHtml(cat);
    row.innerHTML = `
      <span class="cat-row-name" ${getCategoryTagStyle(cat)} style="display:inline-block;padding:2px 8px;border-radius:4px;font-weight:600;">${safeCat}</span>
      <span class="cat-row-count">${count} site${count !== 1 ? 's' : ''}</span>
      <div class="cat-row-actions">
        ${renderIconButtonHtml({ className: 'btn btn-ghost rename-btn', ariaLabel: `Rename category ${cat}`, title: 'Rename', iconHtml: '✏️' })}
        ${renderIconButtonHtml({ className: 'btn btn-danger delete-btn', ariaLabel: `Delete category ${cat}`, title: 'Delete', iconHtml: '🗑️' })}
      </div>
    `;

    // Inline Rename
    const renameBtn = row.querySelector('.rename-btn');
    if (renameBtn) {
      renameBtn.addEventListener('click', () => {
        const nameEl = row.querySelector('.cat-row-name');
        const actionsEl = row.querySelector('.cat-row-actions');
        if (!nameEl || !actionsEl) return;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'cat-row-input';
        input.value = cat;
        input.setAttribute('aria-label', `Rename category ${cat}`);
        nameEl.replaceWith(input);
        input.focus();
        input.select();

        actionsEl.innerHTML = `
          <button class="btn btn-primary btn-sm save-rename-btn">Save</button>
          <button class="btn btn-ghost btn-sm cancel-rename-btn">Cancel</button>
        `;

        const doSave = () => {
          const newVal = input.value.trim();
          if (newVal && newVal !== cat) {
            renameCategory(cat, newVal, effectiveCallback || undefined);
          }
          const q = catModalSearchInput ? catModalSearchInput.value : '';
          renderCatList(q, effectiveCallback || undefined);
        };

        const doCancel = () => {
          const q = catModalSearchInput ? catModalSearchInput.value : '';
          renderCatList(q, effectiveCallback || undefined);
        };

        const saveBtn = actionsEl.querySelector('.save-rename-btn');
        const cancelBtn = actionsEl.querySelector('.cancel-rename-btn');
        if (saveBtn) saveBtn.addEventListener('click', doSave);
        if (cancelBtn) cancelBtn.addEventListener('click', doCancel);

        input.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            doSave();
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            doCancel();
          }
        });
      });
    }

    // Delete
    const deleteBtn = row.querySelector('.delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        deleteCategory(cat, effectiveCallback || undefined);
      });
    }

    catList.appendChild(row);
  });
}
