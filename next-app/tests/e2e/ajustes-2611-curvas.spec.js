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
          esquerda: cantoDireito.left,
          raio: cantoDireito.borderBottomRightRadius,
          altura: cantoDireito.height,
          borda: cantoDireito.borderBottomWidth,
          corDaBorda: cantoDireito.borderBottomColor,
          recorte: cantoDireito.clipPath,
          fundo: cantoDireito.backgroundColor,
        },
        cantoDaNavbar: getComputedStyle(document.querySelector('.header-navbar')).borderBottomRightRadius,
        alturaDaNavbar: document.querySelector('.header-navbar').getBoundingClientRect().height,
        corDaBordaDaCurva: topo.borderTopColor,
        sombraDoMenuFechado: getComputedStyle(document.querySelector('.main-menu')).boxShadow,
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
    // Call de 17/12: sem borda dupla nos cantos, e a própria navbar arredonda
    // o canto, sem remendo pintado por cima. WhatsApp de 21/12
    // (P-261221-W01): a linha reta e a curva da direita são uma peça só, que
    // termina nos mesmos 70px em que começa a borda da curva esquerda.
    expect(parseFloat(curvas.cantoDireito.posicao), 'a peça começa acima da linha').toBeCloseTo(27, 0);
    expect(parseFloat(curvas.cantoDireito.direita), 'o canto direito encosta na borda').toBe(0);
    expect(parseFloat(curvas.cantoDireito.esquerda), 'a peça segue por toda a parte reta').toBeCloseTo(40, 0);
    expect(parseFloat(curvas.cantoDireito.altura), 'a borda de baixo fica em 70px').toBeCloseTo(43, 0);
    expect(curvas.cantoDireito.raio, 'a curva tem o mesmo tamanho de antes').toBe('20px 22px');
    expect(curvas.cantoDireito.borda, 'o canto tem a mesma bordinha de 1px da linha reta').toBe('1px');
    expect(curvas.cantoDireito.recorte, 'só a metade de baixo aparece').toContain('inset(50%');
    expect(curvas.cantoDireito.fundo, 'o canto não pinta remendo sobre o conteúdo').toBe('rgba(0, 0, 0, 0)');
    // Relato de 17/12 à noite: os cantos de cima ainda pareciam mais fortes.
    // A navbar tem altura fixa e a mesma curva da elipse, para as duas curvas
    // coincidirem; a linha é de uma cor sólida só, igual em toda a borda; e o
    // menu lateral fechado não joga sombra no canto esquerdo.
    expect(curvas.cantoDaNavbar, 'a navbar arredonda o canto igual à linha').toBe('20px 22px');
    expect(curvas.alturaDaNavbar, 'a navbar termina onde termina a linha').toBe(71);
    expect(curvas.cantoDireito.corDaBorda, 'a linha do canto tem a mesma cor da linha reta').toBe(curvas.corDaBordaDaCurva);
    expect(curvas.corDaBordaDaCurva, 'a linha é de cor sólida, sem transparência').toBe('rgb(218, 223, 230)');
    expect(curvas.sombraDoMenuFechado, 'o menu fechado não sombreia o canto esquerdo').toBe('none');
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
