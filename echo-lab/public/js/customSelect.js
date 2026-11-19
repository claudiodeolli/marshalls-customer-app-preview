// Themed dropdown for every <select> in the app. The native select stays in
// the DOM (forms, Playwright, screen readers) but is visually replaced by a
// trigger + a popup list built with the design tokens.

const HIDDEN_CLASS = 'select-native-hidden';

let menu = null;
let menuSelect = null;
let activeIndex = -1;
let repositionFrame = 0;

function ensureMenu() {
  if (menu) return menu;
  menu = document.createElement('div');
  menu.className = 'select-menu';
  menu.setAttribute('role', 'listbox');
  menu.hidden = true;
  document.body.appendChild(menu);
  return menu;
}

function selectedOption(select) {
  if (!select) return null;
  return select.options[select.selectedIndex] || select.options[0] || null;
}

export function syncCustomSelect(select) {
  if (!select) return;
  const trigger = select.__echoTrigger;
  if (!trigger || !document.contains(trigger)) return;
  const option = selectedOption(select);
  const value = trigger.querySelector('.select-value');
  if (value) value.textContent = option ? option.textContent.trim() : '';
  trigger.disabled = Boolean(select.disabled);
  trigger.classList.toggle('is-disabled', Boolean(select.disabled));
}

function closeMenu({ focus = false } = {}) {
  if (!menu || menu.hidden) {
    menuSelect = null;
    activeIndex = -1;
    return;
  }
  menu.hidden = true;
  menu.innerHTML = '';
  const select = menuSelect;
  const trigger = select?.__echoTrigger;
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
  menuSelect = null;
  activeIndex = -1;
  if (focus && trigger) trigger.focus();
}

function positionMenu(trigger) {
  if (!menu || menu.hidden) return;
  const rect = trigger.getBoundingClientRect();
  const width = Math.max(rect.width, 168);
  menu.style.width = `${width}px`;
  const height = menu.offsetHeight || 220;
  let left = rect.left;
  if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
  left = Math.max(8, left);
  let top = rect.bottom + 6;
  if (top + height > window.innerHeight - 8) {
    top = Math.max(8, rect.top - height - 6);
  }
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

function moveActive(delta) {
  if (!menu || !menuSelect) return;
  const options = [...menu.querySelectorAll('.select-option:not(.is-disabled)')];
  if (!options.length) return;
  const current = options.findIndex((option) => option.classList.contains('is-active'));
  let next = current + delta;
  if (current < 0) next = delta > 0 ? 0 : options.length - 1;
  if (next < 0) next = options.length - 1;
  if (next >= options.length) next = 0;
  for (const option of options) option.classList.remove('is-active');
  const target = options[next];
  target.classList.add('is-active');
  target.scrollIntoView({ block: 'nearest' });
  activeIndex = [...menu.querySelectorAll('.select-option')].indexOf(target);
}

function chooseIndex(index) {
  const select = menuSelect;
  if (!select) return;
  const options = [...menu.querySelectorAll('.select-option')];
  const option = options[index];
  if (!option || option.classList.contains('is-disabled')) return;
  const value = option.dataset.value;
  if (select.value !== value) {
    select.value = value;
    syncCustomSelect(select);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  closeMenu({ focus: true });
}

function openMenu(select) {
  if (!select || select.disabled) return;
  if (menuSelect && menuSelect !== select) closeMenu();
  const trigger = select.__echoTrigger;
  if (!trigger) return;
  select.__echoMenuOpen = true;
  menuSelect = select;
  ensureMenu();
  menu.innerHTML = '';
  trigger.focus({ preventScroll: true });
  [...select.options].forEach((option, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'select-option';
    item.dataset.value = option.value;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', index === select.selectedIndex ? 'true' : 'false');
    if (index === select.selectedIndex) item.classList.add('is-selected', 'is-active');
    if (option.disabled) item.classList.add('is-disabled');
    const label = document.createElement('span');
    label.textContent = option.textContent.trim();
    item.appendChild(label);
    const check = document.createElement('span');
    check.className = 'select-check';
    check.textContent = '✓';
    item.appendChild(check);
    item.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      chooseIndex(index);
    });
    menu.appendChild(item);
  });
  trigger.setAttribute('aria-expanded', 'true');
  menu.hidden = false;
  activeIndex = select.selectedIndex;
  positionMenu(trigger);
  const selected = menu.querySelector('.select-option.is-selected');
  selected?.scrollIntoView({ block: 'nearest' });
}

