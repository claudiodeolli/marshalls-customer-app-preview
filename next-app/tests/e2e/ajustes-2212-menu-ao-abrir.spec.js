// P-261222-01: the side menu showed open for a moment when a page loaded on a phone.
const { test, expect } = require('@playwright/test');
const { openStableScreen } = require('./helpers/trava');

const MOBILE_WIDTHS = [360, 390, 1199];
const DESKTOP_WIDTH = 1200;
const MENU_ANIMATION_IN_MILLISECONDS = 400;
const VIEWPORT_HEIGHT = 780;

async function recordMenuRightEdges(page) {
  await page.addInitScript(() => {
    window.menuRightEdges = [];
    const recordFrame = () => {
      const menu = document.querySelector('.main-menu');
      if (menu !== null) window.menuRightEdges.push(menu.getBoundingClientRect().right);
      requestAnimationFrame(recordFrame);
    };
    recordFrame();
  });
}

const readMenuRightEdges = (page) => page.evaluate(() => window.menuRightEdges);

for (const width of MOBILE_WIDTHS) {
  test(`o menu lateral nunca aparece ao abrir a página em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
    await recordMenuRightEdges(page);

    await openStableScreen(page, '/plantao');
    const edgesWhileLoading = await readMenuRightEdges(page);

    expect(edgesWhileLoading.length, 'guarda: o menu foi medido durante a abertura').toBeGreaterThan(5);
    expect(Math.max(...edgesWhileLoading)).toBeLessThanOrEqual(0);
  });
}

test('o botão do menu continua abrindo e fechando no celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: VIEWPORT_HEIGHT });
  await openStableScreen(page, '/plantao');
  const menu = page.locator('.main-menu');

  await page.locator('.menu-toggle').filter({ visible: true }).first().click();
  await page.waitForTimeout(MENU_ANIMATION_IN_MILLISECONDS);
  expect((await menu.boundingBox()).x).toBe(0);

  await page.locator('.sidenav-overlay').click({ position: { x: 370, y: 400 } });
  await page.waitForTimeout(MENU_ANIMATION_IN_MILLISECONDS);
  const closedMenu = await menu.boundingBox();
  expect(closedMenu.x + closedMenu.width).toBeLessThanOrEqual(0);
});

test('no desktop o menu continua visível ao abrir e ao alargar a janela', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: VIEWPORT_HEIGHT });
  await openStableScreen(page, '/plantao');

  await page.setViewportSize({ width: DESKTOP_WIDTH, height: VIEWPORT_HEIGHT });
  await page.waitForTimeout(MENU_ANIMATION_IN_MILLISECONDS);
  expect((await page.locator('.main-menu').boundingBox()).x).toBe(0);

  await openStableScreen(page, '/plantao');
  expect((await page.locator('.main-menu').boundingBox()).x).toBe(0);
});
