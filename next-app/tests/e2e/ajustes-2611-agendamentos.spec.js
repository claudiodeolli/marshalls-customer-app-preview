const { test, expect } = require('@playwright/test');
const { esperarCarregamento } = require('./helpers/esperarCarregamento');

const REFERRAL_WITHIN_WINDOW_TEXT =
  'Ao cancelar esta consulta com mais de 48 horas de antecedência, você poderá escolher depois uma nova data e horário para essa especialidade, sem perder o encaminhamento.';

const REFERRAL_OUTSIDE_WINDOW_TEXTS = [
  'Esta consulta está a menos de 48 horas do horário agendado. Conforme informado antes do agendamento, se optar pelo cancelamento agora, o encaminhamento utilizado será encerrado e não poderá ser reutilizado.',
  'Para agendar novamente com essa especialidade, será necessário passar pelo Plantão 24h e obter um novo encaminhamento, caso ainda haja indicação médica.',
];

const AVULSA_WITHIN_WINDOW_TEXT =
  'Ao cancelar esta consulta com mais de 48 horas de antecedência, você poderá escolher depois uma nova data e horário para essa especialidade, sem custo adicional.';

const AVULSA_OUTSIDE_WINDOW_TEXTS = [
  'Esta consulta está a menos de 48 horas do horário agendado. Conforme informado antes da compra, se optar pelo cancelamento agora, a consulta será considerada utilizada e o valor pago não será reembolsado.',
  'Para agendar novamente com essa especialidade, será necessário adquirir uma nova consulta.',
];

const RESCHEDULE_NEW_PARAGRAPH =
  'Ao continuar, você poderá escolher uma nova data e horário para esta consulta.';

const SUPPORT_TITLE = 'Entre em contato com o suporte';

const SUPPORT_PREVIOUS_CHANGE = 'Esta consulta já teve uma alteração anterior.';
const SUPPORT_RESCHEDULE_REQUEST =
  'Para solicitar um novo reagendamento desta consulta, entre em contato com nosso suporte.';
const SUPPORT_CANCEL_REQUEST =
  'Para solicitar o cancelamento desta consulta, entre em contato com nosso suporte.';
const SUPPORT_ANALYSIS =
  'Nossa equipe analisará sua solicitação e orientará você sobre as opções disponíveis.';

const RESCHEDULED_UUID = 'apt-reagendado-suporte';

const limparTexto = texto => texto.replace(/\s+/g, ' ').trim();

async function abrirAgendamentos(page) {
  await page.goto('/agendamentos');
  await esperarCarregamento(page);
  await expect(page.locator('[data-testid="countdown"] >> visible=true').first())
    .toBeVisible({ timeout: 20000 });
}

async function abrirModalDeCancelamento(page, medico) {
  await page.locator(`.card:has-text('${medico}') button:text-is('Cancelar') >> visible=true`).first().click();
  const modal = page.locator('.card', { has: page.getByRole('button', { name: 'Cancelar consulta' }) }).last();
  await expect(modal).toBeVisible();
  await modal.evaluate(element => Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished)));
  return modal;
}

async function abrirModalDeReagendamento(page, medico) {
  await page.locator(`.card:has-text('${medico}') button:text-is('Reagendar') >> visible=true`).first().click();
  const modal = page.getByTestId('reagendar-confirmacao');
  await expect(modal).toBeVisible();
  await modal.evaluate(element => Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished)));
  return modal;
}

function textosDosAvisos(modal) {
  return modal.locator('p')
    .filter({ hasNotText: 'Deseja continuar com o cancelamento?' })
    .filter({ hasNotText: 'Você está prestes a cancelar' })
    .allInnerTexts();
}

async function semearConsultaReagendada(page) {
  await page.evaluate(uuid => {
    localStorage.setItem('MOCK_REAGENDAMENTOS', JSON.stringify([{
      uuidOriginal: 'apt-referral-12dias',
      novoAgendamento: {
        uuid,
        status: 'SCHEDULED',
        professional: { name: 'Renata Alves', specialties: [{ name: 'Ortopedia' }] },
        specialty: { name: 'Ortopedia' },
        detail: { date: '01/12/2026', from: '10:00', demoMinutes: 17280 },
        beneficiaryMedicalReferral: { uuid: 'ref-003', createdAt: '20/05/2026' },
        cancel: true,
      },
    }]));
  }, RESCHEDULED_UUID);
  await page.reload();
  await esperarCarregamento(page);
  await expect(page.locator('[data-testid="countdown"] >> visible=true').first())
    .toBeVisible({ timeout: 20000 });
}

