const { test, expect } = require('@playwright/test');

const rotasComCurva = [
  ['/plantao', 'Plantão'],
  ['/encaminhamentos', 'Encaminhamentos'],
];

for (const [rota, nomeDaTela] of rotasComCurva) {
  test(`no mobile a tela de ${nomeDaTela} arredonda o topo do conteúdo`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(rota);
    await expect(page.locator('._mob-nav')).toBeVisible({ timeout: 20000 });

    const curvas = await page.evaluate(() => {
      const app = document.querySelector('.app-content');
      const topo = getComputedStyle(app, '::before');
      const cantoDireito = getComputedStyle(app, '::after');
      return {
        topo: {
          posicao: topo.top,
          altura: topo.height,
          raioEsquerdo: topo.borderTopLeftRadius,
          raioDireito: topo.borderTopRightRadius,
          recorte: topo.clipPath,
          sombra: topo.boxShadow,
        },
        cantoDireito: {
          posicao: cantoDireito.top,
          direita: cantoDireito.right,
          largura: cantoDireito.width,
          altura: cantoDireito.height,
          recorte: cantoDireito.clipPath,
        },
        faixaDaNavbar: (() => {
          const faixa = document.querySelector('.app-content .header-navbar-shadow');
          return faixa === null ? 'none' : getComputedStyle(faixa).display;
        })(),
        sombraDaNavbar: getComputedStyle(document.querySelector('.header-navbar')).boxShadow,
      };
    });

    expect(parseFloat(curvas.topo.posicao), 'a curva começa na base da navbar').toBeCloseTo(70, 0);
    expect(parseFloat(curvas.topo.altura), 'altura da curva até o conteúdo').toBeCloseTo(48, 0);
    expect(curvas.topo.raioEsquerdo, 'o canto esquerdo avança mais que desce, como no print').toBe('40px 32px');
    expect(curvas.topo.raioDireito, 'o canto direito não é arredondado para baixo').toBe('0px');
    expect(curvas.topo.recorte, 'a sombra abaixo da curva fica recortada').toContain('inset(');
    expect(curvas.topo.sombra, 'a sombra acompanha a curva').not.toBe('none');
    expect(curvas.faixaDaNavbar, 'a faixa fixa da navbar não pode achatar a curva').toBe('none');
    expect(curvas.sombraDaNavbar, 'a sombra da navbar não pode escurecer a curva').toBe('none');
    expect(parseFloat(curvas.cantoDireito.posicao), 'o canto direito começa acima da linha').toBeCloseTo(48, 0);
    expect(parseFloat(curvas.cantoDireito.direita), 'o canto direito encosta na borda').toBe(0);
    expect(parseFloat(curvas.cantoDireito.largura), 'largura do canto que sobe').toBeCloseTo(20, 0);
    expect(parseFloat(curvas.cantoDireito.altura), 'altura do canto que sobe').toBeCloseTo(23, 0);
    expect(curvas.cantoDireito.recorte, 'o canto direito é recortado por uma curva').toContain('path(');
  });
}

test('a Home mantém o cabeçalho próprio, sem a curva do conteúdo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/home');
  await expect(page.locator('._home-page')).toBeVisible({ timeout: 20000 });

  const curvas = await page.evaluate(() => {
    const app = document.querySelector('.app-content');
    return {
      topo: getComputedStyle(app, '::before').content,
      cantoDireito: getComputedStyle(app, '::after').content,
    };
  });

  expect(curvas.topo, 'a Home tem cabeçalho próprio e não usa a curva do conteúdo').toBe('none');
  expect(curvas.cantoDireito, 'a Home tem cabeçalho próprio e não usa o canto do conteúdo').toBe('none');
});
