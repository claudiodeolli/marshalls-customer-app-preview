// Chamada de 21/12/2026 — ícone de Suporte (P-261221-02) e tamanho dos ícones
// de Meu Clube e Canais de contato no menu lateral (P-261221-03).
const { test, expect } = require('@playwright/test');

const HASTE_DO_MICROFONE = 'M21 16v2a4 4 0 0 1-4 4h-5';
const TELAS = { celular: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };

function medirIcone(link) {
  return link.locator('svg').evaluate(svg => {
    const caixa = svg.getBoundingClientRect();
    const partes = [...svg.children].map(parte => parte.getBoundingClientRect());
    const escala = caixa.width / svg.viewBox.baseVal.width;
    return {
      caixa: caixa.width,
      largura: Math.max(...partes.map(p => p.right)) - Math.min(...partes.map(p => p.left)),
      altura: Math.max(...partes.map(p => p.bottom)) - Math.min(...partes.map(p => p.top)),
      traco: parseFloat(getComputedStyle(svg).strokeWidth) * escala,
      cor: getComputedStyle(svg).color,
    };
  });
}

for (const [nome, viewport] of Object.entries(TELAS)) {
  test(`no ${nome} Meu Clube e Canais de contato têm o porte dos outros ícones do menu`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/plantao');
    const item = titulo => page.locator('.main-menu li a', { hasText: titulo });
    await expect(item('Meu Clube')).toBeAttached({ timeout: 20000 });

    const clube = await medirIcone(item('Meu Clube'));
    const contato = await medirIcone(item('Canais de contato'));
    const vizinho = await medirIcone(item('Enviar arquivos'));

    expect(vizinho.caixa, 'guarda: o ícone vizinho foi medido').toBeCloseTo(20, 0);
    for (const icone of [clube, contato]) {
      expect(icone.caixa, 'a caixa não muda').toBeCloseTo(vizinho.caixa, 1);
      expect(Math.abs(icone.largura - vizinho.largura), 'largura do desenho').toBeLessThanOrEqual(1);
      expect(Math.abs(icone.altura - vizinho.altura), 'altura do desenho').toBeLessThanOrEqual(1);
      expect(icone.traco, 'mesma espessura de linha').toBeCloseTo(vizinho.traco, 1);
      expect(icone.cor, 'mesma cor').toBe(vizinho.cor);
    }
  });
}

test('Suporte usa o headset com microfone na barra, no menu e no caminho da página', async ({ page }) => {
  await page.setViewportSize(TELAS.celular);
  await page.goto('/canais-de-contato');
  await expect(page.locator('._mob-nav')).toBeVisible({ timeout: 20000 });

  const haste = `path[d="${HASTE_DO_MICROFONE}"]`;
  await expect(page.locator(`._mob-nav__item[href="/canais-de-contato"] ${haste}`)).toHaveCount(1);
  await expect(page.locator('.main-menu li a', { hasText: 'Canais de contato' }).locator(haste)).toHaveCount(1);
  await expect(page.locator(`.breadcrumb svg ${haste}`)).toHaveCount(1);
});