for (const [nomeDoViewport, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  test.describe(nomeDoViewport, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await abrirAgendamentos(page);
    });

    test('o bloco de fuso usa texto de 12,5px centralizado com a bolinha desgrudada', async ({ page }) => {
      const campo = page.locator('._agend-tz-field >> visible=true').first();
      const rotulo = campo.locator('._agend-tz-label');
      const texto = rotulo.locator('small');
      const bolinha = rotulo.locator('._agend-tz-help');
      const seletor = campo.getByTestId('timezone-select');

      await expect(texto).toHaveCSS('font-size', '12.5px');
      await expect(rotulo).toHaveCSS('justify-content', 'center');
      await expect(bolinha).toBeVisible();

      const caixaDoTexto = await texto.boundingBox();
      const caixaDaBolinha = await bolinha.boundingBox();
      const centroDoTexto = caixaDoTexto.y + caixaDoTexto.height / 2;
      const centroDaBolinha = caixaDaBolinha.y + caixaDaBolinha.height / 2;
      expect(Math.abs(centroDoTexto - centroDaBolinha)).toBeLessThan(3);

      const caixaDoRotulo = await rotulo.boundingBox();
      const caixaDoSeletor = await seletor.boundingBox();
      expect(caixaDoSeletor.y - (caixaDoRotulo.y + caixaDoRotulo.height)).toBeGreaterThanOrEqual(8);
    });

    test('a modal de fuso horário usa 18px no título e 15px no corpo', async ({ page }) => {
      await page.locator('._agend-tz-help >> visible=true').first().click();

      const modal = page.locator('div._app-modal-card', {
        has: page.getByRole('heading', { name: 'Fuso horário da nova consulta' }),
      }).last();
      await expect(modal).toBeVisible();
      await expect(modal.getByRole('heading', { name: 'Fuso horário da nova consulta' }))
        .toHaveCSS('font-size', '18px');
      await expect(modal.locator('p')).toHaveCSS('font-size', '15px');
    });

    test('"Como funciona o agendamento" usa bolinhas na cor do texto', async ({ page }) => {
      const lista = page.locator('.alert ul._agend-rules-list >> visible=true').first();
      const itens = lista.locator('li');

      await expect(itens).toHaveCount(2);
      await expect(lista).toHaveCSS('list-style-type', 'disc');

      const cores = await itens.evaluateAll(elementos => elementos.map(elemento => ({
        texto: getComputedStyle(elemento).color,
        marcador: getComputedStyle(elemento, '::marker').color,
      })));

      for (const cor of cores) {
        expect(cor.marcador).toBe(cor.texto);
      }
    });

    test('a modal de Cancelar tem título 20px e o raio das modais de aviso', async ({ page }) => {
      const modal = await abrirModalDeCancelamento(page, 'Renata Alves');

      await expect(modal.getByRole('heading', { name: 'Cancelar consulta?' })).toHaveCSS('font-size', '20px');
      await expect(modal).toHaveCSS('border-radius', '24px');
    });

    test('a modal de Reagendar tem título 20px e o raio das modais de aviso', async ({ page }) => {
      const modal = await abrirModalDeReagendamento(page, 'Renata Alves');

      await expect(modal.getByRole('heading', { name: 'Reagendar consulta?' })).toHaveCSS('font-size', '20px');
      await expect(modal).toHaveCSS('border-radius', '24px');

      const verticalGaps = await modal.evaluate(element => {
        const box = element.getBoundingClientRect();
        return { above: box.top, below: window.innerHeight - box.bottom };
      });
      expect(Math.abs(verticalGaps.above - verticalGaps.below)).toBeLessThanOrEqual(2);
    });

    test('"Ao continuar" fica em parágrafo próprio nas duas origens', async ({ page }) => {
      for (const medico of ['Renata Alves', 'Gustavo Pinto']) {
        const modal = await abrirModalDeReagendamento(page, medico);
        const paragrafos = (await modal.locator('p').allInnerTexts()).map(limparTexto);
        const indice = paragrafos.indexOf(RESCHEDULE_NEW_PARAGRAPH);

        expect(indice, `${medico}: parágrafo próprio`).toBeGreaterThan(0);
        expect(paragrafos[indice - 1]).not.toContain('Ao continuar');
        expect(paragrafos[indice - 1].startsWith('O reagendamento é permitido até')).toBe(true);

        const vao = await modal.evaluate(elemento => {
          const paragrafosDoDialogo = [...elemento.querySelectorAll('p')];
          const alvo = paragrafosDoDialogo.find(paragrafo =>
            paragrafo.textContent.replace(/\s+/g, ' ').trim() ===
            'Ao continuar, você poderá escolher uma nova data e horário para esta consulta.'
          );
          return alvo.getBoundingClientRect().top - alvo.previousElementSibling.getBoundingClientRect().bottom;
        });
        expect(vao).toBeGreaterThan(8);

        await modal.getByRole('button', { name: 'Voltar' }).click();
        await expect(modal).toHaveCount(0);
      }
    });

    test('cancelamento por Encaminhamento dentro do prazo mantém o encaminhamento', async ({ page }) => {
      const modal = await abrirModalDeCancelamento(page, 'Renata Alves');
      const avisos = (await textosDosAvisos(modal)).map(limparTexto);

      expect(avisos).toEqual([REFERRAL_WITHIN_WINDOW_TEXT]);
      await expect(modal.locator('strong', { hasText: 'sem perder o encaminhamento' })).toBeVisible();
    });

    test('cancelamento por Encaminhamento fora do prazo encerra e exige novo via Plantão', async ({ page }) => {
      const modal = await abrirModalDeCancelamento(page, 'Sofia Marques');
      const avisos = (await textosDosAvisos(modal)).map(limparTexto);

      expect(avisos).toEqual(REFERRAL_OUTSIDE_WINDOW_TEXTS);
    });

    test('cancelamento de Avulsa fora do prazo pede uma nova consulta', async ({ page }) => {
      const dentroDoPrazo = await abrirModalDeCancelamento(page, 'Gustavo Pinto');
      expect((await textosDosAvisos(dentroDoPrazo)).map(limparTexto)).toEqual([AVULSA_WITHIN_WINDOW_TEXT]);
      await dentroDoPrazo.getByRole('button', { name: 'Voltar' }).click();

      const foraDoPrazo = await abrirModalDeCancelamento(page, 'Camila Ferraz');
      expect((await textosDosAvisos(foraDoPrazo)).map(limparTexto)).toEqual(AVULSA_OUTSIDE_WINDOW_TEXTS);
      await expect(foraDoPrazo.locator('strong', { hasText: 'adquirir uma nova consulta' })).toBeVisible();
    });

    test('segunda tentativa de reagendar mostra a modal de suporte', async ({ page }) => {
      await semearConsultaReagendada(page);
      await page.locator(`.card:has-text('Renata Alves') button:text-is('Reagendar') >> visible=true`).first().click();

      const modal = page.getByTestId('suporte-alteracao');
      await expect(modal).toBeVisible();
      await expect(modal.getByRole('heading', { name: SUPPORT_TITLE })).toHaveCSS('font-size', '20px');
      await expect(modal).toHaveCSS('border-radius', '24px');

      const textos = (await modal.locator('p').allInnerTexts()).map(limparTexto);
      expect(textos).toEqual([SUPPORT_PREVIOUS_CHANGE, SUPPORT_RESCHEDULE_REQUEST, SUPPORT_ANALYSIS]);

      for (const paragrafo of await modal.locator('p').all()) {
        await expect(paragrafo).toHaveCSS('font-size', '16px');
      }
      await expect(modal.getByRole('button', { name: 'Voltar' })).toHaveCSS('font-size', '16px');
      await expect(modal.getByRole('button', { name: 'Falar com o suporte' })).toHaveCSS('font-size', '16px');
    });

    test('segunda tentativa de cancelar mostra a modal de suporte', async ({ page }) => {
      await semearConsultaReagendada(page);
      await page.locator(`.card:has-text('Renata Alves') button:text-is('Cancelar') >> visible=true`).first().click();

      const modal = page.getByTestId('suporte-alteracao');
      await expect(modal).toBeVisible();
      const textos = (await modal.locator('p').allInnerTexts()).map(limparTexto);
      expect(textos).toEqual([SUPPORT_PREVIOUS_CHANGE, SUPPORT_CANCEL_REQUEST, SUPPORT_ANALYSIS]);

      await modal.getByRole('button', { name: 'Voltar' }).click();
      await expect(modal).toHaveCount(0);
    });

    test('"Falar com o suporte" leva aos canais de contato', async ({ page }) => {
      await semearConsultaReagendada(page);
      await page.locator(`.card:has-text('Renata Alves') button:text-is('Reagendar') >> visible=true`).first().click();
      await page.getByTestId('suporte-alteracao').getByRole('button', { name: 'Falar com o suporte' }).click();

      await expect(page).toHaveURL(/\/canais-de-contato/);
    });
  });
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('o bloco collapsible de fuso é arredondado e deixa espaço para o conteúdo', async ({ page }) => {
    await abrirAgendamentos(page);
    await page.locator('[data-testid="timezone-select"] >> visible=true').first().click();

    const opcoes = page.getByTestId('timezone-options');
    await expect(opcoes).toBeVisible();
    await expect(opcoes).toHaveCSS('border-radius', '12px');
    await expect(opcoes).toHaveCSS('padding', '6px');
  });

  test('as demais modais do app também usam o raio de 24px', async ({ page }) => {
    await page.goto('/historico');
    await esperarCarregamento(page);
    await page.locator('button:text-is("Ver encaminhamento") >> visible=true').first().click();

    const modal = page.getByTestId('modal-encaminhamento');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveCSS('border-radius', '24px');
  });
});
