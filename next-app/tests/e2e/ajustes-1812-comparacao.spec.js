// Points that had changed with no request since the stable version of 14/11.
// P-261218-C03 to C07. The expected values were measured on that version.
const { test, expect } = require('@playwright/test');
const { openStableScreen } = require('./helpers/trava');

const PHONE = { width: 390, height: 844 };
const PHONE_ON_ITS_SIDE = { width: 844, height: 390 };
const DESKTOP = { width: 1440, height: 900 };
const PDF_FILE = { name: 'exame.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') };

async function openDependentForm(page) {
  await openStableScreen(page, '/minha-conta');
  await page.getByRole('button', { name: 'Gerenciar Assinatura' }).click();
  await page.getByRole('button', { name: 'Alterar Plano' }).click();
  await page.getByRole('button', { name: 'Confirmar alteração' }).click();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: '+ Adicionar dependente' }).click();
  return page.getByTestId('dependent-form');
}

async function openAttachmentStep(page) {
  await openStableScreen(page, '/plantao');
  await page.getByRole('button', { name: /Iniciar atendimento/ }).click();
  await page.getByRole('checkbox', { name: 'Prefiro informar durante a consulta' }).click();
  const medicationOption = page.getByRole('radio', { name: 'Prefiro informar durante a consulta' });
  if (!(await medicationOption.isVisible())) await page.getByRole('button', { name: 'Avançar' }).click();
  await medicationOption.click();
  await page.getByRole('button', { name: 'Avançar' }).click();
  await page.getByTestId('attachment-choose-files').click();
  await expect(page.getByTestId('attachment-form')).toBeVisible();
}

async function expectRoundedFormButtons(page) {
  await expect(page.getByTitle('Formatos e limites aceitos')).toHaveCSS('border-radius', '50%');
  await expect(page.getByTestId('attachment-form-back')).toHaveCSS('border-radius', '24px');
  await expect(page.getByTestId('attachment-form-submit')).toHaveCSS('border-radius', '24px');
  await expect(page.getByTestId('attachment-form-submit')).toHaveCSS('background-image', /linear-gradient/);
}

