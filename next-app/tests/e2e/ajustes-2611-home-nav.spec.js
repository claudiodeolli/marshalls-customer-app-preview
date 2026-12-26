// Ajustes de 26/11/2026 — tela de Início e barra inferior do celular.
//
// O PDF do cliente mostra dois estados da Home (Sem dados / Com dados), a
// barra com cinco itens e o Início elevado no centro, e pede que o presente e
// o headset tenham o mesmo tamanho e a mesma espessura dos outros ícones.
//
// As asserções medem caixas, cores e atributos — não só texto. A geometria da
// barra é o que mais se perde numa refatoração futura: um item a mais, um
// ícone com viewBox diferente ou a barra voltando a encostar nas bordas
// passariam despercebidos num teste que só procurasse os rótulos.
const { test, expect } = require('@playwright/test');

// Sem a fonte do app os textos têm outra largura, e durante a animação de
// entrada a tela ainda está em escala menor: as duas coisas mudam as medidas.
async function esperarMedidasFinais(page) {
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const fonteCarregada = document.fonts.check('500 11px Montserrat');
        const entrando = document
          .getAnimations()
          .some((a) => a.playState !== 'finished' && Number.isFinite(a.effect.getComputedTiming().endTime));
        return fonteCarregada && !entrando;
      }),
    )
    .toBe(true);
}

async function abrirHome(page, { vazio = false } = {}) {
  if (vazio) {
    await page.addInitScript(() => {
      localStorage.setItem('MOCK_HOME_DATA', JSON.stringify({
        appointments: [],
        referrals: [],
        history: [],
      }));
    });
  }
  await page.goto('/');
  await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });
  await expect(page.getByRole('heading', { name: /^Olá, / })).toBeVisible({ timeout: 20000 });
  await esperarMedidasFinais(page);
}