function onDocumentPointerDown(event) {
  if (!menu || menu.hidden) return;
  if (menu.contains(event.target)) return;
  if (menuSelect?.__echoTrigger?.contains(event.target)) return;
  closeMenu();
}

function onDocumentKeydown(event) {
  if (!menu || menu.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeMenu({ focus: true });
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveActive(1);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveActive(-1);
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (activeIndex >= 0) chooseIndex(activeIndex);
  }
}

function onViewportChange() {
  if (!menu || menu.hidden || !menuSelect) return;
  if (!document.contains(menuSelect) || !document.contains(menuSelect.__echoTrigger)) {
    closeMenu();
    return;
  }
  positionMenu(menuSelect.__echoTrigger);
}

export function enhanceSelect(select) {
  if (!select || select.dataset.echoCustom === 'true') return;
  select.dataset.echoCustom = 'true';
  select.classList.add(HIDDEN_CLASS);
  select.setAttribute('tabindex', '-1');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const fieldLabel = select.closest('label')?.querySelector(':scope > span')?.textContent?.trim();
  const selectLabel =
    select.getAttribute('aria-label') ||
    fieldLabel ||
    select.closest('label')?.textContent?.replace(/\s+/g, ' ').trim() ||
    'Selecionar opção';
  trigger.setAttribute('aria-label', selectLabel);
  trigger.innerHTML =
    '<span class="select-value"></span><svg class="select-chevron" viewBox="0 0 10 6" fill="none" aria-hidden="true"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  select.__echoTrigger = trigger;

  trigger.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (menuSelect === select && menu && !menu.hidden) closeMenu({ focus: true });
    else openMenu(select);
  });

  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (menu && !menu.hidden && menuSelect === select) {
        event.preventDefault();
        event.stopPropagation();
        closeMenu({ focus: true });
      }
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      if (menu && !menu.hidden && menuSelect === select) return;
      event.preventDefault();
      event.stopPropagation();
      openMenu(select);
    }
  });

  trigger.addEventListener('blur', () => {
    // Closing on blur would fight with clicking an option; the outside
    // pointerdown handler covers that case instead.
  });

  // Keep the trigger from activating the wrapping <label> (which would open
  // the native select popup).
  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
  });

  select.insertAdjacentElement('afterend', trigger);
  const label = select.closest('label');
  if (label && label.dataset.echoSelectLabel !== 'true') {
    label.dataset.echoSelectLabel = 'true';
    label.addEventListener('click', (event) => {
      if (event.target.closest?.('.select-trigger')) return;
      event.preventDefault();
      openMenu(select);
    });
  }
  syncCustomSelect(select);
}

export function enhanceAllSelects(root = document) {
  for (const select of root.querySelectorAll('select')) enhanceSelect(select);
}

export function refreshCustomSelects() {
  for (const select of document.querySelectorAll('select')) syncCustomSelect(select);
}

export function initCustomSelects() {
  enhanceAllSelects();
  document.addEventListener('change', (event) => {
    if (event.target instanceof HTMLSelectElement) syncCustomSelect(event.target);
  });
  document.addEventListener('pointerdown', onDocumentPointerDown, true);
  document.addEventListener('keydown', onDocumentKeydown);
  window.addEventListener('resize', onViewportChange);
  document.addEventListener('scroll', onViewportChange, true);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches?.('select')) enhanceSelect(node);
        else node.querySelectorAll?.('select').forEach((select) => enhanceSelect(select));
      }
      if (menuSelect && (!document.contains(menuSelect) || !document.contains(menuSelect.__echoTrigger))) {
        closeMenu();
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
