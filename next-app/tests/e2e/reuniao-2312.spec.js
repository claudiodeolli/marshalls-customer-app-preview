// Pedidos da reunião presencial de 23/12 (pedidos/registro/2026-12-23-reuniao.md).
const { test, expect } = require('@playwright/test');
const { CLIENT_STATES, openStableScreen } = require('./helpers/trava');

const IPHONE_13_SAFARI = { width: 390, height: 664 };
const PHONES = [{ width: 360, height: 640 }, IPHONE_13_SAFARI, { width: 384, height: 700 }, { width: 430, height: 739 }];
const DESKTOP = { width: 1440, height: 900 };
const RESCHEDULE_INNER_SPACING = 24.5;

const openState = (page, name) => CLIENT_STATES.find((state) => state.name === name).open(page);
const symptom = (page, name) => page.getByRole('checkbox', { name });
const visibleButton = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();

async function openEmergencyFlow(page) {
  await openStableScreen(page, '/plantao');
  await page
    .getByRole('button', { name: /entrar|iniciar|atendimento/i })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.getByTestId('anamnese-select')).toBeVisible();
}

// A modal that has just mounted may not have its opening animation registered
// yet, and one replaced on re-render is cancelled: only two still frames in a
// row mean that the size is final.
async function finishAnimations(page) {
  const isStill = () =>
    page.evaluate(async () => {
      const isOpening = () =>
        document
          .getAnimations()
          .some(
            (animation) =>
              animation.playState !== 'finished' && Number.isFinite(animation.effect.getComputedTiming().endTime),
          );
      const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

      await nextFrame();
      if (isOpening()) return false;
      await nextFrame();
      return !isOpening();
    });
  await expect.poll(isStill).toBe(true);
}

async function measureVerticalMargins(page) {
  await finishAnimations(page);
  return page.evaluate(() => {
    const card = document.querySelector('._modal-portal > div > div').getBoundingClientRect();
    return { above: card.top, below: window.innerHeight - card.bottom, height: card.height };
  });
}

async function measureInnerSpacing(page) {
  await finishAnimations(page);
  return page.evaluate(() => {
    const card = document.querySelector('._modal-portal .card');
    const cardBox = card.getBoundingClientRect();
    const text = card.querySelector('h5, p').getBoundingClientRect();
    const buttons = [...card.querySelectorAll('button')].map((button) => button.getBoundingClientRect());
    return {
      top: text.top - cardBox.top,
      left: text.left - cardBox.left,
      right: cardBox.right - Math.max(...buttons.map((button) => button.right)),
      bottom: cardBox.bottom - Math.max(...buttons.map((button) => button.bottom)),
    };
  });
}

test('R01 — a animação da borda aparece com "Reduzir Movimento" ligado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStableScreen(page, '/schedule/calendar');
  await page.getByText('Cardiologia', { exact: true }).first().click();
  const line = page.locator('[class*="snake_"]').first();
  await expect(line).toBeAttached();
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'guarda').toBe(true);
  await expect(line).toHaveCSS('display', 'block');
  await expect(line).toHaveCSS('animation-duration', '5s');
  expect(await line.evaluate((element) => element.getAnimations()[0]?.playState)).toBe('running');
});

for (const phone of PHONES) {
  test(`R02 — em ${phone.width}x${phone.height} o pronto atendimento tem a folga da Política de Privacidade`, async ({
    page,
  }) => {
    await page.setViewportSize(phone);
    await openStableScreen(page, '/meus-dados');
    await page.getByText('Privacidade e proteção dos seus dados').filter({ visible: true }).first().click();
    const privacy = await measureVerticalMargins(page);
    await openEmergencyFlow(page);
    const emergency = await measureVerticalMargins(page);

    expect(privacy.above, 'a privacidade deixa 5% livres').toBeCloseTo(phone.height * 0.05, 0);
    expect(emergency.above, 'mesma folga em cima').toBeCloseTo(privacy.above, 0);
    expect(emergency.below, 'mesma folga embaixo').toBeCloseTo(privacy.below, 0);
  });
}

test('R02 — a altura usa a área visível, sem a barra do navegador', async ({ page }) => {
  await openEmergencyFlow(page);
  const heightRules = await page.evaluate(() => {
    const rules = [];
    const visit = (list) => {
      for (const rule of list) {
        if (rule.selectorText && /_attendance-flow-card|_privacy-policy-card/.test(rule.selectorText)) {
          rules.push(rule.style.maxHeight);
        }
        if (rule.cssRules) visit(rule.cssRules);
      }
    };
    const ownSheets = [...document.styleSheets].filter(
      (sheet) => sheet.href === null || new URL(sheet.href).origin === window.location.origin,
    );
    for (const sheet of ownSheets) visit(sheet.cssRules);
    return rules;
  });
  expect(heightRules.filter((height) => height === '90dvh')).toHaveLength(2);
});

