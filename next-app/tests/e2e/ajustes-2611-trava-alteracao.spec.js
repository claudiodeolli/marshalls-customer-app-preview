// PDF 26/11, p.7: a consulta (por encaminhamento ou avulsa) só aceita uma
// alteração. Depois de um cancelamento, tentar cancelar ou reagendar de novo a
// mesma consulta abre "Entre em contato com o suporte".
const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const MEDICO = 'Renata Alves';

async function clicarNoCard(page, rotulo) {
  await page.locator(`.card:has-text('${MEDICO}') button:text-is('${rotulo}') >> visible=true`).first().click();
}

async function cancelarUmaVez(page) {
  await page.goto('/agendamentos');
  await esperarCarregamento(page);
  await clicarNoCard(page, 'Cancelar');
  await page.getByRole('button', { name: 'Cancelar consulta' }).click();
  // O mock recria a consulta ao recarregar, com o mesmo encaminhamento.
  await page.reload();
  await esperarCarregamento(page);
}

test('depois de um cancelamento, cancelar de novo pede contato com o suporte', async ({ page }) => {
  await cancelarUmaVez(page);
  await clicarNoCard(page, 'Cancelar');

  const modal = page.getByTestId('suporte-alteracao');
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('Esta consulta já teve uma alteração anterior.');
  await expect(modal).toContainText('Para solicitar o cancelamento desta consulta');
});

test('depois de um cancelamento, reagendar pede contato com o suporte', async ({ page }) => {
  await cancelarUmaVez(page);
  await clicarNoCard(page, 'Reagendar');

  const modal = page.getByTestId('suporte-alteracao');
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('Para solicitar um novo reagendamento desta consulta');
});

test('sem alteração anterior, cancelar abre a modal normal', async ({ page }) => {
  await page.goto('/agendamentos');
  await esperarCarregamento(page);
  await clicarNoCard(page, 'Cancelar');

  await expect(page.getByTestId('suporte-alteracao')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancelar consulta' })).toBeVisible();
});
