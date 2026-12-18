const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const DESKTOP_VIEWPORT = { viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false };

async function openHistoryPage(page) {
  await page.goto('/historico');
  await esperarCarregamento(page);
  await expect(page.locator('.card >> visible=true').first()).toBeVisible({ timeout: 20000 });
}

async function openPurchaseModal(page) {
  await page.locator('button:text-is("Detalhes da compra") >> visible=true').first().click();
  const modal = page.getByTestId('modal-compra');
  await expect(modal).toBeVisible();
  return modal;
}

async function checkPurchaseTypography(modal) {
  await expect(modal.getByRole('heading', { name: 'Detalhes da compra' })).toHaveCSS('font-size', '18px');

  const labels = modal.locator('small._hist-modal-label');
  const labelCount = await labels.count();
  expect(labelCount).toBeGreaterThan(0);
  for (let index = 0; index < labelCount; index += 1) {
    await expect(labels.nth(index), `rótulo ${index + 1}`).toHaveCSS('font-size', '12px');
  }

  const values = modal.locator('p._hist-modal-value');
  const valueCount = await values.count();
  expect(valueCount).toBeGreaterThan(0);
  for (let index = 0; index < valueCount; index += 1) {
    await expect(values.nth(index), `valor ${index + 1}`).toHaveCSS('font-size', '15px');
  }

  await expect(modal.getByRole('button', { name: 'Fechar' })).toHaveCSS('font-size', '15.5px');

  await expect.poll(async () => modal.evaluate(element => {
    const images = [...element.querySelectorAll('img')];
    return images.length > 0 && images.every(image => image.complete);
  }), { timeout: 15000 }).toBe(true);

  const iconBoxes = await modal.locator('img').evaluateAll(images => images.map(image => {
    const box = image.getBoundingClientRect();
    return { src: image.getAttribute('src'), width: box.width, height: box.height };
  }));

  expect(iconBoxes[0].src, 'o carrinho do título').toContain('shopping_cart');
  expect(iconBoxes[0].width).toBeCloseTo(20, 0);
  expect(iconBoxes[0].height).toBeCloseTo(20, 0);
  for (const iconBox of iconBoxes.slice(1)) {
    expect(iconBox.width, `ícone ${iconBox.src}`).toBeCloseTo(18, 0);
    expect(iconBox.height, `ícone ${iconBox.src}`).toBeCloseTo(18, 0);
  }
}

