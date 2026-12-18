const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

for (const [viewportName, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  test.describe(viewportName, () => {
    test.use({ viewport });

    test('Enviar arquivos usa bullets com espaçamento e calendário arredondado', async ({ page }) => {
      await page.goto('/meus-arquivos');
      await esperarCarregamento(page);

      const notice = page.locator('._arquivos-security-notice');
      await expect(notice).toBeVisible();
      await expect(notice.getByText('Seus arquivos são protegidos por criptografia.')).toBeVisible();

      const items = notice.locator('._arquivos-security-notice-list li');
      await expect(items).toHaveCount(2);
      await expect(items.nth(0)).toContainText('Somente você e os médicos autorizados poderão acessá-los.');
      await expect(items.nth(1)).toContainText('removidos automaticamente após 40 dias');

      const spacing = await notice.evaluate(element => {
        const title = element.querySelector('._arquivos-security-notice-title');
        const firstItem = element.querySelector('._arquivos-security-notice-list li');
        return firstItem.getBoundingClientRect().top - title.getBoundingClientRect().bottom;
      });
      expect(spacing).toBeGreaterThan(6);

      const listStyle = await items.nth(0).evaluate(element => getComputedStyle(element).listStyleType);
      expect(listStyle).toContain('disc');

      const trigger = page.getByTestId('month-picker-trigger');
      if (await trigger.count() === 0) {
        await page.locator('._filter-card-header').click();
      }
      // P-261218-C03: the phone opens the device's own month picker.
      if (viewportName === 'mobile') {
        await expect(page.getByLabel('Data de envio', { exact: true })).toHaveAttribute('type', 'month');
        await expect(page.getByLabel('Data de envio', { exact: true })).toBeVisible();
        await expect(trigger).toBeHidden();
        return;
      }

      await expect(trigger).toBeVisible();
      await trigger.click();

      const popup = page.getByTestId('month-picker-popup');
      await expect(popup).toBeVisible();
      const geometry = await popup.evaluate(element => {
        const popupRect = element.getBoundingClientRect();
        const triggerRect = document.querySelector('[data-testid="month-picker-trigger"]').getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          top: popupRect.top,
          triggerBottom: triggerRect.bottom,
          radius: style.borderRadius,
        };
      });
      expect(geometry.top).toBeGreaterThanOrEqual(geometry.triggerBottom);
      expect(geometry.radius).toBe('12px');
    });

    test('Encerrar conta exige o consentimento e mantém o botão vermelho', async ({ page }) => {
      await page.goto('/encerrar-conta');
      await esperarCarregamento(page);

      const consent = page.getByTestId('encerrar-consent-checkbox');
      await expect(consent).toBeVisible();
      await expect(consent).not.toBeChecked();
      await expect(page.locator('._encerrar-consent')).toContainText(
        'Confirmo que compreendo as consequências do encerramento da minha conta e da solicitação de exclusão dos meus dados pessoais.'
      );

      const closeButton = page.getByRole('button', { name: /Encerrar Conta/ });
      await expect(closeButton).toBeDisabled();

      await page.getByPlaceholder('Digite sua senha atual').fill('senha-atual');
      await page.getByPlaceholder('encerrar').fill('encerrar');
      await expect(closeButton).toBeDisabled();

      await consent.check();
      await expect(closeButton).toBeEnabled();
      await expect(closeButton).toHaveCSS('background-color', 'rgb(234, 84, 85)');

      const widths = await page.evaluate(() => {
        const fields = document.querySelector('._encerrar-fields');
        const pageContent = fields.parentElement;
        return {
          fields: fields.getBoundingClientRect().width,
          container: pageContent.getBoundingClientRect().width,
        };
      });

      if (viewportName === 'desktop') {
        expect(widths.fields / widths.container).toBeLessThan(0.5);
      } else {
        expect(widths.fields / widths.container).toBeGreaterThan(0.9);
      }
    });
  });
}