for (const [viewportName, viewport] of [
  ['desktop', DESKTOP],
  ['celular', PHONE],
]) {
  test(`C04 — formulário de envio com o desenho de 14/11 (${viewportName})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStableScreen(page, '/meus-arquivos');
    await page.getByRole('button', { name: 'Enviar novo arquivo' }).click();
    await expectRoundedFormButtons(page);

    const sendingDate = page.locator('#attachment-form-date');
    expect((await sendingDate.boundingBox()).width).toBeCloseTo(110, 0);
    await expect(sendingDate).toHaveCSS('background-color', 'rgb(243, 242, 247)');

    await page.getByTestId('attachment-form-submit').click();
    await expect(page.locator('._attachment-form-alert')).toHaveCSS('padding', '8px 14px');

    await page.locator('#attachment-form-file').setInputFiles(PDF_FILE);
    const cancelFile = page.getByRole('button', { name: 'Cancelar', exact: true });
    await expect(cancelFile).toHaveCSS('border-radius', '24px');
    const chosenFileBox = await page.locator('._attachment-form-chosen-file').boundingBox();
    expect((await cancelFile.boundingBox()).width).toBeCloseTo(chosenFileBox.width, 0);
  });

  test(`C04 e C07 — passo 3 e exclusão do anexo com cantos redondos (${viewportName})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openAttachmentStep(page);
    await expectRoundedFormButtons(page);

    await page.locator('#attachment-form-title').fill('Exame');
    await page.locator('#attachment-form-document-type').selectOption({ index: 1 });
    await page.locator('#attachment-form-file').setInputFiles(PDF_FILE);
    await page.getByTestId('attachment-form-submit').click();
    await page.getByTestId('attendance-attachment-delete').click();
    await expect(page.getByTestId('attachment-delete-cancel')).toHaveCSS('border-radius', '8px');
    await expect(page.getByTestId('attachment-delete-accept')).toHaveCSS('border-radius', '8px');
  });

  test(`C07 — opções de parentesco com cantos redondos (${viewportName})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const form = await openDependentForm(page);
    await form.getByRole('button', { name: 'Selecione...' }).click();
    await expect(page.locator('._parentesco-select-option').first()).toHaveCSS('border-radius', '8px');
  });
}

test('C05 — datas do Histórico iguais aos campos ao lado no desktop', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await openStableScreen(page, '/historico');
  await page.getByText('Procurar consultas').click();
  const dateField = page.getByRole('button', { name: /^Data inicial/ });
  await expect(dateField).toHaveCSS('border-radius', '11px');
  await expect(dateField).toHaveCSS('font-size', '16px');
  expect((await dateField.boundingBox()).height).toBe(42);

  const dateLabel = await page.locator('._hist-filter-date label').first().boundingBox();
  const typeLabel = await page.locator('._hist-filter-type label').first().boundingBox();
  expect(dateLabel.y).toBeCloseTo(typeLabel.y, 0);

  await dateField.click();
  await expect(page.getByRole('button', { name: 'Mês anterior' })).toHaveCSS('border-radius', '50%');
  await expect(page.locator('._hist-calendar-day').first()).toHaveCSS('border-radius', '8px');
});

test('C05 — campo do mês em Enviar arquivos arredondado no desktop', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await openStableScreen(page, '/meus-arquivos');
  await page.getByText('Toque para abrir').click();
  const monthField = page.getByTestId('month-picker-trigger');
  await expect(monthField).toHaveCSS('border-radius', '11px');
  expect((await monthField.boundingBox()).height).toBe(42);
  await expect(page.locator('input[type="month"]')).toBeHidden();

  await monthField.click();
  await expect(page.locator('._month-picker-month').first()).toHaveCSS('border-radius', '8px');
});

for (const [positionName, viewport] of [
  ['em pé', PHONE],
  ['deitado', PHONE_ON_ITS_SIDE],
]) {
  test.describe(`C03 — celular ${positionName}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test('o Histórico abre o calendário do aparelho e a data escolhida vale', async ({ page }) => {
      await openStableScreen(page, '/historico');
      await page.getByText('Procurar consultas').click();
      const initialDate = page.getByLabel('Data inicial', { exact: true });
      await expect(initialDate).toBeVisible();
      await expect(initialDate).toHaveAttribute('type', 'date');
      await expect(page.locator('._hist-date-field-button').first()).toBeHidden();

      await initialDate.fill('2026-12-01');
      await expect(initialDate).toHaveValue('2026-12-01');
      await expect(page.locator('._hist-date-field-button').first()).toContainText('01/12/2026');

      await initialDate.fill('');
      await expect(page.locator('._hist-date-field-button').first()).toContainText('dd/mm/aaaa');
    });

    test('Enviar arquivos abre o seletor de mês do aparelho', async ({ page }) => {
      await openStableScreen(page, '/meus-arquivos');
      await page.getByText('Toque para abrir').click();
      const month = page.getByLabel('Data de envio', { exact: true });
      await expect(month).toBeVisible();
      await expect(month).toHaveAttribute('type', 'month');
      await expect(page.getByTestId('month-picker-trigger')).toBeHidden();
      await month.fill('2026-11');
      await expect(month).toHaveValue('2026-11');
    });
  });
}

const FIELD_PAIRS = [
  ['Nome completo', 'DD/MM/AAAA'],
  ['email@exemplo.com', '(00) 00000-0000'],
  ['00000-000', 'Nome da rua'],
  ['Nº', 'Apto, sala...'],
  ['Sua cidade', 'UF'],
];

test('C06 — dependentes em duas colunas no desktop', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  const form = await openDependentForm(page);

  for (const [leftPlaceholder, rightPlaceholder] of FIELD_PAIRS) {
    const left = await form.getByPlaceholder(leftPlaceholder, { exact: true }).boundingBox();
    const right = await form.getByPlaceholder(rightPlaceholder, { exact: true }).boundingBox();
    expect(Math.abs(left.y - right.y), `${leftPlaceholder} e ${rightPlaceholder} na mesma linha`).toBeLessThanOrEqual(
      1.5,
    );
    expect(right.x).toBeGreaterThan(left.x + left.width);
  }
});

test('C06 — dependentes continuam em uma coluna no celular', async ({ page }) => {
  await page.setViewportSize(PHONE);
  const form = await openDependentForm(page);

  for (const [firstPlaceholder, secondPlaceholder] of FIELD_PAIRS) {
    const first = await form.getByPlaceholder(firstPlaceholder, { exact: true }).boundingBox();
    const second = await form.getByPlaceholder(secondPlaceholder, { exact: true }).boundingBox();
    expect(second.y).toBeGreaterThan(first.y + first.height);
  }
});