for (const { viewport, checkboxLeft } of [
  { viewport: IPHONE_13_SAFARI, checkboxLeft: 18 },
  { viewport: DESKTOP, checkboxLeft: 28 },
]) {
  test(`R03 — em ${viewport.width}px o título do pronto atendimento fica na linha das checkboxes`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openEmergencyFlow(page);
    await finishAnimations(page);
    const lefts = await page.evaluate(() => ({
      title: document.querySelector('._attendance-flow-header-title h5').getBoundingClientRect().left,
      checkbox: document.querySelector('._attendance-option-mark').getBoundingClientRect().left,
      card: document.querySelector('._attendance-flow-card').getBoundingClientRect().left,
    }));
    expect(lefts.checkbox - lefts.card, 'a checkbox não se mexe').toBeCloseTo(checkboxLeft, 1);
    expect(lefts.title).toBeCloseTo(lefts.checkbox, 1);
  });
}

for (const state of [
  'reagendar-confirmacao',
  'cancelar-encaminhamento-no-prazo',
  'cancelar-encaminhamento-fora-do-prazo',
  'cancelar-avulsa-no-prazo',
  'cancelar-avulsa-fora-do-prazo',
]) {
  for (const width of [390, 700]) {
    test(`R04 — ${state} em ${width}px tem o espaço interno da Reagendar`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await openState(page, state);
      const spacing = await measureInnerSpacing(page);
      for (const [side, value] of Object.entries(spacing)) {
        expect(value, side).toBeCloseTo(RESCHEDULE_INNER_SPACING, 0);
      }
    });
  }
}

test('R04 — a modal mais alta cabe e rola no menor celular', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openState(page, 'cancelar-avulsa-fora-do-prazo');
  const margins = await measureVerticalMargins(page);
  expect(margins.above).toBeGreaterThanOrEqual(15.5);
  expect(margins.below).toBeGreaterThanOrEqual(15.5);
  await visibleButton(page, 'Cancelar consulta').click();
  await expect(page.getByText('Cancelar consulta?')).toHaveCount(0);
});

test('R05 — as duas últimas opções só avançam no botão e desmarcam o resto', async ({ page }) => {
  await openEmergencyFlow(page);
  for (const name of ['Não tenho sintomas, busco orientação', 'Prefiro informar durante a consulta']) {
    await symptom(page, 'Febre').click();
    await symptom(page, 'Tosse').click();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2);
    await symptom(page, name).click();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await expect(symptom(page, name)).toBeChecked();
    await expect(page.getByTestId('anamnese-select'), 'não avança sozinho').toBeVisible();
    await expect(page.getByTestId('anamnese-advance')).toBeEnabled();
  }
  await page.getByTestId('anamnese-advance').click();
  await expect(page.getByTestId('medication-select')).toBeVisible();
});

test('R05 — "Outro sintoma" e as demais opções se desmarcam', async ({ page }) => {
  await openEmergencyFlow(page);
  await symptom(page, 'Febre').click();
  await symptom(page, 'Tosse').click();
  await symptom(page, 'Outro sintoma').click();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
  await expect(symptom(page, 'Outro sintoma')).toBeChecked();
  await symptom(page, 'Febre').click();
  await expect(symptom(page, 'Outro sintoma')).not.toBeChecked();
  await expect(symptom(page, 'Febre')).toBeChecked();
  await symptom(page, 'Prefiro informar').click();
  await symptom(page, 'Outro sintoma').click();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
  await symptom(page, 'Outro sintoma').click();
  await expect(page.getByTestId('anamnese-advance'), 'sem opção marcada').toBeDisabled();
});

test('R06 — Voltar refaz o caminho inteiro, uma tela por vez e com as respostas', async ({ page }) => {
  await openEmergencyFlow(page);
  await symptom(page, 'Outro sintoma').click();
  await page.getByTestId('anamnese-advance').click();
  await page.getByTestId('anamnese-other-textarea').fill('Dor no joelho');
  await page.getByTestId('anamnese-describe-advance').click();
  await page.getByTestId('anamnese-confirm').click();
  await page.getByRole('radio', { name: 'Sim' }).click();
  await page.getByTestId('medication-advance').click();
  await page.getByTestId('medication-textarea').fill('Dipirona');
  await page.getByTestId('medication-describe-advance').click();
  await page.getByTestId('medication-confirm').click();

  await page.getByTestId('attachment-back').click();
  await expect(page.getByTestId('medication-review-text')).toHaveText('Dipirona');
  await page.getByTestId('medication-review-back').click();
  await expect(page.getByTestId('medication-textarea')).toHaveValue('Dipirona');
  await page.getByTestId('medication-describe-back').click();
  await expect(page.getByRole('radio', { name: 'Sim' })).toBeChecked();
  await page.getByTestId('medication-back').click();
  await expect(page.getByTestId('anamnese-review-item')).toHaveText('Dor no joelho');
  await page.getByTestId('anamnese-back').click();
  await expect(page.getByTestId('anamnese-other-textarea')).toHaveValue('Dor no joelho');
  await page.getByTestId('anamnese-describe-back').click();
  await expect(symptom(page, 'Outro sintoma')).toBeChecked();
});

