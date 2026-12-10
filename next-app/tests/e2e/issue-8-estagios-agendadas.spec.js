// Cobre a issue #8: https://github.com/claudiodeolli/marshalls-customer-app-preview/issues/8
// "na tela de Agendamentos, no filtro de agendadas, mostra primeiro todas as
// possibilidades por Encaminhamento até o dia e horário da consulta e depois
// mostra todas as possibilidades também por Avulsa."
const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const ENCAMINHAMENTO = 'Encaminhamento';
const AVULSA = 'Consulta avulsa';

/** Lê os cards agendados como estágio + origem + estado do Reagendar. */
async function lerEstagios(page) {
  return page.locator('.card').evaluateAll(cards => cards.map(card => {
    const texto = card.innerText;
    if (!/Consulta agendada/.test(texto)) return null;
    return {
      origem: /Origem:\s*Encaminhamento/.test(texto) ? 'Encaminhamento' : 'Consulta avulsa',
      // Depois da #12 os dois blocos dizem a frase inteira ('Sua consulta é
      // amanhã!'), então o marcador de 'amanhã' vem em minúscula.
      contador: (texto.match(/(\d+ dias|amanhã|\d+ h|\d+ min)/) || [])[0] ?? '?',
      temReagendar: /Reagendar/.test(texto),
      liberado: /Você já pode entrar!/.test(texto),
    };
  }).filter(Boolean));
}

test.beforeEach(async ({ page }) => {
  await page.goto('/agendamentos');
  await esperarCarregamento(page);
  await expect(page.locator('.card').first()).toBeVisible();
});

test('S1–S8 — cada origem traz a série completa de oito estágios', async ({ page }) => {
  const cards = await lerEstagios(page);

  for (const origem of [ENCAMINHAMENTO, AVULSA]) {
    const serie = cards.filter(c => c.origem === origem);
    expect(serie.length, `estágios de ${origem}`).toBe(8);
  }
});

test('S9 — toda a série de Encaminhamento vem antes da de Avulsa', async ({ page }) => {
  const origens = (await lerEstagios(page)).map(c => c.origem);
  const ultimoEncaminhamento = origens.lastIndexOf(ENCAMINHAMENTO);
  const primeiraAvulsa = origens.indexOf(AVULSA);

  expect(ultimoEncaminhamento).toBeLessThan(primeiraAvulsa);
});

test('S10 — dentro de cada série, do prazo mais distante ao mais próximo', async ({ page }) => {
  const cards = await lerEstagios(page);
  // Peso decrescente: dias > amanhã > horas > minutos.
  const peso = ({ contador }) => {
    if (/dias/.test(contador)) return 4000 + parseInt(contador, 10);
    if (/amanhã/.test(contador)) return 3000;
    if (/ h$/.test(contador)) return 2000 + parseInt(contador, 10);
    return 1000 + parseInt(contador, 10);
  };

  for (const origem of [ENCAMINHAMENTO, AVULSA]) {
    const pesos = cards.filter(c => c.origem === origem).map(peso);
    const ordenado = [...pesos].sort((a, b) => b - a);
    expect(pesos, `ordem de ${origem}`).toEqual(ordenado);
  }
});

test('S2/S3 — os dois cards de 2 dias diferem só pelo botão Reagendar', async ({ page }) => {
  const cards = await lerEstagios(page);

  for (const origem of [ENCAMINHAMENTO, AVULSA]) {
    const doisDias = cards.filter(c => c.origem === origem && c.contador === '2 dias');
    expect(doisDias.length, `cards de "2 dias" em ${origem}`).toBe(2);

    // O de 48h ainda oferece reagendar; o de 47:59 já não.
    expect(doisDias.map(c => c.temReagendar), `Reagendar em ${origem}`).toEqual([true, false]);
  }
});

test('S4/S5/S6 — os estágios de amanhã, horas e minutos aparecem sem Reagendar', async ({ page }) => {
  const cards = await lerEstagios(page);

  for (const origem of [ENCAMINHAMENTO, AVULSA]) {
    const serie = cards.filter(c => c.origem === origem);

    const amanha = serie.find(c => /amanhã/.test(c.contador));
    expect(amanha, `estágio "amanhã" em ${origem}`).toBeTruthy();
    expect(amanha.temReagendar).toBe(false);

    const horas = serie.find(c => / h$/.test(c.contador));
    expect(horas, `estágio de horas em ${origem}`).toBeTruthy();
    expect(horas.temReagendar).toBe(false);

    const minutos = serie.filter(c => / min$/.test(c.contador));
    expect(minutos.length, `estágios de minutos em ${origem}`).toBe(3);
    expect(minutos.every(c => !c.temReagendar)).toBe(true);
  }
});

test('S7 — os dois últimos estágios de cada série estão liberados para entrar', async ({ page }) => {
  const cards = await lerEstagios(page);

  for (const origem of [ENCAMINHAMENTO, AVULSA]) {
    const serie = cards.filter(c => c.origem === origem);
    const liberados = serie.slice(-2);
    expect(liberados.every(c => c.liberado), `últimos estágios de ${origem}`).toBe(true);
    expect(serie.slice(0, -2).some(c => c.liberado)).toBe(false);
  }
});

test('Cada estágio traz o ícone que lhe corresponde', async ({ page }) => {
  // O mapeamento é o mesmo desde o PDF — calendário enquanto conta dias,
  // relógio de 23h para baixo. O que mudou na #11 foi o veículo: os ícones
  // deixaram de ser caracteres unicode e viraram assets locais do Fluent
  // Emoji 3D, para não mudarem de desenho conforme o sistema.
  const icones = await page.locator('.card').evaluateAll(cards => cards.map(card => {
    const texto = card.innerText;
    if (!/Consulta agendada/.test(texto)) return null;
    // Só o ícone da contagem: o card ganhou a bandeira do fuso na #34.
    const img = [...card.querySelectorAll('[data-testid="countdown"] img')]
      .find(i => i.getClientRects().length > 0);
    return { emDias: /\d+ dias|amanhã/.test(texto), src: img?.getAttribute('src') };
  }).filter(Boolean));

  expect(icones.length).toBeGreaterThan(0);
  for (const { emDias, src } of icones) {
    expect(src, emDias ? 'contagem em dias' : 'contagem em horas/minutos')
      .toBe(emDias ? '/icons/fluent-emoji/calendar_3d.png' : '/icons/fluent-emoji/three_oclock_3d.png');
  }
});

test('O aviso de liberação vem acompanhado do círculo verde', async ({ page }) => {
  const indicador = page.getByTestId('ready-to-enter').first();
  await expect(indicador).toContainText('Você já pode entrar!');
  await expect(indicador.locator('img[src*="green_circle"]')).toBeVisible();
});

test('S7 — no estágio liberado o contador segue marcando os minutos', async ({ page }) => {
  // O PDF mostra "Sua consulta começa em 15 minutos" com o aviso verde ao
  // lado; antes o contador repetia "Você já pode entrar".
  const cards = await lerEstagios(page);
  const liberado = cards.find(c => c.liberado);

  expect(liberado.contador).toMatch(/\d+ min/);
});