function medirBarra(page) {
  return page.evaluate(() => {
    const nav = document.querySelector('._mob-nav');
    const superficie = document.querySelector('._mob-nav__surface-fill');
    if (!nav) return null;
    const n = nav.getBoundingClientRect();
    const badgeElement = document.querySelector('._mob-nav__inicio');
    const badge = badgeElement.getBoundingClientRect();
    const lift = getComputedStyle(document.querySelector('._mob-nav__surface'), '::after');
    const itens = [...nav.querySelectorAll('._mob-nav__item')].map(item => {
      const svg = item.querySelector('svg');
      const caixaSvg = svg.getBoundingClientRect();
      const estiloSvg = getComputedStyle(svg);
      const caixaItem = item.getBoundingClientRect();
      return {
        rotulo: item.textContent.trim(),
        href: item.getAttribute('href'),
        esquerda: Number(caixaItem.left.toFixed(2)),
        largura: Number(caixaItem.width.toFixed(2)),
        icone: { largura: caixaSvg.width, altura: caixaSvg.height },
        traco: estiloSvg.strokeWidth,
        preenchimento: estiloSvg.fill,
        cor: getComputedStyle(item).color,
        fonte: getComputedStyle(item).fontSize,
      };
    });

    return {
      visivel: getComputedStyle(nav).display !== 'none',
      caixa: {
        topo: Number(n.top.toFixed(2)),
        base: Number(n.bottom.toFixed(2)),
        esquerda: Number(n.left.toFixed(2)),
        direita: Number(n.right.toFixed(2)),
        altura: Number(n.height.toFixed(2)),
      },
      faixaDaBarra: Number((window.innerHeight - n.top).toFixed(2)),
      cantos: [
        'borderTopLeftRadius', 'borderTopRightRadius',
        'borderBottomRightRadius', 'borderBottomLeftRadius',
      ].map(lado => parseFloat(getComputedStyle(superficie)[lado])),
      raio: parseFloat(getComputedStyle(superficie).borderTopLeftRadius),
      raioVerticalDoCantoEsquerdo: parseFloat(getComputedStyle(superficie).borderTopLeftRadius.split(' ')[1]),
      encaixeDoInicio: getComputedStyle(superficie).maskImage,
      sombraDaBarra: getComputedStyle(document.querySelector('._mob-nav__surface')).filter,
      espacosDosRotulos: (() => {
        const textos = {};
        nav.querySelectorAll('._mob-nav__item:not(._mob-nav__item--central) ._mob-nav__item__label').forEach(rotulo => {
          const faixa = document.createRange();
          faixa.selectNodeContents(rotulo);
          textos[rotulo.textContent.trim()] = faixa.getBoundingClientRect();
        });
        const molduraDoInicio = nav.querySelector('._mob-nav__item--central').getBoundingClientRect();
        return {
          plantaoAteClube: textos['Clube'].left - textos['Plantão'].right,
          clubeAteInicio: molduraDoInicio.left - textos['Clube'].right,
          inicioAteSuporte: textos['Suporte'].left - molduraDoInicio.right,
          suporteAtePerfil: textos['Perfil'].left - textos['Suporte'].right,
          bordaAtePlantao: textos['Plantão'].left,
          perfilAteBorda: window.innerWidth - textos['Perfil'].right,
        };
      })(),
      espacosDosIcones: (() => {
        const icones = [...nav.querySelectorAll('._mob-nav__item svg')].map(svg => svg.getBoundingClientRect());
        return icones.slice(1).map((icone, indice) => icone.left - icones[indice].right);
      })(),
      desvioDoIcone: Object.fromEntries([...nav.querySelectorAll('._mob-nav__item')].map(item => {
        const faixa = document.createRange();
        faixa.selectNodeContents(item.querySelector('._mob-nav__item__label'));
        const texto = faixa.getBoundingClientRect();
        const icone = item.querySelector('svg').getBoundingClientRect();
        return [item.textContent.trim(), icone.left + icone.width / 2 - (texto.left + texto.width / 2)];
      })),
      cantoQueSobe: {
        largura: parseFloat(lift.width),
        altura: parseFloat(lift.height),
        topo: parseFloat(lift.top),
        direita: parseFloat(lift.right),
        fundo: lift.backgroundImage,
      },
      itens,
      inicio: {
        topo: Number(badge.top.toFixed(2)),
        base: Number(badge.bottom.toFixed(2)),
        centroX: Number((badge.left + badge.width / 2).toFixed(2)),
        largura: Number(badge.width.toFixed(2)),
        altura: Number(badge.height.toFixed(2)),
        moldura: {
          formato: getComputedStyle(badgeElement, '::before').maskImage,
          recuoDoFundo: getComputedStyle(badgeElement, '::after').top,
          sombra: getComputedStyle(badgeElement, '::before').boxShadow,
        },
        casa: badgeElement.querySelector('svg').getBoundingClientRect().bottom,
        rotuloDoInicio: badgeElement.querySelector('._mob-nav__item__label').getBoundingClientRect().top,
      },
      janela: { largura: window.innerWidth, altura: window.innerHeight },
      rolagemHorizontal: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
}

function separarEspacos({ bordaAtePlantao, plantaoAteClube, clubeAteInicio, inicioAteSuporte, suporteAtePerfil, perfilAteBorda }) {
  return {
    pontas: [bordaAtePlantao, perfilAteBorda],
    entreItens: [plantaoAteClube, clubeAteInicio, inicioAteSuporte, suporteAtePerfil],
  };
}

function medirMargensDoQuadroBranco(page) {
  return page.locator('._plantao-page .card').evaluate(quadro => {
    const { left, right } = quadro.getBoundingClientRect();
    return [left, window.innerWidth - right];
  });
}

const diferenca = espacos => Math.max(...espacos) - Math.min(...espacos);

test.describe('barra inferior de cinco itens', () => {
  test('em 390px a barra tem os cinco itens, encosta nas bordas e reparte os espaços por igual', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirHome(page);

    const m = await medirBarra(page);
    expect(m, 'a barra inferior precisa existir no celular').not.toBeNull();

    // Guarda: sem barra visível as medidas abaixo não valeriam.
    expect(m.visivel, 'a barra precisa estar visível').toBe(true);
    expect(m.caixa.altura).toBeGreaterThan(60);

    expect(m.itens.map(i => i.rotulo)).toEqual([
      'Plantão', 'Clube', 'Início', 'Suporte', 'Perfil',
    ]);

    // O desenho encosta a barra nas bordas laterais e no rodapé, sobre a
    // faixa colorida de 5px: só o canto superior esquerdo arredonda.
    expect(m.caixa.esquerda, 'a barra encosta na borda esquerda').toBeCloseTo(0, 0);
    expect(m.janela.largura - m.caixa.direita, 'a barra encosta na borda direita').toBeCloseTo(0, 0);
    expect(m.janela.altura - m.caixa.base, 'a barra para na faixa colorida do rodapé').toBeCloseTo(5, 0);
    expect(m.caixa.altura, 'altura da barra').toBeCloseTo(73.5, 0);
    expect(m.cantos[0], 'canto superior esquerdo arredonda para baixo').toBeCloseTo(34, 0);
    expect(m.raioVerticalDoCantoEsquerdo, 'a curva do canto esquerdo é mais larga que alta').toBeCloseTo(24, 0);
    expect(m.cantos[1], 'canto superior direito sobe').toBe(0);
    expect(m.cantos[2], 'canto inferior direito é reto').toBe(0);
    expect(m.cantos[3], 'canto inferior esquerdo é reto').toBe(0);
    expect(m.cantoQueSobe.largura, 'largura do canto que sobe').toBeCloseTo(32, 0);
    expect(m.cantoQueSobe.altura, 'altura do canto que sobe').toBeCloseTo(32, 0);
    expect(m.cantoQueSobe.topo, 'o canto sobe acima da linha da barra').toBeCloseTo(-31, 0);
    expect(m.cantoQueSobe.direita, 'o canto encosta na ponta direita').toBeCloseTo(0, 0);
    expect(m.cantoQueSobe.fundo, 'o canto é uma curva com a mesma bordinha da barra').toContain('radial-gradient');
    expect(m.rolagemHorizontal, 'a barra não cria rolagem lateral').toBeLessThanOrEqual(0);

    // A faixa coberta continua sendo 78,5px (73,5 + 5): é o número que as
    // issues #54/#55 usam para decidir se a tela rola. Mudar a barra para
    // 64px, por exemplo, devolveria 6,5px de conteúdo à tela e alteraria
    // aquele comportamento aprovado.
    expect(m.faixaDaBarra, 'faixa coberta pela barra').toBeCloseTo(78.5, 0);

    // Todos os ícones são desenhados no mesmo tamanho...
    for (const item of m.itens) {
      expect(item.icone.largura, `ícone de ${item.rotulo}`).toBeCloseTo(24, 0);
      expect(item.icone.altura, `ícone de ${item.rotulo}`).toBeCloseTo(24, 0);
      expect(item.fonte, `fonte de ${item.rotulo}`).toBe('12px');
    }

    // ... todos traçados; pedido de 15/12: Suporte e Perfil engrossam para a
    // mesma espessura visual da cruz do Plantão e do presente do Clube.
    const espessuras = { Clube: '2px', Início: '2px', Suporte: '2.3px', Perfil: '2.3px' };
    for (const item of m.itens.filter(i => i.rotulo in espessuras)) {
      expect(item.traco, `espessura do ícone de ${item.rotulo}`).toBe(espessuras[item.rotulo]);
      expect(item.preenchimento, `o ícone de ${item.rotulo} é traçado`).toBe('none');
    }

    // P-261221-01: as pontas dos textos ficam na margem do quadro branco.
    const { pontas } = separarEspacos(m.espacosDosRotulos);
    expect(pontas[0], 'em 390px o Plantão começa a 27,3px da borda').toBeCloseTo(27.3, 0);
    expect(pontas[1], 'em 390px o Perfil termina a 27,3px da borda').toBeCloseTo(27.3, 0);

    // P-261223-09: cada ícone centralizado com o seu texto, menos o do Plantão.
    for (const rotulo of ['Clube', 'Início', 'Suporte', 'Perfil']) {
      expect(Math.abs(m.desvioDoIcone[rotulo]), `ícone de ${rotulo} no centro do texto`).toBeLessThanOrEqual(0.6);
    }
    expect(m.desvioDoIcone['Plantão'], 'a cruz do Plantão fica como estava').toBeCloseTo(-3.7, 0);

    // Call de 17/12: a barra não tem borda, só a sombra enviada (as três
    // camadas do box-shadow, viradas para cima).
    const sombras = m.sombraDaBarra.match(/drop-shadow\(/g) ?? [];
    expect(sombras, 'três camadas de sombra').toHaveLength(3);
    expect(m.sombraDaBarra, 'sem a linha da borda').not.toContain('rgba(30, 44, 80');

    // Pedido de 15/12: a barra tem uma curva no centro onde o Início encaixa.
    expect(m.encaixeDoInicio, 'recorte central da barra para o Início').toContain('svg');

    // Início elevado: a moldura é um losango arredondado sobreposto à linha
    // reta da barra, no meio exato da tela (P-261223-04).
    const inicio = m.itens.find(i => i.rotulo === 'Início');
    expect(inicio.href).toBe('/home');
    expect(m.inicio.topo, 'o Início sobe acima da barra').toBeLessThan(m.caixa.topo - 10);
    expect(m.inicio.base, 'e continua sobreposto à barra').toBeGreaterThan(m.caixa.topo + 10);
    // Call de 16/12: a palavra "Início" entra na barra e a casinha fica para
    // fora, acima da linha reta.
    expect(m.inicio.casa, 'a casinha fica acima da linha da barra').toBeLessThanOrEqual(m.caixa.topo);
    expect(m.inicio.rotuloDoInicio, 'a palavra Início fica dentro da barra').toBeGreaterThanOrEqual(m.caixa.topo);
    expect(Math.abs(m.inicio.centroX - m.janela.largura / 2), 'Início no meio da tela').toBeLessThanOrEqual(0.2);
    // A moldura visível ocupa 82/90 da caixa.
    expect((m.inicio.largura * 82) / 90, 'P-261223-06: a moldura do Início mede 72px').toBeCloseTo(72, 0);
    // Call de 16/12: menos bicudo e mais "gordinho", como o botão do exemplo —
    // o losango tem lados levemente curvos, desenhado por uma máscara SVG.
    expect(m.inicio.moldura.formato, 'o losango gordinho é desenhado em SVG').toContain('svg');
    expect(m.inicio.moldura.recuoDoFundo, 'pedido de 10/12: o losango tem a borda fina do exemplo').toBe('1px');
    expect(m.inicio.moldura.sombra, 'pedido de 10/12: sem sombra embaixo do Início').toBe('none');
  });

  for (const largura of [320, 360, 412, 430, 768]) {
    test(`em ${largura}px os ícones têm espaços iguais e o Início fica no meio`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 844 });
      await abrirHome(page);

      const m = await medirBarra(page);
      const { entreItens } = separarEspacos(m.espacosDosRotulos);
      expect(Math.min(...entreItens), 'nada encosta nem sobrepõe').toBeGreaterThan(0);

      // P-261223-07 e 09: três espaços idênticos; o do Perfil é 3,7px maior.
      const [plantaoAteClube, clubeAteInicio, inicioAteSuporte, suporteAtePerfil] = m.espacosDosIcones;
      expect(plantaoAteClube, 'guarda: os ícones estão separados').toBeGreaterThan(20);
      expect(diferenca([plantaoAteClube, clubeAteInicio, inicioAteSuporte]), 'três espaços idênticos').toBeLessThanOrEqual(0.5);
      expect(suporteAtePerfil - inicioAteSuporte, 'o do Perfil é 3,7px maior').toBeCloseTo(3.7, 0);

      expect(Math.abs(m.inicio.centroX - largura / 2), 'Início no meio da tela').toBeLessThanOrEqual(0.2);
    });
  }

  for (const largura of [360, 384, 390, 430, 575, 576, 767, 768, 1199]) {
    test(`em ${largura}px o Plantão e o Perfil ficam nas bordas do quadro branco`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 844 });
      await page.goto('/plantao');
      await expect(page.locator('._mob-nav')).toBeVisible({ timeout: 20000 });
      await expect(page.locator('._plantao-page .card')).toBeVisible();

      // O quadro entra com animação; só a posição final vale.
      await page.locator('._plantao-page').evaluate(tela => Promise.all(
        document.getAnimations()
          .filter(animacao => animacao.effect.target?.contains(tela) && Number.isFinite(animacao.effect.getComputedTiming().endTime))
          .map(animacao => animacao.finished)));

      const { pontas } = separarEspacos((await medirBarra(page)).espacosDosRotulos);
      const margens = await medirMargensDoQuadroBranco(page);
      expect(margens[0], 'guarda: o quadro não encosta na borda').toBeGreaterThan(20);
      expect(Math.abs(pontas[0] - margens[0]), 'Plantão na borda esquerda do quadro').toBeLessThanOrEqual(0.5);
      expect(Math.abs(pontas[1] - margens[1]), 'Perfil na borda direita do quadro').toBeLessThanOrEqual(0.5);
    });
  }

  test('no Plantão o quadro branco fica centralizado entre a saudação e o Início', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/plantao');
    await expect(page.locator('._mob-nav')).toBeVisible({ timeout: 20000 });

    const medir = () => page.evaluate(() => {
      const quadro = document.querySelector('._plantao-page .card').getBoundingClientRect();
      const saudacao = document.querySelector('._plantao-page > h4').getBoundingClientRect();
      const inicio = document.querySelector('._mob-nav__inicio').getBoundingClientRect();
      const filhos = document.querySelector('._plantao-page .card').children;
      const topoDoConteudo = filhos[0].getBoundingClientRect().top;
      const baseDoConteudo = filhos[filhos.length - 1].getBoundingClientRect().bottom;
      return {
        baseDoQuadro: quadro.bottom,
        folgaDaSaudacao: quadro.top - saudacao.bottom,
        // A moldura visível do Início começa 4/90 da caixa abaixo do topo dela.
        pontaDoInicio: inicio.top + (inicio.height * 4) / 90,
        folgaDeCima: topoDoConteudo - quadro.top,
        folgaDeBaixo: quadro.bottom - baseDoConteudo,
      };
    });

    // Call de 17/12: o quadro fica um pouco menor em cima e embaixo e
    // centralizado, com 32px até a saudação e 32px até o Início.
    await expect
      .poll(async () => {
        const atual = await medir();
        return Math.round(atual.pontaDoInicio - atual.baseDoQuadro);
      }, { timeout: 10000 })
      .toBe(32);
    const medidas = await medir();
    expect(medidas.pontaDoInicio - medidas.baseDoQuadro, 'folga entre o quadro e o Início').toBeCloseTo(32, 0);
    expect(medidas.folgaDaSaudacao, 'folga entre a saudação e o quadro').toBeCloseTo(32, 0);
    expect(medidas.folgaDeCima, 'conteúdo centralizado no quadro').toBeCloseTo(medidas.folgaDeBaixo, 0);
  });

  test('os cinco itens levam às telas certas e o Início abre a Home', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/plantao');
    await expect(page.locator('._mob-nav')).toBeVisible({ timeout: 20000 });

    const hrefs = await page.locator('._mob-nav__item').evaluateAll(itens => itens.map(i => i.getAttribute('href')));
    expect(hrefs).toEqual([
      '/plantao', '/meu-clube', '/home', '/canais-de-contato', '/meus-dados?source=mobile-nav',
    ]);

    // No Plantão o item ativo é azul e os demais, inclusive o Início, mantêm o
    // cinza #9aa0b4 que a barra já tinha (pedido de 10/12: não mudar a cor).
    const cores = await page.locator('._mob-nav__item').evaluateAll(itens =>
      itens.map(item => getComputedStyle(item).color));
    expect(cores).toEqual([
      'rgb(0, 82, 255)', 'rgb(154, 160, 180)', 'rgb(154, 160, 180)', 'rgb(154, 160, 180)', 'rgb(154, 160, 180)',
    ]);

    const inicioSemSelecao = await page.locator('._mob-nav__inicio').evaluate(el => ({
      icone: getComputedStyle(el).color,
      fundo: getComputedStyle(el, '::after').backgroundColor,
    }));
    expect(inicioSemSelecao.icone, 'sem seleção a casa fica no cinza dos outros itens').toBe('rgb(154, 160, 180)');
    expect(inicioSemSelecao.fundo, 'sem seleção o losango tem fundo claro').toBe('rgb(238, 240, 247)');

    await page.getByRole('link', { name: 'Início', exact: true }).click();
    await expect(page).toHaveURL(/\/home$/, { timeout: 15000 });

    // Pedido de 15/12: selecionado, o Início fica todo azul com a casa branca.
    await expect.poll(() => page.locator('._mob-nav__inicio').evaluate(el => ({
      icone: getComputedStyle(el).color,
      fundo: getComputedStyle(el, '::after').backgroundColor,
    }))).toEqual({ icone: 'rgb(255, 255, 255)', fundo: 'rgb(0, 82, 255)' });
  });

  test('no celular a Home usa o cabeçalho e a curva das outras telas e o menu abre pelo cabeçalho', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirHome(page);

    // Pedido de 10/12: a Home mantém a curva do topo e o conteúdo dentro da
    // área clara, igual às outras telas, então a navbar do tema volta a
    // aparecer e o cabeçalho próprio da Home (menu + avatar) sai.
    await expect(page.locator('.header-navbar')).toBeVisible();
    await expect(page.locator('._home-hero__topo')).toBeHidden();
    const topo = await page.evaluate(() => ({
      curva: getComputedStyle(document.querySelector('.app-content'), '::before').content,
      cabecalhoDoConteudo: getComputedStyle(document.querySelector('.content-header')).display,
      saudacao: document.querySelector('._home-ola').getBoundingClientRect().top,
    }));
    expect(topo.curva, 'a Home tem a curva do topo').not.toBe('none');
    expect(topo.saudacao, 'a saudação começa abaixo da curva').toBeGreaterThan(102);
    expect(topo.cabecalhoDoConteudo, 'sem título/breadcrumb acima da Home').toBe('none');

    // Guarda: o menu lateral precisa começar fora da tela; senão o clique
    // abaixo não provaria nada. Ele é montado um instante depois da página,
    // então a espera é medida, não presumida.
    await expect.poll(async () => {
      const caixa = await page.locator('.main-menu').boundingBox();
      return Math.round(caixa.x);
    }, { timeout: 5000 }).toBeLessThan(0);

    await page.locator('.header-navbar .menu-toggle').click();
    await expect(page.locator('body')).toHaveClass(/menu-open/, { timeout: 5000 });

    // O menu entra com transição; medir no mesmo quadro ainda daria -300.
    await expect.poll(async () => {
      const caixa = await page.locator('.main-menu').boundingBox();
      return Math.round(caixa.x);
    }, { timeout: 5000 }).toBe(0);
    await expect(page.locator('.sidenav-overlay')).toHaveClass(/show/);

    const depois = await page.locator('.main-menu').boundingBox();
    expect(depois.width).toBeGreaterThan(200);
  });

  test('em 768px a Home continua full-bleed e com a barra encostada nas bordas', async ({ page }) => {
    // A faixa 576–1199 herda 28px laterais do tema; a Home precisa zerar
    // isso também, senão o gradiente fica recuado e a barra não.
    await page.setViewportSize({ width: 768, height: 1024 });
    await abrirHome(page);

    const m = await medirBarra(page);
    expect(m.visivel).toBe(true);
    expect(m.caixa.esquerda).toBeCloseTo(0, 0);

    // Espera a animação de entrada assentar: escalada, a caixa fica alguns
    // pixels para dentro e a medida acusaria um recuo que não existe.
    await expect.poll(async () => {
      const caixa = await page.locator('._home-hero').boundingBox();
      return caixa ? Math.round(caixa.x) : null;
    }, { timeout: 5000 }).toBe(0);

    const heroFinal = await page.locator('._home-hero').boundingBox();
    expect(heroFinal.x, 'o gradiente encosta na borda esquerda').toBeCloseTo(0, 0);
    expect(heroFinal.width).toBeCloseTo(768, 0);
    await expect(page.locator('.header-navbar')).toBeHidden();
  });

  test('em 1440px a barra inferior não aparece e o menu lateral continua o mesmo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/home');
    await expect(page.getByRole('heading', { name: /^Olá, / })).toBeVisible({ timeout: 20000 });

    const m = await medirBarra(page);
    expect(m.visivel, 'no desktop a barra não é exibida').toBe(false);

    // O pedido não toca no desktop: navbar e menu lateral continuam lá, com
    // a largura de sempre (260px).
    await expect(page.locator('.header-navbar')).toBeVisible();
    const menu = await page.locator('.main-menu').boundingBox();
    expect(menu.x).toBeCloseTo(0, 0);
    expect(menu.width).toBeCloseTo(260, 0);
  });
});

