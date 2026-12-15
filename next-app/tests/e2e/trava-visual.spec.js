// Trava visual: cada tela já aprovada pelo cliente é comparada, pixel a pixel,
// com a foto de referência guardada em trava-visual.spec.js-snapshots/.
// Qualquer mudança visual não pedida faz o teste falhar antes do envio.
//
// Quando o cliente aprovar uma mudança de propósito, atualize as fotos com:
//   npx playwright test tests/e2e/trava-visual.spec.js --update-snapshots
const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const FIXED_NOW = new Date('2026-12-12T10:00:00-03:00');
const SCREENSHOT_OPTIONS = { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.002 };

const MOBILE_SCREENS = [
  '/plantao',
  '/home',
  '/historico',
  '/agendamentos',
  '/encaminhamentos',
  '/meus-dados',
  '/meus-arquivos',
  '/minha-conta',
  '/mudar-senha',
  '/canais-de-contato',
  '/encerrar-conta',
];

const DESKTOP_SCREENS = [
  '/plantao',
  '/historico',
  '/agendamentos',
  '/encaminhamentos',
  '/meus-dados',
  '/meus-arquivos',
  '/minha-conta',
  '/mudar-senha',
  '/canais-de-contato',
  '/encerrar-conta',
];

async function openStableScreen(page, route) {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.goto(route);
  await esperarCarregamento(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

function snapshotName(viewportName, route) {
  return `${viewportName}${route.replace(/\//g, '-')}.png`;
}

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const route of MOBILE_SCREENS) {
    test(`${route} continua igual à versão aprovada`, async ({ page }) => {
      await openStableScreen(page, route);

      await expect(page).toHaveScreenshot(snapshotName('mobile', route), SCREENSHOT_OPTIONS);
    });
  }

  test('/historico rolada mantém o desenho do topo', async ({ page }) => {
    await openStableScreen(page, '/historico');
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(400);

    await expect(page).toHaveScreenshot('mobile-historico-rolada.png', SCREENSHOT_OPTIONS);
  });

  test('/meus-dados rolada some exatamente na curva do cabeçalho', async ({ page }) => {
    await openStableScreen(page, '/meus-dados');
    await page.evaluate(() => window.scrollTo(0, 1150));
    await page.waitForTimeout(400);

    await expect(page).toHaveScreenshot('mobile-meus-dados-rolada.png', SCREENSHOT_OPTIONS);
  });

  for (const [nome, rota, testid] of [
    ['encaminhamento', '/schedule/calendar?referral=ref-003', 'booking-rules-alert-referral'],
    ['avulsa', '/schedule/calendar?avulsaSpec=spec-003', 'booking-rules-alert-avulsa'],
  ]) {
    test(`aviso "Importante!" (${nome}) continua alinhado à esquerda`, async ({ page }) => {
      await page.clock.setFixedTime(FIXED_NOW);
      await page.goto(rota);
      const warning = page.getByTestId(testid);
      await expect(warning).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(600);

      await expect(warning).toHaveScreenshot(`mobile-aviso-importante-${nome}.png`, SCREENSHOT_OPTIONS);
    });
  }
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  for (const route of DESKTOP_SCREENS) {
    test(`${route} continua igual à versão aprovada`, async ({ page }) => {
      await openStableScreen(page, route);

      await expect(page).toHaveScreenshot(snapshotName('desktop', route), SCREENSHOT_OPTIONS);
    });
  }

  test('menu lateral em tela baixa continua igual', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 740 });
    await openStableScreen(page, '/plantao');

    await expect(page.locator('.main-menu')).toHaveScreenshot('desktop-menu-tela-baixa.png', SCREENSHOT_OPTIONS);
  });
});
