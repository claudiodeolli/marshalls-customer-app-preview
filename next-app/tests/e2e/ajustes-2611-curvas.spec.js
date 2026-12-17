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
          direita: topo.right,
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
          borda: cantoDireito.borderTopWidth,
          recorte: cantoDireito.clipPath,
          fundo: cantoDireito.backgroundColor,
        },
        cantoDaNavbar: getComputedStyle(document.querySelector('.header-navbar')).borderBottomRightRadius,
        faixaDaNavbar: getComputedStyle(document.querySelector('.app-content .header-navbar-shadow')).display,
        fundoDaCurva: topo.backgroundColor,
        posicaoDaCurva: topo.position,
        bordaDaCurva: topo.borderTopWidth,
        sombraDaNavbar: getComputedStyle(document.querySelector('.header-navbar')).boxShadow,
      };
    });

    expect(parseFloat(curvas.topo.posicao), 'a curva começa na base da navbar').toBeCloseTo(70, 0);
    expect(parseFloat(curvas.topo.altura), 'a curva cobre só o próprio arco, sem tapar o título').toBeCloseTo(32, 0);
    expect(curvas.posicaoDaCurva, 'a curva fica parada ao rolar (pedido de 11/12)').toBe('fixed');
    expect(curvas.bordaDaCurva, 'a curva tem a bordinha fina do exemplo').toBe('1px');
    // Call de 16/12: a bordinha segue também pela parte reta, até o canto
    // que sobe à direita.
    expect(parseFloat(curvas.topo.direita), 'a borda vai até o canto da direita').toBeCloseTo(20, 0);
    expect(curvas.topo.raioEsquerdo, 'o canto esquerdo avança mais que desce, como no print').toBe('40px 32px');
    expect(curvas.topo.raioDireito, 'o canto direito não é arredondado para baixo').toBe('0px');
    expect(curvas.topo.recorte, 'a sombra abaixo da curva fica recortada').toContain('inset(');
    expect(curvas.topo.sombra, 'a sombra acompanha a curva').not.toBe('none');
    // Pedido de 15/12: ao rolar, o corte do conteúdo é a própria curva do
    // cabeçalho, sem faixa reta embaixo dela.
    expect(curvas.faixaDaNavbar, 'sem faixa reta cortando o conteúdo abaixo da curva').toBe('none');
    expect(curvas.fundoDaCurva, 'o miolo da curva é vazado e o conteúdo some na linha curva').toBe('rgba(0, 0, 0, 0)');
    expect(curvas.sombraDaNavbar, 'a sombra da navbar não pode escurecer a curva').toBe('none');
    // Call de 17/12: sem borda dupla nos cantos. O canto direito é um quarto
    // de elipse com borda de 1px, que encosta na linha reta sem sobrepor, e
    // a própria navbar arredonda o canto, sem remendo pintado por cima.
    expect(parseFloat(curvas.cantoDireito.posicao), 'a elipse do canto começa acima da linha').toBeCloseTo(27, 0);
    expect(parseFloat(curvas.cantoDireito.direita), 'o canto direito encosta na borda').toBe(0);
    expect(parseFloat(curvas.cantoDireito.largura), 'largura da elipse do canto').toBeCloseTo(40, 0);
    expect(parseFloat(curvas.cantoDireito.altura), 'altura da elipse do canto').toBeCloseTo(44, 0);
    expect(curvas.cantoDireito.borda, 'o canto tem a mesma bordinha de 1px da linha reta').toBe('1px');
    expect(curvas.cantoDireito.recorte, 'só o quarto de baixo à direita aparece').toContain('inset(50%');
    expect(curvas.cantoDireito.fundo, 'o canto não pinta remendo sobre o conteúdo').toBe('rgba(0, 0, 0, 0)');
    expect(curvas.cantoDaNavbar, 'a navbar arredonda o próprio canto').toBe('20px 21.4px');
  });
}

test('a Home usa a mesma curva do conteúdo das outras telas', async ({ page }) => {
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

  expect(curvas.topo, 'pedido de 10/12: a Home mantém a curva do topo').not.toBe('none');
  expect(curvas.cantoDireito, 'pedido de 10/12: a Home mantém o canto do conteúdo').not.toBe('none');
});