test.describe('mobile', () => {
  test('modal de Encaminhamento usa título 18, rótulos 12, valores 15 e Fechar 15.5', async ({ page }) => {
    await openHistoryPage(page);
    await page.locator('button:text-is("Ver encaminhamento") >> visible=true').first().click();
    const modal = page.getByTestId('modal-encaminhamento');
    await expect(modal).toBeVisible();

    await expect(modal.getByRole('heading', { name: 'Encaminhamento' })).toHaveCSS('font-size', '18px');

    const labels = modal.locator('small._hist-modal-label');
    const labelCount = await labels.count();
    expect(labelCount).toBeGreaterThan(0);
    for (let index = 0; index < labelCount; index += 1) {
      await expect(labels.nth(index), `rótulo ${index + 1}`).toHaveCSS('font-size', '12px');
    }

    const values = modal.locator('p._hist-modal-value');
    const valueCount = await values.count();
    expect(valueCount).toBeGreaterThan(0);
    for (let index = 0; index < valueCount; index += 1) {
      await expect(values.nth(index), `valor ${index + 1}`).toHaveCSS('font-size', '15px');
    }

    await expect(modal.getByRole('button', { name: 'Fechar' })).toHaveCSS('font-size', '15.5px');
  });

  test('modal de Detalhes da compra usa as fontes e os ícones do pedido', async ({ page }) => {
    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);
    await checkPurchaseTypography(modal);
  });

  test('a modal de Detalhes da compra cabe em 375x667 e rola só o conteúdo', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);

    const modalBox = await modal.boundingBox();
    expect(modalBox.y).toBeGreaterThanOrEqual(0);
    expect(modalBox.y + modalBox.height).toBeLessThanOrEqual(667);

    const modalContent = page.getByTestId('modal-compra-conteudo');
    await expect(modalContent).toHaveCSS('overflow-y', 'auto');

    const scrollMetrics = await modalContent.evaluate(element => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
    }));
    expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.clientHeight);

    const invoiceLinkIsReachable = await modal.evaluate(element => {
      const content = element.querySelector('[data-testid="modal-compra-conteudo"]');
      content.scrollTop = content.scrollHeight;
      const invoiceLink = element.querySelector('a[href*="nota-fiscal"]');
      const contentBox = content.getBoundingClientRect();
      const invoiceLinkBox = invoiceLink.getBoundingClientRect();
      return invoiceLinkBox.top >= contentBox.top && invoiceLinkBox.bottom <= contentBox.bottom;
    });
    expect(invoiceLinkIsReachable).toBe(true);
    await expect(modal.getByRole('button', { name: 'Fechar' })).toBeVisible();
  });

  test('o link NOTA FISCAL fica abaixo, alinhado ao fim do valor do status, com 12px e o documento no href', async ({
    page,
  }) => {
    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);

    const invoiceLink = modal.getByRole('link', { name: 'NOTA FISCAL', exact: true });
    await expect(invoiceLink).toBeVisible();
    await expect(invoiceLink).toHaveText('NOTA FISCAL');
    await expect(invoiceLink).toHaveCSS('font-size', '12px');

    const paidStatus = modal.locator('p._hist-modal-value', { hasText: 'Pago' });
    await expect(paidStatus).toHaveCount(1);

    const statusRow = paidStatus.locator('..');
    await expect(statusRow.getByRole('link', { name: 'NOTA FISCAL', exact: true })).toBeVisible();

    const alignment = await statusRow.evaluate(row => {
      const statusBox = row.querySelector('p').getBoundingClientRect();
      const linkBox = row.querySelector('a').getBoundingClientRect();
      return {
        isBelowStatus: linkBox.top >= statusBox.bottom - 1,
        gapAfterStatus: linkBox.left - statusBox.right,
      };
    });

    expect(alignment.isBelowStatus, 'o link deve ficar abaixo do valor do status').toBe(true);
    expect(alignment.gapAfterStatus, 'o link deve começar no fim do valor do status').toBeGreaterThanOrEqual(0);
    expect(alignment.gapAfterStatus, 'o link não deve se afastar do valor do status').toBeLessThanOrEqual(12);

    expect(await invoiceLink.getAttribute('href')).toMatch(/\/docs\/nota-fiscal-.+\.pdf$/);
    expect(await invoiceLink.getAttribute('target')).toBe('_blank');
  });

  test('o link da nota fiscal sublinha no toque', async ({ page }) => {
    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);
    const invoiceLink = modal.getByRole('link', { name: 'NOTA FISCAL', exact: true });

    await expect(invoiceLink).toHaveCSS('text-decoration-line', 'none');

    await invoiceLink.scrollIntoViewIfNeeded();
    const invoiceBox = await invoiceLink.boundingBox();
    await page.mouse.move(invoiceBox.x + invoiceBox.width / 2, invoiceBox.y + invoiceBox.height / 2);
    await page.mouse.down();
    await expect(invoiceLink).toHaveCSS('text-decoration-line', 'underline');
    await page.mouse.move(5, 5);
    await page.mouse.up();
  });

  test('Histórico de pagamentos mostra as compras avulsas em um bloco separado', async ({ page }) => {
    await page.goto('/minha-conta');
    await esperarCarregamento(page);

    const subscriptionBlock = page.getByTestId('historico-assinaturas');
    await expect(subscriptionBlock).toBeVisible({ timeout: 20000 });

    const singlePurchasesBlock = page.getByTestId('historico-compras-avulsas');
    await expect(singlePurchasesBlock).toBeVisible();

    for (const heading of ['Compra Avulsa', 'Consulta', 'Data da compra', 'Descrição', 'Valor', 'Situação', 'Nota Fiscal']) {
      await expect(singlePurchasesBlock.getByText(heading, { exact: true })).toBeVisible();
    }

    await expect(singlePurchasesBlock.getByText('MarshallsMed Avulsa').first()).toBeVisible();
    await expect(singlePurchasesBlock.getByText('Pago').first()).toBeVisible();

    const invoiceLinks = singlePurchasesBlock.getByRole('link', { name: 'Visualizar' });
    expect(await invoiceLinks.count()).toBeGreaterThan(0);
    expect(await invoiceLinks.first().getAttribute('href')).toMatch(/\/docs\/nota-fiscal-.+\.pdf$/);

    const subscriptionBox = await subscriptionBlock.boundingBox();
    const singlePurchasesBox = await singlePurchasesBlock.boundingBox();
    expect(singlePurchasesBox.y).toBeGreaterThan(subscriptionBox.y + subscriptionBox.height);
  });
});

