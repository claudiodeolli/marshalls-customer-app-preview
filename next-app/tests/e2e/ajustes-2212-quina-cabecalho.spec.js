// WhatsApp de 21/12/2026 (P-261221-W01): a linha do cabeçalho é uma só, da
// parte reta até a curva da direita, sem degrau e sem fio branco embaixo.
//
// O defeito só existe quando 1px não vale um número inteiro de pontos na tela.
// A emulação de deviceScaleFactor não arredonda as bordas como um celular, por
// isso o navegador é aberto já na densidade do aparelho.
const { test, expect, chromium } = require('@playwright/test');
const { openStableScreen } = require('./helpers/trava');

const COR_DA_LINHA = [218, 223, 230];
const COR_DO_FUNDO = [240, 244, 248];
// A curva suaviza a cor no primeiro ponto; o fundo e o branco ficam a mais de 17.
const TOLERANCIA_DE_COR = 8;
const INICIO_DA_RETA = 45;
const RAIO_DO_CANTO = 20;
// Anula as opções padrão do projeto, que não valem com a janela real.
const SEM_EMULACAO = { viewport: null, deviceScaleFactor: undefined, isMobile: undefined };
const TELAS = [
  { largura: 360, densidade: 2 },
  { largura: 412, densidade: 2.625 },
  { largura: 393, densidade: 2.75 },
  { largura: 384, densidade: 2.8125 },
  { largura: 390, densidade: 3 },
  { largura: 360, densidade: 4 },
];

async function lerColunasDaLinha(page) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });

  return page.evaluate(async ({ png, inicio, raio, corDaLinha, tolerancia }) => {
    const imagem = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const tela = new OffscreenCanvas(imagem.width, imagem.height);
    const contexto = tela.getContext('2d');
    contexto.drawImage(imagem, 0, 0);

    const densidade = window.devicePixelRatio;
    const topo = Math.round(66 * densidade);
    const altura = Math.round(10 * densidade);
    const fim = Math.round((window.innerWidth - raio) * densidade);
    const colunas = [];
    for (let x = Math.round(inicio * densidade); x <= fim; x += 1) {
      const { data: pontos } = contexto.getImageData(x, topo, 1, altura);
      const cores = Array.from({ length: altura }, (_, y) => [...pontos.slice(y * 4, y * 4 + 3)]);
      const pertenceALinha = cores.map(cor => cor.every((canal, i) => Math.abs(canal - corDaLinha[i]) <= tolerancia));
      const primeira = pertenceALinha.indexOf(true);
      const ultima = pertenceALinha.lastIndexOf(true);
      colunas.push({ primeira, espessura: ultima - primeira + 1, corAbaixo: cores[ultima + 1] });
    }
    return { densidade, colunas };
  }, { png: data, inicio: INICIO_DA_RETA, raio: RAIO_DO_CANTO, corDaLinha: COR_DA_LINHA, tolerancia: TOLERANCIA_DE_COR });
}

for (const { largura, densidade } of TELAS) {
  test(`em ${largura}px a ${densidade}x a linha do cabeçalho segue sem degrau até a curva`, async ({ baseURL }) => {
    const browser = await chromium.launch({
      args: [`--force-device-scale-factor=${densidade}`, `--window-size=${largura},800`, '--hide-scrollbars'],
    });

    try {
      const page = await (await browser.newContext({ ...SEM_EMULACAO, baseURL })).newPage();
      await openStableScreen(page, '/plantao');

      const linha = await lerColunasDaLinha(page);

      expect(linha.densidade, 'guarda: o navegador está na densidade do aparelho').toBeCloseTo(densidade, 3);
      expect(linha.colunas.length, 'guarda: a linha inteira foi lida').toBeGreaterThan((largura - 80) * densidade);
      expect(linha.colunas[0].primeira, 'guarda: a linha foi encontrada').toBeGreaterThan(0);
      expect(new Set(linha.colunas.map(coluna => coluna.primeira)).size, 'a linha fica na mesma altura do começo ao fim').toBe(1);
      expect([...new Set(linha.colunas.map(coluna => coluna.espessura))], 'a linha tem uma espessura só').toEqual([Math.floor(densidade)]);
      const colunasComFio = linha.colunas.filter(({ corAbaixo }) =>
        corAbaixo.some((canal, i) => Math.abs(canal - COR_DO_FUNDO[i]) > TOLERANCIA_DE_COR));
      expect(colunasComFio, 'sem fio branco embaixo da linha').toEqual([]);
    } finally {
      await browser.close();
    }
  });
}
