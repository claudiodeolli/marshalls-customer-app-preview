const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const VALID_CPF = '529.982.247-25';

async function openFamiliarPlan(page) {
  await page.goto('/minha-conta');
  await esperarCarregamento(page);
  await page.getByRole('button', { name: 'Gerenciar Assinatura' }).click();
  await page.getByRole('button', { name: 'Alterar Plano' }).click();
  await page.getByRole('button', { name: 'Confirmar alteração' }).click();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByText('Plano de assinatura: Familiar')).toBeVisible();
}

async function addDependent(page, { name, parentesco, gender }) {
  await page.getByRole('button', { name: '+ Adicionar dependente' }).click();
  const form = page.getByTestId('dependent-form');
  await form.getByPlaceholder('Nome completo').fill(name);
  await form.getByPlaceholder('DD/MM/AAAA').fill('12/05/2010');
  await form.getByPlaceholder('000.000.000-00').fill(VALID_CPF);
  await form.getByTestId('parentesco-trigger').click();
  await page.getByTestId('parentesco-option').filter({ hasText: parentesco }).click();
  await form.getByRole('radio', { name: gender }).check();
  await form.getByPlaceholder('email@exemplo.com').fill('dependente@exemplo.com');
  await form.locator('input[placeholder="(00) 00000-0000"]').fill('48999998888');
  await form.locator('input[placeholder="00000-000"]').fill('88000-000');
  await form.getByPlaceholder('Nome da rua').fill('Rua das Flores');
  await form.getByPlaceholder('Nº').fill('123');
  await form.getByPlaceholder('Nome do bairro').fill('Centro');
  await form.getByPlaceholder('Sua cidade').fill('Florianópolis');
  await form.getByPlaceholder('UF').fill('SC');
  await form.getByRole('button', { name: 'Confirmar dependente' }).click();
  await expect(page.getByTestId('dependent-form')).toHaveCount(0);
}

test.describe('Minha assinatura familiar', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('os cards mostram nome, parentesco com gênero, CPF mascarado e o cadeado', async ({ page }) => {
    await openFamiliarPlan(page);

    await addDependent(page, { name: 'Mariana Oliveira da Silva', parentesco: 'Filho (a)', gender: 'Feminino' });
    await addDependent(page, { name: 'Pedro Oliveira da Silva', parentesco: 'Irmão (a)', gender: 'Masculino' });
    await addDependent(page, { name: 'Maria Aparecida da Silva Oliveira Nascimento', parentesco: 'Neto (a)', gender: 'Não-binário' });

    const cards = page.getByTestId('dependent-card');
    await expect(cards).toHaveCount(3);

    await expect(cards.nth(0)).toContainText('Mariana Oliveira da Silva');
    await expect(cards.nth(0)).toContainText('Filha');
    await expect(cards.nth(0)).toContainText('CPF •••.•••.•••-25');
    await expect(cards.nth(0)).toContainText('Alteração somente via suporte');

    await expect(cards.nth(1)).toContainText('Irmão');
    await expect(cards.nth(2)).toContainText('Neto (a)');

    const textStyles = await cards.nth(2).locator('._dependent-card-name').evaluate(element => {
      const style = getComputedStyle(element);
      return {
        overflow: style.overflow,
        textOverflow: style.textOverflow,
        whiteSpace: style.whiteSpace,
        clipped: element.scrollWidth > element.clientWidth,
      };
    });
    expect(textStyles.overflow).toBe('hidden');
    expect(textStyles.textOverflow).toBe('ellipsis');
    expect(textStyles.whiteSpace).toBe('nowrap');

    await page.setViewportSize({ width: 390, height: 844 });
    const clippedOnMobile = await cards.nth(2).locator('._dependent-card-name').evaluate(element => element.scrollWidth > element.clientWidth);
    expect(clippedOnMobile).toBe(true);

    const badge = cards.nth(0).locator('._dependent-badge');
    await expect(badge).toHaveCSS('background-color', 'rgb(237, 233, 255)');
    await expect(badge).toHaveCSS('color', 'rgb(115, 103, 240)');
  });

  test('o card do plano usa a logo no lugar do wi-fi e a descrição maior', async ({ page }) => {
    await openFamiliarPlan(page);
    const planCard = page.locator('._assinaturas-card').first();
    const logo = planCard.locator('img');
    await expect(logo).toHaveAttribute('src', /produto-familiar\.png$/);
    await expect.poll(() => logo.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    await expect(planCard.getByText('MarshallsMed Familiar')).toHaveCSS('font-weight', '700');
    await expect(planCard.getByText('Consultas Ilimitadas + [Plantão 24h] + até 3 Dependentes')).toHaveCSS('font-size', '16px');
    await expect(planCard.getByText('R$ 89,90/mês')).toHaveCSS('color', 'rgb(115, 103, 240)');
  });
});

// PDF 26/11, page 20: fields have the same height on desktop and mobile.
const FIELD_HEIGHT = 42;

test.describe('campos com a mesma altura no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('endereço e senha têm 42px, como no desktop', async ({ page }) => {
    await page.goto('/meus-dados');
    await esperarCarregamento(page);
    const addressHeight = await page.locator('input[placeholder="00000-000"]').evaluate(element => element.getBoundingClientRect().height);
    expect(addressHeight).toBe(FIELD_HEIGHT);

    await page.goto('/mudar-senha');
    await esperarCarregamento(page);
    const passwordHeight = await page.locator('#current-password').evaluate(element => element.getBoundingClientRect().height);
    expect(passwordHeight).toBe(FIELD_HEIGHT);
  });
});

test.describe('Mudar senha e Canais de contato', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('os campos de senha acompanham a altura do endereço e os botões têm 34px', async ({ page }) => {
    await page.goto('/meus-dados');
    await esperarCarregamento(page);
    const addressHeight = await page.locator('input[placeholder="00000-000"]').evaluate(element => element.getBoundingClientRect().height);

    await page.goto('/mudar-senha');
    await esperarCarregamento(page);
    const passwordField = page.locator('#current-password');
    const passwordStyle = await passwordField.evaluate(element => {
      const wrapper = element.parentElement;
      return {
        height: element.getBoundingClientRect().height,
        radius: getComputedStyle(wrapper).borderRadius,
      };
    });
    expect(passwordStyle.height).toBe(addressHeight);
    expect(passwordStyle.height).toBe(FIELD_HEIGHT);
    expect(passwordStyle.radius).toBe('11px');
    await expect(page.getByRole('button', { name: 'Alterar senha' })).toHaveCSS('height', '34px');

    await page.goto('/canais-de-contato');
    await esperarCarregamento(page);
    await expect(page.getByRole('link', { name: 'Falar no WhatsApp' })).toHaveCSS('height', '34px');
    await expect(page.getByRole('link', { name: 'Enviar e-mail' })).toHaveCSS('height', '34px');
  });
});
