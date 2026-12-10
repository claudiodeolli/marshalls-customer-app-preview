const fs = require('fs');
const path = require('path');

const APP_DIRECTORY = 'D:/Freela/marshalls-customer-app-preview/next-app';
const { chromium } = require(path.join(APP_DIRECTORY, 'node_modules/@playwright/test'));
const { drawEvidenceMarks, evidenceClipRect } = require('./overlay');
const { items } = require('./items');

const BASE_URL = 'http://localhost:3000';
const OUTPUT_DIRECTORY = path.join(__dirname, 'shots');
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, label: 'Desktop 1440 × 900' },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, label: 'Mobile 390 × 844' },
};

const normalize = value => String(value).replace(/\s+/g, ' ').trim().toUpperCase();

function rowsFromMarks(marks, measurements) {
  return marks.flatMap((mark, index) => {
    const measurement = measurements[index];
    const properties = mark.props || ['size'];
    if (measurement.found === 0) {
      return [{ number: index + 1, label: mark.label, property: '—', expected: 'elemento visível', measured: 'não encontrado', ok: false }];
    }
    return properties.map(property => {
      const measured = measurement.values[property];
      const expected = mark.expect?.[property];
      const ok = expected === undefined ? null : measured.split(' | ').every(value => normalize(value) === normalize(expected));
      const countSuffix = measurement.found > 1 ? ` (${measurement.found} elementos)` : '';
      return { number: index + 1, label: mark.label + countSuffix, property, expected: expected ?? 'medição', measured, ok };
    });
  });
}

async function captureShot(browser, shot, fileName) {
  const settings = VIEWPORTS[shot.viewport];
  const context = await browser.newContext({ baseURL: BASE_URL, viewport: settings.viewport, deviceScaleFactor: settings.deviceScaleFactor });
  const page = await context.newPage();
  try {
    await shot.setup(page);
    const extraRows = shot.checks ? await shot.checks(page) : [];
    const measurements = await page.evaluate(drawEvidenceMarks, shot.marks);
    await page.waitForTimeout(150);
    const clip = shot.focus ? await page.evaluate(evidenceClipRect, { focusSelectors: shot.focus, padding: shot.focusPadding ?? 28 }) : null;
    const filePath = path.join(OUTPUT_DIRECTORY, fileName);
    await page.screenshot({ path: filePath, type: 'jpeg', quality: 88, ...(clip ? { clip } : {}) });
    const cards = measurements.map((measurement, index) => ({ ...measurement, props: shot.marks[index].props || ['size'], expect: shot.marks[index].expect || {} }));
    return { filePath, cards, rows: rowsFromMarks(shot.marks, measurements), extraRows, error: null, viewportLabel: settings.label };
  } catch (error) {
    const filePath = path.join(OUTPUT_DIRECTORY, fileName);
    await page.screenshot({ path: filePath, type: 'jpeg', quality: 80 }).catch(() => {});
    return { filePath, cards: [], rows: [], extraRows: [], error: error.message.split('\n')[0], viewportLabel: settings.label };
  } finally {
    await context.close();
  }
}

async function main() {
  fs.mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
  const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
  const browser = await chromium.launch();
  const results = [];
  for (const [itemIndex, item] of items.entries()) {
    if (only && !only.includes(itemIndex + 1)) continue;
    const shots = [];
    for (const [shotIndex, shot] of item.shots.entries()) {
      const fileName = `${String(itemIndex + 1).padStart(2, '0')}-${shotIndex + 1}.jpg`;
      const result = await captureShot(browser, shot, fileName);
      const failures = [...result.rows, ...result.extraRows].filter(row => row.ok === false).length;
      console.log(`${fileName} ${item.title} / ${shot.caption}: ${result.error ? 'ERROR ' + result.error : failures ? failures + ' failing' : 'ok'}`);
      shots.push({ caption: shot.caption, ...result });
    }
    results.push({ index: itemIndex + 1, ...item, shots });
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, only ? 'results-partial.json' : 'results.json'), JSON.stringify(results, null, 2));
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