test('R06 — depois de um atalho, Voltar mostra a lista de sintomas', async ({ page }) => {
  await openEmergencyFlow(page);
  await symptom(page, 'Não tenho sintomas').click();
  await page.getByTestId('anamnese-advance').click();
  await page.getByRole('radio', { name: 'Prefiro informar' }).click();
  await page.getByTestId('medication-advance').click();
  await page.getByTestId('attachment-back').click();
  await expect(page.getByRole('radio', { name: 'Prefiro informar' })).toBeChecked();
  await page.getByTestId('medication-back').click();
  await expect(symptom(page, 'Não tenho sintomas')).toBeChecked();
});

test('R07 — no celular o botão bloqueado abre só a modal, com o espaço certo', async ({ page }) => {
  await openStableScreen(page, '/agendamentos');
  const blocked = page.locator('._blocked-enter').filter({ visible: true }).first();
  await blocked.tap();
  await expect(visibleButton(page, 'Entendi')).toBeVisible();
  await expect(blocked.locator('._blocked-tip')).toHaveCSS('visibility', 'hidden');
  const spacing = await measureInnerSpacing(page);
  for (const [side, value] of Object.entries(spacing)) {
    expect(value, side).toBeCloseTo(RESCHEDULE_INNER_SPACING, 0);
  }
});

test.describe('desktop', () => {
  test.use({ viewport: DESKTOP, isMobile: false, hasTouch: false });

  test('R07 — no desktop o balão continua aparecendo ao passar o mouse', async ({ page }) => {
    await openStableScreen(page, '/agendamentos');
    const blocked = page.locator('._blocked-enter').filter({ visible: true }).first();
    await expect(blocked.locator('._blocked-tip')).toHaveCSS('visibility', 'hidden');
    await blocked.hover();
    await expect(blocked.locator('._blocked-tip')).toHaveCSS('visibility', 'visible');
  });
});

const WAYS_BACK = {
  botão: (page) => page.getByRole('button', { name: '← Voltar' }).click(),
  aparelho: (page) => page.goBack(),
};

async function reschedule(page, doctorName) {
  await openStableScreen(page, '/agendamentos');
  const card = page.locator('.card', { hasText: doctorName }).filter({ visible: true }).first();
  await card.getByRole('button', { name: 'Reagendar', exact: true }).first().click();
  await visibleButton(page, 'Reagendar consulta').click();
  await visibleButton(page, 'Escolher agora').click();
}

const ENTRIES = [
  {
    name: 'Encaminhamentos',
    url: /\/encaminhamentos\/?$/,
    open: async (page) => {
      await openStableScreen(page, '/encaminhamentos');
      await page.locator('.btn-agendar-referral', { hasText: /^\s*Agendar/ }).first().click();
    },
  },
  {
    name: 'Reagendar por encaminhamento',
    url: /\/agendamentos\/?$/,
    open: (page) => reschedule(page, 'Renata Alves'),
  },
  { name: 'Reagendar avulsa', url: /\/agendamentos\/?$/, open: (page) => reschedule(page, 'Gustavo Pinto') },
];

for (const entry of ENTRIES) {
  for (const [way, goBack] of Object.entries(WAYS_BACK)) {
    test(`R08 — ${entry.name}: voltar pelo ${way} cai na tela de origem`, async ({ page }) => {
      await entry.open(page);
      await visibleButton(page, 'Entendi').click();
      await expect(page.getByTestId('calendario'), 'guarda: chegou ao calendário').toBeVisible();
      await goBack(page);
      await expect(page).toHaveURL(entry.url);
    });
  }
}

test('R08 — quem escolhe a especialidade na lista continua voltando para a lista', async ({ page }) => {
  await openStableScreen(page, '/schedule/calendar');
  await page.getByText('Cardiologia', { exact: true }).first().click();
  await page.locator('[class*="snakeCard"]').first().click();
  await visibleButton(page, 'Confirmar').click();
  await visibleButton(page, 'Entendi').click();
  await page.getByRole('button', { name: '← Voltar' }).click();
  await expect(page.getByPlaceholder('Buscar especialidade')).toBeVisible();
});
