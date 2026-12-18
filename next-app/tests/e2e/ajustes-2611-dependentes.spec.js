const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

async function openDependentForm(page) {
  await page.goto('/minha-conta');
  await esperarCarregamento(page);
  await page.getByRole('button', { name: 'Gerenciar Assinatura' }).click();
  await page.getByRole('button', { name: 'Alterar Plano' }).click();
  await page.getByRole('button', { name: 'Confirmar alteração' }).click();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByText('Plano de assinatura: Familiar')).toBeVisible();
  await page.getByRole('button', { name: '+ Adicionar dependente' }).click();
  await expect(page.getByTestId('dependent-form')).toBeVisible();
}

for (const [viewportName, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  test.describe(viewportName, () => {
    test.use({ viewport });

    // P-261126-22 asks for the fields at the width of "Meus dados", which has
    // two columns on desktop and one on the phone (P-261218-C06).
    test('os campos têm a mesma largura dos campos de Meus dados', async ({ page }) => {
      const readNameFieldWidth = async () =>
        (await page.getByPlaceholder('Nome completo', { exact: true }).boundingBox()).width;

      await page.goto('/meus-dados');
      await esperarCarregamento(page);
      const referenceWidth = await readNameFieldWidth();
      await openDependentForm(page);

      const purpleBorderWidth = 4;
      expect(Math.abs((await readNameFieldWidth()) - referenceWidth)).toBeLessThanOrEqual(purpleBorderWidth);
    });

    test('o formulário de dependentes usa o bloco roxo contínuo, aviso com bullets e 8 parentescos', async ({ page }) => {
      await openDependentForm(page);

      const form = page.getByTestId('dependent-form');
      // The purple dashed block is the card itself: no white container around it.
      const containerStyle = await form.evaluate(element => {
        const card = element.closest('.card');
        const style = getComputedStyle(card);
        return { borderStyle: style.borderTopStyle, borderColor: style.borderTopColor, background: style.backgroundColor };
      });
      expect(containerStyle.borderStyle).toBe('dashed');
      expect(containerStyle.borderColor).toBe('rgb(115, 103, 240)');
      expect(containerStyle.background).toBe('rgb(249, 248, 255)');
      const innerBorder = await form.evaluate(element => getComputedStyle(element).borderTopStyle);
      expect(innerBorder).toBe('none');

      const warning = page.getByTestId('dependent-warning');
      await expect(warning).toBeVisible();
      await expect(warning.getByText('Após a confirmação do cadastro, o dependente não poderá ser alterado.')).toBeVisible();
      await expect(warning.getByText('Para realizar alterações, entre em contato com o suporte.')).toBeVisible();
      await expect(warning.locator('li')).toHaveCount(2);
      await expect(warning.locator('img')).toHaveAttribute('src', /warning_3d\.png$/);

      const warningIconWidth = await warning.locator('img').evaluate(image => image.getBoundingClientRect().width);
      expect(warningIconWidth).toBe(viewportName === 'mobile' ? 24 : 18);

      const titles = form.locator('._dependent-form-title');
      await expect(titles).toHaveCount(2);
      for (let index = 0; index < 2; index += 1) {
        const titleStyle = await titles.nth(index).evaluate(element => {
          const style = getComputedStyle(element);
          return { fontSize: style.fontSize, fontWeight: style.fontWeight };
        });
        expect(titleStyle).toEqual({ fontSize: '14px', fontWeight: '600' });
      }

      const actions = form.locator('._dependent-action');
      await expect(actions).toHaveCount(2);
      const actionStyles = await actions.evaluateAll(buttons => buttons.map(button => {
        const style = getComputedStyle(button);
        return { height: style.height, fontSize: style.fontSize };
      }));
      expect(actionStyles).toEqual([
        { height: '34px', fontSize: '15.5px' },
        { height: '34px', fontSize: '15.5px' },
      ]);

      await page.getByTestId('parentesco-trigger').click();
      await expect(page.getByTestId('parentesco-menu')).toBeVisible();
      await expect(page.getByTestId('parentesco-option')).toHaveCount(8);
      const menuRadius = await page.getByTestId('parentesco-menu').evaluate(element => getComputedStyle(element).borderRadius);
      expect(menuRadius).toBe('12px');
      await page.getByTestId('parentesco-option').filter({ hasText: 'Avô' }).click();
      await expect(page.getByTestId('parentesco-trigger')).toContainText('Avô');
    });
  });
}

test.describe('validações', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('mês, ano, CPF, CEP e obrigatórios mostram os textos e o campo vermelho', async ({ page }) => {
    await openDependentForm(page);
    const form = page.getByTestId('dependent-form');

    await form.getByRole('button', { name: 'Confirmar dependente' }).click();
    await expect(page.getByTestId('dependent-required-alert')).toHaveText('Preencha os campos obrigatórios para continuar.');
    await expect(form.locator('input[placeholder="Nome completo"]')).toHaveClass(/is-invalid/);
    await expect.poll(() => form.locator('input[placeholder="Nome completo"]').evaluate(element => getComputedStyle(element).borderColor))
      .toBe('rgb(234, 84, 85)');

    const dateInput = form.getByPlaceholder('DD/MM/AAAA');
    await dateInput.fill('01/13/2000');
    await expect(form.getByText('Verifique o mês.')).toBeVisible();
    await expect(dateInput).toHaveClass(/is-invalid/);

    await dateInput.fill('01/01/2099');
    await dateInput.blur();
    await expect(form.getByText('Verifique o ano.')).toBeVisible();

    const cpfInput = form.getByPlaceholder('000.000.000-00');
    await cpfInput.fill('111.111.111-11');
    await cpfInput.blur();
    await expect(form.getByText('CPF inválido! Verifique e tente novamente.')).toBeVisible();

    const cepInput = form.locator('input[placeholder="00000-000"]');
    await cepInput.fill('123');
    await cepInput.blur();
    await expect(form.getByText('CEP não encontrado! Verifique e tente novamente.')).toBeVisible();
    await expect(cepInput).toHaveClass(/is-invalid/);
  });
});

test.describe('Meus dados', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('campos obrigatórios e CEP mostram o aviso e o campo vermelho', async ({ page }) => {
    await page.goto('/meus-dados');
    await esperarCarregamento(page);

    await page.getByRole('button', { name: 'Atualizar Informações' }).click();
    await expect(page.getByTestId('profile-required-alert')).toHaveText('Preencha os campos obrigatórios para continuar.');
    await expect(page.getByPlaceholder('seu@email.com')).toHaveClass(/is-invalid/);

    const cepInput = page.locator('input[placeholder="00000-000"]');
    await cepInput.fill('00000-000');
    await expect(page.getByText('CEP não encontrado! Verifique e tente novamente.')).toBeVisible({ timeout: 10000 });
    await expect(cepInput).toHaveClass(/is-invalid/);
  });
});

test.describe('sugestões de e-mail', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('a fonte das sugestões é igual à do campo de e-mail', async ({ page }) => {
    await openDependentForm(page);
    const emailInput = page.getByPlaceholder('email@exemplo.com');
    await emailInput.fill('maria@');

    await expect(page.getByText('@gmail.com').first()).toBeVisible();

    const fonts = await page.evaluate(() => {
      const input = document.querySelector('input[placeholder="email@exemplo.com"]');
      const option = [...document.querySelectorAll('div')].find(element =>
        element.textContent.includes('@gmail.com') && element.style.padding
      );
      return {
        input: getComputedStyle(input).fontSize,
        suggestion: getComputedStyle(option).fontSize,
      };
    });
    expect(fonts.suggestion).toBe(fonts.input);
  });
});