test.describe('porta de entrada', () => {
  test('abrir / no celular leva para a Home', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });
  });

  test('abrir / no desktop continua levando para o Plantão', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page).toHaveURL(/\/plantao$/, { timeout: 20000 });
    await expect(page.locator('._mob-nav')).toBeHidden();
  });

  test('a virada da porta de entrada é 1200px, como o resto do app', async ({ page }) => {
    // 1199 ainda é celular; 1200 já é desktop. Sem medir os dois lados, um
    // breakpoint trocado em page.js passaria despercebido.
    await page.setViewportSize({ width: 1199, height: 900 });
    await page.goto('/');
    await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });

    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto('/');
    await expect(page).toHaveURL(/\/plantao$/, { timeout: 20000 });
  });

  test('o login leva o celular para a Home e o desktop para o Plantão', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');
    await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');
    await expect(page).toHaveURL(/\/plantao$/, { timeout: 20000 });
  });

  test('a rota de tema leva o celular para a Home', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/1');
    await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });
  });
});

test.describe('Home com dados', () => {
  test('mostra a próxima consulta, o encaminhamento com Agendar, no máximo 2 documentos e os 4 acessos', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirHome(page);

    await expect(page.getByText('Sua próxima consulta')).toBeVisible();
    await expect(page.getByText('Encaminhamentos pendentes')).toBeVisible();

    // Consulta: a mais próxima entre as futuras é a de 5 minutos do mock
    // (Ortopedia, Marina Costa). Assertar o nome, e não só "existe uma", é o
    // que prova que a tela escolheu a próxima e não qualquer agendada.
    await expect(page.locator('._home-especialidade')).toHaveText('Ortopedia');
    await expect(page.locator('._home-profissional')).toHaveText('Dr(a). Marina Costa');
    await expect(page.locator('._home-quando')).toContainText('•');
    await expect(page.locator('._home-badge')).toHaveText(/Agendada/);
    await expect(page.getByRole('link', { name: /Ver agendamento/ })).toHaveAttribute('href', '/agendamentos');

    // Encaminhamento pendente: o botão Agendar leva ao calendário daquele
    // encaminhamento, como o botão da tela de Encaminhamentos.
    const agendar = page.getByRole('link', { name: 'Agendar', exact: true });
    await expect(agendar).toBeVisible();
    await expect(agendar).toHaveAttribute('href', /^\/schedule\/calendar\?referral=/);

    // Documentos: os dois mais recentes do histórico, na ordem, e não mais
    // que dois mesmo com seis disponíveis no registro.
    const documentos = page.locator('._home-doc');
    await expect(documentos).toHaveCount(2);
    await expect(documentos.nth(0).locator('._home-doc__nome')).toHaveText('Atestado médico');
    await expect(documentos.nth(1).locator('._home-doc__nome')).toHaveText('Receita médica');
    for (let i = 0; i < 2; i++) {
      await expect(documentos.nth(i)).toHaveAttribute('href', /.+/);
      await expect(documentos.nth(i).locator('._home-doc__origem')).toHaveText('Consulta • 15 jul.');
    }

    // Acessos rápidos: os quatro do desenho, com os destinos certos.
    const acessos = page.locator('._home-acesso');
    await expect(acessos).toHaveCount(4);
    const destinos = await acessos.evaluateAll(links => links.map(l => l.getAttribute('href')));
    expect(destinos).toEqual(['/historico', '/meus-arquivos', '/minha-conta', '/mudar-senha']);

    // O cabeçalho traz o nome e o ID, e o Copiar copia o ID.
    await expect(page.getByRole('heading', { name: /^Olá, João!$/ })).toBeVisible();
    await expect(page.locator('._home-id')).toContainText('00000');
  });

  test('o botão Copiar copia o ID e dá retorno visual', async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await abrirHome(page);

    const copiar = page.getByRole('button', { name: /Copiar/ });
    await expect(copiar).toHaveText(/Copiar/);
    await copiar.click();

    await expect(page.getByRole('button', { name: /Copiado!/ })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('00000');
  });

  test('sem permissão de cópia não aparece "Copiado!"', async ({ page }) => {
    // Simula o navegador que nega o clipboard e cujo execCommand também
    // falha: o aviso só pode aparecer quando a cópia aconteceu de fato.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('sem permissão')) },
      });
      document.execCommand = () => false;
    });
    await abrirHome(page);

    await page.getByRole('button', { name: /Copiar/ }).click();
    await page.waitForTimeout(300);

    await expect(page.getByRole('button', { name: /Copiar/ })).toBeVisible();
    await expect(page.getByText('Copiado!')).toHaveCount(0);
  });

  test('sair da Home devolve a navbar e o cabeçalho do tema', async ({ page }) => {
    // Guarda contra a regra `:has` continuar valendo na tela seguinte por
    // causa do clone de transição da AppLayout.
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirHome(page);

    await page.locator('a._home-acesso', { hasText: 'Mudar minha senha' }).click();
    await expect(page).toHaveURL(/\/mudar-senha$/, { timeout: 15000 });

    const depois = await page.evaluate(() => ({
      navbar: getComputedStyle(document.querySelector('.header-navbar')).display,
      cabecalho: getComputedStyle(document.querySelector('.content-header')).display,
      homeNaTela: document.querySelectorAll('._home-page').length,
    }));
    expect(depois.navbar, 'a navbar volta na tela seguinte').toBe('flex');
    expect(depois.cabecalho, 'o título/breadcrumb volta').toBe('flex');
    // O clone da transição ainda carrega a Home por ~360ms; a espera é pelo
    // fim dele, e não uma presunção.
    await expect.poll(() => page.evaluate(() =>
      document.querySelectorAll('._home-page').length,
    ), { timeout: 3000 }).toBe(0);

    // O padding do .app-content volta de 0 a ~97px com transição; a conta é
    // feita depois que ela assenta, senão mede o meio do caminho.
    await expect.poll(async () => page.evaluate(() =>
      parseFloat(getComputedStyle(document.querySelector('.app-content')).paddingTop),
    ), { timeout: 5000 }).toBeGreaterThan(50);
  });
});

