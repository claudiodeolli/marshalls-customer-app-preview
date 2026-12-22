// Lock on the client's screens and open states as an Android phone draws them.
// The other locks use iPhone sizes, where 1px is always a whole number of
// screen dots; defects such as the broken header corner (P-261221-W01) only
// show on densities like 2.8125x.
//
// The header and the bottom bar also get a photo of their own with almost no
// tolerance: a broken line is too few pixels for the whole-screen photo.
//
// When a registered request changes one of these on purpose, update with:
//   npx playwright test tests/e2e/trava-android.spec.js --update-snapshots
// and cite the request ID in the commit (see pedidos/MODELO-COMMIT.md).
const { expect } = require('@playwright/test');
const { ANDROID_PHONE, test } = require('./helpers/android');
const {
  CLIENT_SCREENS,
  CLIENT_STATES,
  MOBILE_ONLY_STATES,
  SCREENSHOT_OPTIONS,
  fileName,
  openStableScreen,
} = require('./helpers/trava');

const DEVICE_SCREENSHOT_OPTIONS = { ...SCREENSHOT_OPTIONS, scale: 'device' };
const EXACT_SCREENSHOT_OPTIONS = {
  animations: 'disabled',
  caret: 'hide',
  scale: 'device',
  threshold: 0.01,
  maxDiffPixels: 20,
};
const HEADER_HEIGHT = 104;
const BOTTOM_BAR_HEIGHT = 116;

test.describe.configure({ mode: 'parallel' });

test('guarda: a página tem a densidade, a largura e a barra de rolagem do Android', async ({ page }) => {
  await openStableScreen(page, '/plantao');

  const screen = await page.evaluate(() => ({ width: window.innerWidth, density: window.devicePixelRatio }));
  expect(screen.width).toBe(ANDROID_PHONE.width);
  expect(screen.density).toBeCloseTo(ANDROID_PHONE.density, 3);

  await page.locator('.menu-toggle').filter({ visible: true }).first().click();
  const overlay = await page.locator('.sidenav-overlay').boundingBox();
  expect(overlay.width, 'a barra de rolagem não ocupa largura').toBe(ANDROID_PHONE.width);
});

for (const route of CLIENT_SCREENS) {
  test(`${route} inteira continua igual no Android`, async ({ page }) => {
    await openStableScreen(page, route);

    await expect(page).toHaveScreenshot(`${fileName('android', route)}-inteira.png`, {
      ...DEVICE_SCREENSHOT_OPTIONS,
      fullPage: true,
    });
  });
}

for (const state of [...CLIENT_STATES, ...MOBILE_ONLY_STATES]) {
  test(`${state.name} continua igual no Android`, async ({ page }) => {
    await state.open(page);

    await expect(page).toHaveScreenshot(`android-${state.name}.png`, DEVICE_SCREENSHOT_OPTIONS);
  });
}

test('as linhas do cabeçalho e da barra inferior continuam exatas no Android', async ({ page }) => {
  await openStableScreen(page, '/meu-clube');
  const { width, height } = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));

  await expect(page).toHaveScreenshot('android-cabecalho-exato.png', {
    ...EXACT_SCREENSHOT_OPTIONS,
    clip: { x: 0, y: 0, width, height: HEADER_HEIGHT },
  });
  await expect(page).toHaveScreenshot('android-barra-inferior-exata.png', {
    ...EXACT_SCREENSHOT_OPTIONS,
    clip: { x: 0, y: height - BOTTOM_BAR_HEIGHT, width, height: BOTTOM_BAR_HEIGHT },
  });
});
