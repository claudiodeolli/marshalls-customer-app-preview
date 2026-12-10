// Runs inside the page: draws DevTools-like highlight boxes and tooltips over
// the requested elements and returns the measured values.
function drawEvidenceMarks(marks) {
  const COLOR_PROPERTIES = new Set(['color', 'background-color', 'border-top-color', 'border-color', '::marker color']);
  const LABELS = {
    'font-size': 'Font size',
    'font-weight': 'Font weight',
    'border-radius': 'Radius',
    'background-color': 'Background',
    color: 'Color',
    '::marker color': 'Bullet color',
    'text-decoration-line': 'Underline',
    'list-style-type': 'Bullet',
    'border-top-style': 'Border',
    'border-top-color': 'Border color',
    'justify-content': 'Justify',
    height: 'Height',
    width: 'Width',
    padding: 'Padding',
    size: 'Size',
  };

  const toHex = value => {
    const match = value.match(/rgba?\(([^)]+)\)/);
    if (!match) return value;
    const [red, green, blue, alpha] = match[1].split(',').map(part => parseFloat(part));
    const hex = '#' + [red, green, blue].map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('').toUpperCase();
    return alpha !== undefined && alpha < 1 ? `${hex} (${Math.round(alpha * 100)}%)` : hex;
  };
  const formatNumber = number => (Math.abs(number - Math.round(number)) < 0.05 ? String(Math.round(number)) : number.toFixed(1));
  const isVisible = element => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
  };
  const readProperty = (element, property) => {
    if (property === 'size') {
      const rect = element.getBoundingClientRect();
      return `${formatNumber(rect.width)} × ${formatNumber(rect.height)}`;
    }
    if (property === '::marker color') return toHex(getComputedStyle(element, '::marker').color);
    const value = getComputedStyle(element).getPropertyValue(property);
    return COLOR_PROPERTIES.has(property) ? toHex(value) : value;
  };
  const resolveElements = mark => {
    let elements = [...document.querySelectorAll(mark.selector)].filter(isVisible);
    if (mark.text) elements = elements.filter(element => element.textContent.replace(/\s+/g, ' ').trim().includes(mark.text));
    if (mark.exactText) elements = elements.filter(element => element.textContent.replace(/\s+/g, ' ').trim() === mark.exactText);
    if (mark.text || mark.exactText) {
      elements = elements.filter(element => !elements.some(other => other !== element && element.contains(other)));
    }
    if (typeof mark.nth === 'number') elements = elements.slice(mark.nth, mark.nth + 1);
    if (typeof mark.from === 'number') elements = elements.slice(mark.from);
    return mark.all ? elements : elements.slice(0, 1);
  };

  document.getElementById('__evidence')?.remove();
  const layer = document.createElement('div');
  layer.id = '__evidence';
  layer.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;font-family:Menlo,Consolas,monospace;';
  document.body.appendChild(layer);

  const placedTooltips = [];
  const overlaps = (first, second) =>
    !(first.right <= second.left || first.left >= second.right || first.bottom <= second.top || first.top >= second.bottom);
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;

  const placeTooltip = (tooltip, anchor) => {
    layer.appendChild(tooltip);
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const clampLeft = left => Math.max(4, Math.min(left, viewportWidth - width - 4));
    const candidates = [
      { left: clampLeft(anchor.left), top: anchor.top - height - 8 },
      { left: clampLeft(anchor.left), top: anchor.bottom + 8 },
      { left: anchor.right + 10, top: anchor.top },
      { left: anchor.left - width - 10, top: anchor.top },
    ];
    for (let step = 1; step <= 6; step += 1) {
      candidates.push({ left: clampLeft(anchor.left), top: anchor.bottom + 8 + step * (height + 4) });
      candidates.push({ left: clampLeft(anchor.left), top: anchor.top - height - 8 - step * (height + 4) });
    }
    const fits = ({ left, top }) => left >= 2 && top >= 2 && left + width <= viewportWidth - 2 && top + height <= viewportHeight - 2;
    const chosen =
      candidates.find(candidate => {
        const rect = { left: candidate.left, top: candidate.top, right: candidate.left + width, bottom: candidate.top + height };
        return fits(candidate) && !placedTooltips.some(placed => overlaps(placed, rect));
      }) || candidates.find(fits) || candidates[0];
    tooltip.style.left = `${chosen.left}px`;
    tooltip.style.top = `${chosen.top}px`;
    placedTooltips.push({ left: chosen.left, top: chosen.top, right: chosen.left + width, bottom: chosen.top + height });
  };

  return marks.map((mark, markIndex) => {
    const number = markIndex + 1;
    const elements = resolveElements(mark);
    const properties = mark.props || ['size'];
    if (elements.length === 0) return { number, label: mark.label, found: 0, values: {} };

    elements.forEach(element => {
      const rect = element.getBoundingClientRect();
      const isLarge = rect.width * rect.height > viewportWidth * viewportHeight * 0.2;
      const box = document.createElement('div');
      box.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;` +
        (isLarge ? 'outline:2px solid rgba(26,115,232,0.95);' : 'background:rgba(111,168,220,0.16);outline:1.5px solid rgba(26,115,232,0.95);');
      layer.appendChild(box);
    });

    const values = {};
    properties.forEach(property => {
      const distinct = [...new Set(elements.map(element => readProperty(element, property)))];
      values[property] = distinct.join(' | ');
    });

    const first = elements[0];
    const anchor = first.getBoundingClientRect();
    const badge = document.createElement('div');
    badge.textContent = String(number);
    badge.style.cssText = `position:fixed;left:${Math.max(0, anchor.left - 9)}px;top:${Math.max(0, anchor.top - 9)}px;width:18px;height:18px;` +
      'border-radius:50%;background:#e8336d;color:#fff;font:700 11px/18px Arial,sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.4);';
    layer.appendChild(badge);

    if (mark.tooltip === true) {
      const tooltip = document.createElement('div');
      tooltip.style.cssText = 'position:fixed;background:#fff;color:#303942;border-radius:4px;padding:6px 9px;font-size:11.5px;line-height:1.5;' +
        'box-shadow:0 2px 10px rgba(0,0,0,.35);border:1px solid #cbcdd1;white-space:nowrap;max-width:420px;';
      const tagName = first.tagName.toLowerCase();
      const firstClass = [...first.classList].find(name => !name.startsWith('__')) || '';
      const header = document.createElement('div');
      header.innerHTML = `<b style="color:#e8336d">${number}</b> <span style="color:#881280">${tagName}</span>` +
        (firstClass ? `<span style="color:#1a1aa6">.${firstClass}</span>` : '') +
        `<span style="color:#888;float:right;margin-left:14px">${readProperty(first, 'size')}</span>`;
      tooltip.appendChild(header);
      if (mark.label) {
        const caption = document.createElement('div');
        caption.style.cssText = 'color:#5f6368;font-family:Arial,sans-serif;font-size:11px;border-bottom:1px solid #e3e3e3;margin-bottom:2px;padding-bottom:2px;';
        caption.textContent = mark.label + (elements.length > 1 ? ` (${elements.length} elementos)` : '');
        tooltip.appendChild(caption);
      }
      properties.filter(property => property !== 'size').forEach(property => {
        const row = document.createElement('div');
        const value = values[property];
        const swatch = COLOR_PROPERTIES.has(property) && value.startsWith('#')
          ? `<span style="display:inline-block;width:10px;height:10px;background:${value.slice(0, 7)};border:1px solid #999;margin-right:4px;vertical-align:-1px"></span>`
          : '';
        row.innerHTML = `<span style="color:#5f6368">${LABELS[property] || property}</span>` +
          `<span style="float:right;margin-left:18px;color:#303942">${swatch}${value}</span>`;
        tooltip.appendChild(row);
      });
      placeTooltip(tooltip, anchor);
    }

    const firstClassName = [...first.classList].find(name => !name.startsWith('__')) || '';
    return { number, label: mark.label, found: elements.length, values, tag: first.tagName.toLowerCase() + (firstClassName ? '.' + firstClassName : ''), size: readProperty(first, 'size') };
  });
}

function evidenceClipRect({ focusSelectors, padding }) {
  const rects = [];
  const isVisible = element => {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  focusSelectors.forEach(selector => {
    const element = [...document.querySelectorAll(selector)].find(isVisible);
    if (element) rects.push(element.getBoundingClientRect());
  });
  const layer = document.getElementById('__evidence');
  if (layer) [...layer.children].forEach(child => rects.push(child.getBoundingClientRect()));
  if (rects.length === 0) return null;
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const left = Math.max(0, Math.min(...rects.map(rect => rect.left)) - padding);
  const top = Math.max(0, Math.min(...rects.map(rect => rect.top)) - padding);
  const right = Math.min(width, Math.max(...rects.map(rect => rect.right)) + padding);
  const bottom = Math.min(height, Math.max(...rects.map(rect => rect.bottom)) + padding);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

module.exports = { drawEvidenceMarks, evidenceClipRect };