test.describe('Home com dados em outro fuso', () => {
  // Kiritimati (UTC+14) é o oposto de São Paulo (UTC-3). Com a comparação
  // feita em hora de parede local, a consulta de 5 minutos seria lida como
  // já passada e a Home mostraria a de 23 horas em vez dela.
  test.use({ timezoneId: 'Pacific/Kiritimati' });

  test('a próxima consulta não depende do fuso do navegador', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirHome(page);

    await expect(page.locator('._home-especialidade')).toHaveText('Ortopedia');
    await expect(page.locator('._home-profissional')).toHaveText('Dr(a). Marina Costa');
  });
});

test.describe('Home sem dados', () => {
  test('mostra os blocos reservados, esconde Documentos Recentes e mantém os 4 acessos', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirHome(page, { vazio: true });

    // Blocos reservados do desenho, apontando para as telas de origem.
    // O menu lateral tem links com os mesmos nomes; a busca fica na Home.
    const agendamentos = page.locator('._home-page a._home-reservado').filter({ hasText: 'Agendamentos' });
    const encaminhamentos = page.locator('._home-page a._home-reservado').filter({ hasText: 'Encaminhamentos' });
    await expect(agendamentos).toBeVisible();
    await expect(encaminhamentos).toBeVisible();
    await expect(agendamentos).toHaveAttribute('href', '/agendamentos');
    await expect(encaminhamentos).toHaveAttribute('href', '/encaminhamentos');

    // A seção de documentos não existe — nem o título, nem as linhas.
    await expect(page.getByText('Documentos recentes')).toHaveCount(0);
    await expect(page.locator('._home-doc')).toHaveCount(0);

    // E os quatro acessos continuam lá.
    await expect(page.locator('._home-acesso')).toHaveCount(4);

    // Guarda: o estado vazio não pode ser o mesmo da tela com dados por acaso.
    await expect(page.locator('._home-especialidade')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Agendar', exact: true })).toHaveCount(0);

    // Tela curta não ganha rolagem vazia: o conteúdo termina acima da barra e
    // não sobra faixa de página para rolar.
    const sobra = await page.evaluate(() =>
      document.documentElement.scrollHeight - window.innerHeight);
    expect(sobra, 'sem dados a tela é estática').toBeLessThanOrEqual(0);
  });
});
