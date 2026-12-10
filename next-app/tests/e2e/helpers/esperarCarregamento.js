const { expect } = require('@playwright/test');

/**
 * O skeleton de primeira carga do mock fica 600ms na tela. Esperar ele sair
 * antes de ler o conteúdo evita medir o esqueleto como se fosse o card real.
 */
async function esperarCarregamento(page) {
  const skeleton = page.getByTestId('page-skeleton').first();
  await skeleton.waitFor({ state: 'attached', timeout: 5000 }).catch(error => {
    if (error.name !== 'TimeoutError') throw error;
  });
  await expect(skeleton).toHaveCount(0, { timeout: 20000 });
}

module.exports = { esperarCarregamento };