test.describe('desktop', () => {
  test.use(DESKTOP_VIEWPORT);

  test('modal de Detalhes da compra mantém fontes e ícones no desktop', async ({ page }) => {
    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);
    await checkPurchaseTypography(modal);
  });

  test('o link da nota fiscal sublinha no hover', async ({ page }) => {
    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);
    const invoiceLink = modal.getByRole('link', { name: 'NOTA FISCAL', exact: true });

    await expect(invoiceLink).toHaveCSS('text-decoration-line', 'none');

    await invoiceLink.hover();
    await expect(invoiceLink).toHaveCSS('text-decoration-line', 'underline');
  });

  test('o link da nota fiscal abre o documento', async ({ page }) => {
    await page.context().route('**/docs/nota-fiscal-demo.pdf', route => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<html><body>Nota Fiscal</body></html>',
    }));

    await openHistoryPage(page);
    const modal = await openPurchaseModal(page);
    const invoiceLink = modal.getByRole('link', { name: 'NOTA FISCAL', exact: true });
    await expect(invoiceLink).toHaveAttribute('href', /\/docs\/nota-fiscal-demo\.pdf$/);

    const [documentPage] = await Promise.all([page.waitForEvent('popup'), invoiceLink.click()]);
    await documentPage.waitForLoadState();
    expect(documentPage.url()).toMatch(/\/docs\/nota-fiscal-demo\.pdf$/);
    await documentPage.close();
  });

  test('o PDF da nota fiscal é servido pelo próprio app', async ({ request }) => {
    const response = await request.get('/docs/nota-fiscal-demo.pdf');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    expect((await response.body()).byteLength).toBeGreaterThan(1000);
  });

  test('o nome do documento fica em #4DAAB6 e passa a #4F68C7 sublinhado no hover', async ({ page }) => {
    await openHistoryPage(page);
    await page.locator('text=Documentos do atendimento >> visible=true').first().click();

    const documentLink = page.locator('._doc-link >> visible=true').first();
    const documentName = documentLink.locator('._doc-nome');

    await expect(documentLink).toHaveCSS('color', 'rgb(77, 170, 182)');
    await expect(documentName).toHaveCSS('text-decoration-line', 'none');

    await documentLink.hover();
    await expect(documentLink).toHaveCSS('color', 'rgb(79, 104, 199)');
    await expect(documentName).toHaveCSS('text-decoration-line', 'underline');
  });

  test('o calendário do filtro abre para baixo com a caixa arredondada', async ({ page }) => {
    await openHistoryPage(page);
    await page.getByText('Procurar consultas').click();

    const dateField = page.locator('._hist-date-field-button').first();
    await expect(dateField).toBeVisible();
    await dateField.click();

    const calendar = page.getByTestId('hist-calendar');
    await expect(calendar).toBeVisible();
    await expect(calendar).toHaveCSS('border-radius', '12px');

    const dateFieldBox = await dateField.boundingBox();
    const calendarBox = await calendar.boundingBox();
    expect(calendarBox.y).toBeGreaterThanOrEqual(dateFieldBox.y + dateFieldBox.height);

    const dayButton = calendar.locator('._hist-calendar-day[data-outside-month="false"]').nth(10);
    const dayNumber = (await dayButton.innerText()).padStart(2, '0');
    await dayButton.click();

    await expect(page.getByTestId('hist-calendar')).toHaveCount(0);
    await expect(dateField).toContainText(dayNumber);
  });
});
