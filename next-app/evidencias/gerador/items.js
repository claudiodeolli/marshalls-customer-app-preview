const h = require('./helpers');

const MODAL_HEADING = ':is(h1,h2,h3,h4,h5,h6)';
const MODAL_CARD = '._modal-portal > div > div, ._app-modal-card';
const CONFIRMATION_QUESTION = 'Deseja continuar com o cancelamento?';

function check(label, expected, measured, ok) {
  return { label, expected, measured: String(measured), ok };
}

function paragraphTexts(page, containerSelector) {
  return page.evaluate(selector => {
    const containers = [...document.querySelectorAll(selector)].filter(element => element.getBoundingClientRect().height > 0);
    const container = containers[containers.length - 1];
    return container ? [...container.querySelectorAll('p')].map(paragraph => paragraph.textContent.replace(/\s+/g, ' ').trim()) : [];
  }, containerSelector);
}

function verticalCentering(page, selector) {
  return page.evaluate(target => {
    const elements = [...document.querySelectorAll(target)].filter(element => element.getBoundingClientRect().height > 0);
    const rect = elements[elements.length - 1].getBoundingClientRect();
    return { top: Math.round(rect.top), bottom: Math.round(window.innerHeight - rect.bottom) };
  }, selector);
}

async function centeringCheck(page, selector) {
  const gaps = await verticalCentering(page, selector);
  return check('Modal centralizada (espaço acima × abaixo)', 'diferença ≤ 2px', `${gaps.top}px × ${gaps.bottom}px`, Math.abs(gaps.top - gaps.bottom) <= 2);
}

function cancelModalShot({ viewport, doctor, expectsQuestion, caption }) {
  const modalSelector = '.card:has(button)';
  return {
    viewport,
    caption,
    setup: async page => {
      await h.openSchedule(page);
      await h.clickAppointmentButton(page, doctor, 'Cancelar');
    },
    focus: [MODAL_CARD],
    marks: [
      { selector: MODAL_HEADING, exactText: 'Cancelar consulta?', label: 'Título', props: ['font-size', 'font-weight'], expect: { 'font-size': '20px' } },
      { selector: MODAL_CARD, text: 'Você está prestes a cancelar', label: 'Card da modal', props: ['border-radius'], expect: { 'border-radius': '24px' }, tooltip: false },
    ],
    checks: async page => {
      const texts = await paragraphTexts(page, MODAL_CARD);
      const hasQuestion = texts.includes(CONFIRMATION_QUESTION);
      return [
        check('Parágrafos de texto', expectsQuestion ? '3 (com a pergunta)' : '3 (sem a pergunta)', texts.length, true),
        check(`Pergunta "${CONFIRMATION_QUESTION}"`, expectsQuestion ? 'aparece' : 'não aparece', hasQuestion ? 'aparece' : 'não aparece', hasQuestion === expectsQuestion),
        await centeringCheck(page, `${MODAL_CARD}`),
      ];
    },
    modalSelector,
  };
}

function rescheduleModalShot({ viewport, doctor, caption }) {
  return {
    viewport,
    caption,
    setup: async page => {
      await h.openSchedule(page);
      await h.clickAppointmentButton(page, doctor, 'Reagendar');
    },
    focus: ['[data-testid="reagendar-confirmacao"]'],
    marks: [
      { selector: `[data-testid="reagendar-confirmacao"] ${MODAL_HEADING}`, label: 'Título', props: ['font-size'], expect: { 'font-size': '20px' } },
      { selector: '[data-testid="reagendar-confirmacao"] p', exactText: 'Ao continuar, você poderá escolher uma nova data e horário para esta consulta.', label: 'Parágrafo próprio', props: ['font-size'] },
      { selector: '[data-testid="reagendar-confirmacao"] button', all: true, label: 'Botões', props: ['font-size'] },
      { selector: '[data-testid="reagendar-confirmacao"]', label: 'Card da modal', props: ['border-radius'], expect: { 'border-radius': '24px' }, tooltip: false },
    ],
    checks: async page => {
      const gap = await page.evaluate(() => {
        const paragraphs = [...document.querySelectorAll('[data-testid="reagendar-confirmacao"] p')];
        const target = paragraphs.find(paragraph => paragraph.textContent.trim().startsWith('Ao continuar'));
        return Math.round(target.getBoundingClientRect().top - target.previousElementSibling.getBoundingClientRect().bottom);
      });
      return [
        check('Espaço acima de "Ao continuar…"', '> 8px (novo parágrafo)', `${gap}px`, gap > 8),
        await centeringCheck(page, '[data-testid="reagendar-confirmacao"]'),
      ];
    },
  };
}

function supportModalShot({ viewport, action, caption, viaCancellation }) {
  return {
    viewport,
    caption,
    setup: async page => {
      await h.openSchedule(page);
      if (viaCancellation) {
        await h.clickAppointmentButton(page, 'Renata Alves', 'Cancelar');
        await page.getByRole('button', { name: 'Cancelar consulta' }).click();
        await h.settle(page);
        await page.reload();
        await h.waitForLoad(page);
        await page.locator('[data-testid="countdown"] >> visible=true').first().waitFor({ timeout: 30000 });
      } else {
        await h.seedRescheduledAppointment(page);
      }
      await h.clickAppointmentButton(page, 'Renata Alves', action);
      await page.getByTestId('suporte-alteracao').waitFor();
      await h.settle(page);
    },
    focus: ['[data-testid="suporte-alteracao"]'],
    marks: [
      { selector: `[data-testid="suporte-alteracao"] ${MODAL_HEADING}`, label: 'Título', props: ['font-size'], expect: { 'font-size': '20px' } },
      { selector: '[data-testid="suporte-alteracao"] p', all: true, label: 'Corpo do texto', props: ['font-size'], expect: { 'font-size': '16px' } },
      { selector: '[data-testid="suporte-alteracao"] button', all: true, label: 'Texto dos botões', props: ['font-size'], expect: { 'font-size': '16px' } },
      { selector: '[data-testid="suporte-alteracao"]', label: 'Card da modal', props: ['border-radius'], expect: { 'border-radius': '24px' }, tooltip: false },
    ],
    checks: async page => [await centeringCheck(page, '[data-testid="suporte-alteracao"]')],
  };
}

const PURCHASE_MARKS = [
  { selector: `[data-testid="modal-compra"] ${MODAL_HEADING}`, label: 'Título', props: ['font-size'], expect: { 'font-size': '18px' } },
  { selector: '[data-testid="modal-compra"] img', nth: 0, label: 'Ícone do carrinho', props: ['size'], expect: { size: '20 × 20' } },
  { selector: '[data-testid="modal-compra"] img', from: 1, all: true, label: 'Demais ícones', props: ['size'], expect: { size: '18 × 18' } },
  { selector: '[data-testid="modal-compra"] small._hist-modal-label', all: true, label: 'Rótulos', props: ['font-size'], expect: { 'font-size': '12px' } },
  { selector: '[data-testid="modal-compra"] p._hist-modal-value', all: true, label: 'Valores', props: ['font-size'], expect: { 'font-size': '15px' } },
  { selector: '[data-testid="modal-compra"] button', exactText: 'Fechar', label: 'Botão Fechar', props: ['font-size'], expect: { 'font-size': '15.5px' } },
];

const REFERRAL_MARKS = [
  { selector: `[data-testid="modal-encaminhamento"] ${MODAL_HEADING}`, label: 'Título', props: ['font-size'], expect: { 'font-size': '18px' } },
  { selector: '[data-testid="modal-encaminhamento"] small._hist-modal-label', all: true, label: 'Rótulos', props: ['font-size'], expect: { 'font-size': '12px' } },
  { selector: '[data-testid="modal-encaminhamento"] p._hist-modal-value', all: true, label: 'Valores', props: ['font-size'], expect: { 'font-size': '15px' } },
  { selector: '[data-testid="modal-encaminhamento"] button', exactText: 'Fechar', label: 'Botão Fechar', props: ['font-size'], expect: { 'font-size': '15.5px' } },
];

async function openPurchaseModal(page) {
  await h.openHistory(page);
  await page.locator('button:text-is("Detalhes da compra") >> visible=true').first().click();
  await page.getByTestId('modal-compra').waitFor();
  await h.settle(page, 1200);
}

function teleconsultaShot(viewport, minutes, caption, phase) {
  const isPhaseTwo = phase === 2;
  return {
    viewport,
    caption,
    setup: page => h.openTeleconsulta(page, minutes),
    focus: ['[data-testid="page-title-image"]', '[data-testid="teleconsulta-phase-one"]', '[data-testid="teleconsulta-phase-two"]', '[data-testid="teleconsulta-start-button"]'],
    marks: [
      { selector: '[data-testid="page-title-image"]', label: 'Ícone do título (câmera)', props: ['size'] },
      { selector: '[data-testid="breadcrumb-image"]', label: 'Ícone do breadcrumb (calendário)', props: ['size'] },
      {
        selector: '[data-testid="teleconsulta-start-button"]',
        label: isPhaseTwo ? 'Botão habilitado (fase 2)' : 'Botão desabilitado (fase 1)',
        props: ['background-color', 'border-radius'],
        expect: { 'background-color': isPhaseTwo ? '#28C76F' : '#9B9B9B' },
      },
    ],
    checks: async page => {
      const phaseOneCount = await page.getByTestId('teleconsulta-phase-one').count();
      const phaseTwoCount = await page.getByTestId('teleconsulta-phase-two').count();
      const shownPhase = phaseTwoCount > 0 ? 'fase 2 (entrada)' : phaseOneCount > 0 ? 'fase 1 (espera)' : 'nenhuma';
      return [check(`Faltando ${minutes} min para a consulta`, isPhaseTwo ? 'fase 2 (entrada)' : 'fase 1 (espera)', shownPhase, shownPhase === (isPhaseTwo ? 'fase 2 (entrada)' : 'fase 1 (espera)'))];
    },
  };
}

const ATTENDANCE_STEPPER_MARKS = [
  { selector: '[data-testid="attendance-stepper"] [data-step-state="current"]', label: 'Passo atual', props: ['background-color'], expect: { 'background-color': '#0052FF' } },
];

const items = [
  {
    section: 'Histórico',
    title: 'Modal "Encaminhamento" — tamanhos das fontes',
    request: 'Desktop e Mobile: título 18px, rótulos 12px, valores 15px e botão 15,5px.',
    pdfPage: 1,
    shots: [
      { viewport: 'mobile', caption: 'Mobile', setup: async page => { await h.openHistory(page); await page.locator('button:text-is("Ver encaminhamento") >> visible=true').first().click(); await h.settle(page, 900); }, focus: ['[data-testid="modal-encaminhamento"]'], marks: REFERRAL_MARKS },
      { viewport: 'desktop', caption: 'Desktop', setup: async page => { await h.openHistory(page); await page.locator('button:text-is("Ver encaminhamento") >> visible=true').first().click(); await h.settle(page, 900); }, focus: ['[data-testid="modal-encaminhamento"]'], marks: REFERRAL_MARKS },
    ],
  },
  {
    section: 'Histórico',
    title: 'Modal "Detalhes da compra" — ícones e fontes',
    request: 'Carrinho com 20×20 e demais ícones com 18×18, no Desktop e no Mobile. Fontes 18 / 12 / 15 / 15,5px.',
    pdfPage: 1,
    shots: [
      { viewport: 'mobile', caption: 'Mobile', setup: openPurchaseModal, focus: ['[data-testid="modal-compra"]'], marks: PURCHASE_MARKS },
      { viewport: 'desktop', caption: 'Desktop', setup: openPurchaseModal, focus: ['[data-testid="modal-compra"]'], marks: PURCHASE_MARKS },
    ],
  },
  {
    section: 'Histórico',
    title: 'Link "NOTA FISCAL" logo após "Pago"',
    request: 'Link com 12px, logo após "Pago"; sublinhado ao passar o cursor (Desktop) ou tocar (Mobile); abre o documento.',
    pdfPage: 2,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop, com o cursor sobre o link',
        setup: async page => {
          await openPurchaseModal(page);
          await page.locator('[data-testid="modal-compra"] a[href*="nota-fiscal"]').hover();
          await h.settle(page, 400);
        },
        focus: ['[data-testid="modal-compra"]'],
        marks: [
          { selector: '[data-testid="modal-compra"] p._hist-modal-value', exactText: 'Pago', label: 'Status "Pago"', props: ['size'] },
          { selector: '[data-testid="modal-compra"] a[href*="nota-fiscal"]', label: 'Link NOTA FISCAL (hover)', props: ['font-size', 'text-decoration-line'], expect: { 'font-size': '12px', 'text-decoration-line': 'underline' } },
        ],
        checks: async page => {
          const href = await page.locator('[data-testid="modal-compra"] a[href*="nota-fiscal"]').getAttribute('href');
          return [check('Destino do link', 'PDF da nota fiscal', href, /nota-fiscal-.+\.pdf$/.test(href))];
        },
      },
    ],
  },
  {
    section: 'Histórico',
    title: 'Histórico de pagamentos das compras avulsas em bloco separado',
    request: 'Criar outra tabela abaixo do histórico da assinatura, em um bloco branco separado, com link para a Nota Fiscal.',
    pdfPage: 2,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop — Minha Assinatura',
        setup: async page => {
          await h.open(page, '/minha-conta');
          await h.scrollIntoCenter(page, '[data-testid="historico-compras-avulsas"]');
        },
        focus: ['[data-testid="historico-assinaturas"]', '[data-testid="historico-compras-avulsas"]'],
        marks: [
          { selector: '[data-testid="historico-assinaturas"]', label: 'Histórico da assinatura', props: ['size'] },
          { selector: '[data-testid="historico-compras-avulsas"]', label: 'Compras avulsas (bloco separado)', props: ['size', 'background-color'] },
          { selector: '[data-testid="historico-compras-avulsas"] a', exactText: 'Visualizar', label: 'Link da Nota Fiscal', props: ['font-size'] },
        ],
      },
    ],
  },
  {
    section: 'Histórico',
    title: 'Cor dos documentos do atendimento',
    request: 'Cor estática #4DAAB6; ao passar o cursor ou tocar, #4F68C7 com sublinhado.',
    pdfPage: 3,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Estado normal',
        setup: async page => {
          await h.openHistory(page);
          await page.locator('text=Documentos do atendimento >> visible=true').first().click();
          await h.settle(page);
        },
        focus: ['._doc-link'],
        marks: [
          { selector: '._doc-link', all: true, label: 'Nome do documento', props: ['color'], expect: { color: '#4DAAB6' } },
          { selector: '._doc-link ._doc-nome', nth: 0, label: 'Sublinhado', props: ['text-decoration-line'], expect: { 'text-decoration-line': 'none' } },
        ],
        focusPadding: 120,
      },
      {
        viewport: 'desktop',
        caption: 'Cursor sobre o primeiro documento',
        setup: async page => {
          await h.openHistory(page);
          await page.locator('text=Documentos do atendimento >> visible=true').first().click();
          await h.settle(page);
          await page.locator('._doc-link >> visible=true').first().hover();
          await h.settle(page, 400);
        },
        focus: ['._doc-link'],
        marks: [
          { selector: '._doc-link', nth: 0, label: 'Documento com cursor', props: ['color'], expect: { color: '#4F68C7' } },
          { selector: '._doc-link ._doc-nome', nth: 0, label: 'Sublinhado', props: ['text-decoration-line'], expect: { 'text-decoration-line': 'underline' } },
        ],
        focusPadding: 120,
      },
    ],
  },
  {
    section: 'Histórico',
    title: 'Calendário do filtro abre para baixo e com a caixa arredondada',
    request: 'No filtro de pesquisa, o calendário sempre aparece para baixo; caixa arredondada no padrão das quinas.',
    pdfPage: 3,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop',
        setup: async page => {
          await h.openHistory(page);
          await page.getByText('Procurar consultas').click();
          await page.locator('._hist-date-field-button').first().click();
          await h.settle(page);
        },
        focus: ['[data-testid="hist-calendar"]', '._hist-date-field-button'],
        marks: [
          { selector: '._hist-date-field-button', label: 'Campo de data', props: ['size'] },
          { selector: '[data-testid="hist-calendar"]', label: 'Calendário', props: ['border-radius'], expect: { 'border-radius': '12px' } },
        ],
        checks: async page => {
          const position = await page.evaluate(() => {
            const field = document.querySelector('._hist-date-field-button').getBoundingClientRect();
            const calendar = document.querySelector('[data-testid="hist-calendar"]').getBoundingClientRect();
            return Math.round(calendar.top - field.bottom);
          });
          return [check('Posição do calendário', 'abaixo do campo', position >= 0 ? `abaixo (+${position}px)` : `acima (${position}px)`, position >= 0)];
        },
      },
    ],
  },
  {
    section: 'Agendamentos',
    title: 'Collapsible de fuso horário arredondado',
    request: 'Desktop: arredondar o bloco collapsible, sobrando espaço para ver o conteúdo.',
    pdfPage: 3,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop, lista aberta',
        setup: async page => {
          await h.openSchedule(page);
          await page.locator('[data-testid="timezone-select"] >> visible=true').first().click();
          await h.settle(page, 500);
        },
        focus: ['[data-testid="timezone-options"]', '[data-testid="timezone-select"]'],
        marks: [
          { selector: '[data-testid="timezone-options"]', label: 'Lista de fusos', props: ['border-radius', 'padding'], expect: { 'border-radius': '12px', padding: '6px' } },
        ],
      },
    ],
  },
  {
    section: 'Agendamentos',
    title: 'Texto "Fuso horário da nova consulta" e a bolinha de ajuda',
    request: 'Texto com 12px, centralizado com o collapsible; bolinha desgrudada da linha e centralizada verticalmente com o texto.',
    pdfPage: 3,
    shots: ['desktop', 'mobile'].map(viewport => ({
      viewport,
      caption: viewport === 'desktop' ? 'Desktop' : 'Mobile',
      setup: h.openSchedule,
      focus: ['._agend-tz-field'],
      focusPadding: 60,
      marks: [
        { selector: '._agend-tz-label small', label: 'Texto', props: ['font-size'], expect: { 'font-size': '12px' } },
        { selector: '._agend-tz-help', label: 'Bolinha de ajuda', props: ['size'] },
        { selector: '._agend-tz-label', label: 'Linha do rótulo', props: ['justify-content'], expect: { 'justify-content': 'center' }, tooltip: false },
      ],
      checks: async page => {
        const geometry = await page.evaluate(() => {
          const visible = selector => [...document.querySelectorAll(selector)].find(element => element.getBoundingClientRect().height > 0);
          const text = visible('._agend-tz-label small').getBoundingClientRect();
          const dot = visible('._agend-tz-help').getBoundingClientRect();
          const label = visible('._agend-tz-label').getBoundingClientRect();
          const select = visible('[data-testid="timezone-select"]').getBoundingClientRect();
          return {
            centerOffset: Math.abs((text.top + text.height / 2) - (dot.top + dot.height / 2)).toFixed(1),
            gapToSelect: Math.round(select.top - label.bottom),
          };
        });
        return [
          check('Centro vertical texto × bolinha', 'diferença < 3px', `${geometry.centerOffset}px`, Number(geometry.centerOffset) < 3),
          check('Espaço entre a bolinha e o campo abaixo', '≥ 8px (desgrudada)', `${geometry.gapToSelect}px`, geometry.gapToSelect >= 8),
        ];
      },
    })),
  },
  {
    section: 'Agendamentos',
    title: 'Bullets no aviso "Como funciona o agendamento"',
    request: 'Trocar os traços por bolinhas (bullets) na mesma cor do texto. Modal do "?" com 18px / 15px.',
    pdfPage: 4,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop — aviso com bullets',
        setup: h.openSchedule,
        focus: ['.alert ul._agend-rules-list'],
        focusPadding: 40,
        marks: [
          { selector: '.alert ul._agend-rules-list', label: 'Lista', props: ['list-style-type'], expect: { 'list-style-type': 'disc' }, tooltip: false },
          { selector: '.alert ul._agend-rules-list li', all: true, label: 'Itens', props: ['color', '::marker color'] },
        ],
        checks: async page => {
          const colors = await page.evaluate(() => [...document.querySelectorAll('.alert ul._agend-rules-list li')]
            .filter(item => item.getBoundingClientRect().height > 0)
            .map(item => [getComputedStyle(item).color, getComputedStyle(item, '::marker').color]));
          const sameColor = colors.every(([text, marker]) => text === marker);
          return [check('Cor do bullet = cor do texto', 'igual', sameColor ? 'igual' : 'diferente', sameColor)];
        },
      },
      {
        viewport: 'mobile',
        caption: 'Mobile — modal do "?" do fuso horário',
        setup: async page => {
          await h.openSchedule(page);
          await page.locator('._agend-tz-help >> visible=true').first().click();
          await h.settle(page, 900);
        },
        focus: ['div._app-modal-card'],
        marks: [
          { selector: `div._app-modal-card ${MODAL_HEADING}`, label: 'Título', props: ['font-size'], expect: { 'font-size': '18px' } },
          { selector: 'div._app-modal-card p', all: true, label: 'Texto', props: ['font-size'], expect: { 'font-size': '15px' } },
        ],
      },
    ],
  },
  {
    section: 'Agendamentos',
    title: '"Novo Agendamento" traz todas as especialidades',
    request: 'Ao clicar em "Novo Agendamento", não está trazendo todas as especialidades (Desktop e Mobile).',
    pdfPage: 4,
    shots: ['desktop', 'mobile'].map(viewport => ({
      viewport,
      caption: viewport === 'desktop' ? 'Desktop' : 'Mobile',
      setup: async page => {
        await h.openSchedule(page);
        await page.getByRole('button', { name: 'Novo Agendamento' }).first().click();
        await page.getByText('Nossas especialidades', { exact: true }).waitFor({ timeout: 30000 });
        await h.settle(page, 1200);
        await h.scrollIntoCenter(page, 'input[placeholder="Buscar especialidade"]');
      },
      marks: [{ selector: 'h6', exactText: 'Nossas especialidades', label: 'Lista de especialidades', props: ['size'] }],
      checks: async page => {
        const names = await page.evaluate(() => {
          const heading = [...document.querySelectorAll('h6')].find(element => element.textContent.trim() === 'Nossas especialidades');
          const list = heading.parentElement.nextElementSibling;
          return list ? list.innerText.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('R$')) : [];
        });
        return [check('Especialidades listadas (modo demonstração)', 'todas do catálogo (14)', `${names.length}: ${names.join(', ')}`, names.length >= 14)];
      },
    })),
  },
  {
    section: 'Agendamentos',
    title: 'Modais de Cancelar e Reagendar — título 20px no Mobile',
    request: 'Título da modal de Cancelar com 20px também no Mobile; modais de Reagendar com os mesmos tamanhos.',
    pdfPage: 4,
    shots: [
      cancelModalShot({ viewport: 'mobile', doctor: 'Renata Alves', expectsQuestion: true, caption: 'Mobile — Cancelar' }),
      rescheduleModalShot({ viewport: 'mobile', doctor: 'Renata Alves', caption: 'Mobile — Reagendar' }),
    ],
  },
  {
    section: 'Regras de 48h — Encaminhamento',
    title: 'Reagendar e cancelar consultas por Encaminhamento',
    request: 'Reagendar: "Ao continuar…" em parágrafo próprio, modal centralizada. Cancelar dentro do prazo: texto novo com a pergunta. Fora do prazo (47:59): texto novo terminando em "Para agendar novamente…".',
    pdfPage: 5,
    shots: [
      rescheduleModalShot({ viewport: 'desktop', doctor: 'Renata Alves', caption: 'Reagendar — dentro do prazo' }),
      cancelModalShot({ viewport: 'desktop', doctor: 'Renata Alves', expectsQuestion: true, caption: 'Cancelar — dentro do prazo (mais de 48h)' }),
      cancelModalShot({ viewport: 'desktop', doctor: 'Sofia Marques', expectsQuestion: false, caption: 'Cancelar — fora do prazo (menos de 48h)' }),
    ],
  },
  {
    section: 'Regras de 48h — Avulsa',
    title: 'Reagendar e cancelar consultas Avulsas',
    request: 'Mesmo padrão: reagendar com "Ao continuar…" separado; cancelar dentro do prazo com "sem custo adicional" e a pergunta; fora do prazo terminando em "adquirir uma nova consulta".',
    pdfPage: 6,
    shots: [
      rescheduleModalShot({ viewport: 'desktop', doctor: 'Gustavo Pinto', caption: 'Reagendar — dentro do prazo' }),
      cancelModalShot({ viewport: 'desktop', doctor: 'Gustavo Pinto', expectsQuestion: true, caption: 'Cancelar — dentro do prazo (mais de 48h)' }),
      cancelModalShot({ viewport: 'desktop', doctor: 'Camila Ferraz', expectsQuestion: false, caption: 'Cancelar — fora do prazo (menos de 48h)' }),
    ],
  },
  {
    section: 'Trava de alteração',
    title: 'Segunda alteração da mesma consulta abre a modal de suporte',
    request: 'Se tentar reagendar ou cancelar duas vezes a mesma consulta, mostrar a modal de suporte: título 20px, corpo 16px, botões 16px, arredondada como as modais de aviso.',
    pdfPage: 7,
    shots: [
      supportModalShot({ viewport: 'desktop', action: 'Reagendar', caption: 'Consulta já reagendada → tentar reagendar de novo' }),
      supportModalShot({ viewport: 'mobile', action: 'Cancelar', caption: 'Mobile — consulta já reagendada → tentar cancelar' }),
      supportModalShot({ viewport: 'desktop', action: 'Cancelar', viaCancellation: true, caption: 'Consulta já cancelada uma vez → tentar cancelar de novo' }),
    ],
  },
  {
    section: 'Teleconsulta',
    title: 'Tela da Teleconsulta — fases de 15 e 5 minutos',
    request: 'Libera a segunda fase (entrada) faltando 5 minutos, para dar tempo de passar pelos 3 passos.',
    pdfPage: 8,
    shots: [
      teleconsultaShot('desktop', 10, 'Desktop — faltando 10 min (fase 1)', 1),
      teleconsultaShot('desktop', 4, 'Desktop — faltando 4 min (fase 2)', 2),
      teleconsultaShot('mobile', 4, 'Mobile — faltando 4 min (fase 2)', 2),
    ],
  },
  {
    section: 'Fluxo de 3 passos',
    title: 'Passo 1 — Anamnese',
    request: 'Opções em quadradinhos (várias ao mesmo tempo); "Estou sentindo" com Voltar (branco) e Confirmar (verde); "Outro sintoma" abre a descrição.',
    pdfPage: 9,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Seleção de sintomas (duas opções marcadas)',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await page.getByRole('checkbox', { name: 'Febre' }).click();
          await page.getByRole('checkbox', { name: 'Dor de cabeça' }).click().catch(() => {});
          await h.settle(page, 400);
        },
        focus: ['[data-testid="attendance-flow"]'],
        marks: [
          { selector: '[data-testid="attendance-flow"] [role="checkbox"][aria-checked="true"]', all: true, label: 'Opções marcadas', props: ['color', 'font-weight'] },
          ...ATTENDANCE_STEPPER_MARKS,
        ],
      },
      {
        viewport: 'desktop',
        caption: '"Estou sentindo" — revisão das opções',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await page.getByRole('checkbox', { name: 'Febre' }).click();
          await page.getByTestId('anamnese-advance').click();
          await page.getByTestId('anamnese-review').waitFor();
          await h.settle(page, 400);
        },
        focus: ['[data-testid="attendance-flow"]'],
        marks: [
          { selector: '[data-testid="anamnese-back"]', label: 'Voltar', props: ['background-color'], expect: { 'background-color': '#FFFFFF' } },
          { selector: '[data-testid="anamnese-confirm"]', label: 'Confirmar', props: ['background-color'], expect: { 'background-color': '#28C76F' } },
        ],
      },
      {
        viewport: 'mobile',
        caption: 'Mobile — "Outro sintoma" abre a descrição',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await page.getByRole('checkbox', { name: /Outro sintoma/ }).click();
          await page.getByTestId('anamnese-advance').click();
          await page.getByTestId('anamnese-describe').waitFor();
          await page.getByTestId('anamnese-other-textarea').fill('Dor no joelho ao subir escadas');
          await h.settle(page, 400);
        },
        focus: ['[data-testid="attendance-flow"]'],
        marks: [{ selector: '[data-testid="anamnese-other-textarea"]', label: 'Descrição do sintoma', props: ['size'] }],
      },
    ],
  },
  {
    section: 'Fluxo de 3 passos',
    title: 'Passo 2 — Medicamentos e Passo 3 — Anexos',
    request: 'Medicamentos com opções redondas (só uma). Anexos: "Escolher arquivos" usa o fluxo de Anexar arquivos e mostra o anexo com "Entrar Agora"; "Entrar sem anexar" entra direto. Excluir anexo pede confirmação.',
    pdfPage: 10,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Passo 2 — opções redondas',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await h.confirmSymptom(page, 'Febre');
          await page.getByRole('radio', { name: 'Não', exact: true }).click();
          await h.settle(page, 400);
        },
        focus: ['[data-testid="attendance-flow"]'],
        marks: [{ selector: '[data-testid="attendance-flow"] [role="radio"]', all: true, label: 'Opções de escolha única', props: ['size'] }],
      },
      {
        viewport: 'desktop',
        caption: 'Passo 3 — escolher arquivos ou entrar sem anexar',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await h.confirmSymptom(page, 'Febre');
          await h.confirmNoMedication(page);
        },
        focus: ['[data-testid="attendance-flow"]'],
        marks: [
          { selector: '[data-testid="attachment-choose-files"]', label: 'Escolher arquivos', props: ['size'] },
          { selector: '[data-testid="attachment-enter-without-file"]', label: 'Entrar sem anexar', props: ['size'] },
        ],
      },
      {
        viewport: 'desktop',
        caption: 'Anexo enviado com o botão "Entrar Agora"',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await h.confirmSymptom(page, 'Febre');
          await h.confirmNoMedication(page);
          await h.attachDocument(page);
        },
        focus: ['[data-testid="attendance-flow"]'],
        marks: [
          { selector: '[data-testid="attendance-attached-document"]', label: 'Documento anexado', props: ['size'] },
          { selector: '[data-testid="attachment-enter-now"]', label: 'Entrar Agora', props: ['background-color'] },
        ],
      },
      {
        viewport: 'mobile',
        caption: 'Mobile — confirmação ao excluir o anexo',
        setup: async page => {
          await h.openAttendanceFlow(page);
          await h.confirmSymptom(page, 'Febre');
          await h.confirmNoMedication(page);
          await h.attachDocument(page);
          await page.getByTestId('attendance-attachment-delete').click();
          await page.getByTestId('attachment-delete-confirm').waitFor();
          await h.settle(page);
        },
        focus: ['[data-testid="attachment-delete-confirm"]'],
        marks: [{ selector: '[data-testid="attachment-delete-confirm"]', label: 'Modal de confirmação', props: ['border-radius'] }],
      },
    ],
  },
  {
    section: 'Fluxo de 3 passos',
    title: 'Plantão 24h usa o mesmo fluxo',
    request: 'Fluxo do botão "Iniciar atendimento" do Plantão 24h, no Desktop e no Mobile.',
    pdfPage: 21,
    shots: ['desktop', 'mobile'].map(viewport => ({
      viewport,
      caption: viewport === 'desktop' ? 'Desktop' : 'Mobile',
      setup: async page => {
        await h.open(page, '/plantao');
        await page.getByRole('button', { name: 'Iniciar atendimento' }).click();
        await page.getByTestId('attendance-flow').waitFor();
        await h.settle(page);
      },
      focus: ['[data-testid="attendance-flow"]'],
      marks: [{ selector: '#attendance-flow-title', label: 'Título do fluxo', props: ['font-size'] }, ...ATTENDANCE_STEPPER_MARKS],
    })),
  },
  {
    section: 'Enviar arquivos',
    title: 'Aviso com bullets e calendário arredondado',
    request: 'Espaço entre o título e os dois parágrafos, bullets na cor do texto; no Desktop, calendário com bordas arredondadas. Excluir arquivo pede confirmação.',
    pdfPage: 12,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop — aviso e calendário aberto',
        focus: ['._arquivos-security-notice', '[data-testid="month-picker-popup"]'],
        setup: async page => {
          await h.open(page, '/meus-arquivos');
          if (await page.getByTestId('month-picker-trigger').count() === 0) await page.locator('._filter-card-header').click();
          await page.getByTestId('month-picker-trigger').click();
          await h.settle(page, 500);
        },
        marks: [
          { selector: '._arquivos-security-notice-list li', all: true, label: 'Parágrafos com bullet', props: ['list-style-type', 'color', '::marker color'] },
          { selector: '[data-testid="month-picker-popup"]', label: 'Calendário', props: ['border-radius'], expect: { 'border-radius': '12px' } },
        ],
        checks: async page => {
          const spacing = await page.evaluate(() => {
            const notice = document.querySelector('._arquivos-security-notice');
            const title = notice.querySelector('._arquivos-security-notice-title').getBoundingClientRect();
            const firstItem = notice.querySelector('._arquivos-security-notice-list li').getBoundingClientRect();
            return Math.round(firstItem.top - title.bottom);
          });
          return [check('Espaço entre título e parágrafos', '> 6px', `${spacing}px`, spacing > 6)];
        },
      },
      {
        viewport: 'mobile',
        caption: 'Mobile — aviso com bullets',
        setup: async page => {
          await h.open(page, '/meus-arquivos');
          await h.scrollIntoCenter(page, '._arquivos-security-notice');
        },
        focus: ['._arquivos-security-notice'],
        focusPadding: 40,
        marks: [{ selector: '._arquivos-security-notice-list li', all: true, label: 'Parágrafos com bullet', props: ['list-style-type', '::marker color'] }],
      },
      {
        viewport: 'desktop',
        caption: 'Excluir arquivo pede confirmação',
        setup: async page => {
          await page.addInitScript(() => {
            localStorage.setItem('meus_arquivos', JSON.stringify([{
              id: 1, titulo: 'Exame', tipo: 'resultado_exame', paciente: 'João da Silva – Titular',
              arquivo: { name: 'captura.png', size: 20480 }, dataEnvio: '22/11/2026 às 00:53:02',
            }]));
          });
          await h.open(page, '/meus-arquivos');
          await page.getByTitle('Excluir arquivo').click();
          await page.getByTestId('attachment-delete-confirm').waitFor();
          await h.settle(page);
        },
        focus: ['[data-testid="attachment-delete-confirm"]'],
        focusPadding: 60,
        marks: [{ selector: '[data-testid="attachment-delete-confirm"]', label: 'Modal de confirmação', props: ['border-radius'] }],
      },
    ],
  },
  {
    section: 'Encerrar conta',
    title: 'Texto e checkbox de consentimento, campos mais curtos e botão vermelho',
    request: 'Faltou o texto e a checkbox; no Desktop os campos com um pouco menos da metade; voltar a cor vermelha no botão de exclusão.',
    pdfPage: 13,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop — consentimento marcado',
        focus: ['._encerrar-fields', '._encerrar-consent'],
        setup: async page => {
          await h.open(page, '/encerrar-conta');
          await page.getByPlaceholder('Digite sua senha atual').fill('senha-atual');
          await page.getByPlaceholder('encerrar').fill('encerrar');
          await page.getByTestId('encerrar-consent-checkbox').check();
          await h.scrollIntoCenter(page, '._encerrar-consent');
        },
        marks: [
          { selector: '._encerrar-fields', label: 'Campos', props: ['size'] },
          { selector: '._encerrar-consent', label: 'Texto + checkbox de consentimento', props: ['size'] },
          { selector: 'button', text: 'Encerrar Conta', label: 'Botão de exclusão', props: ['background-color'], expect: { 'background-color': '#EA5455' } },
        ],
        checks: async page => {
          const ratio = await page.evaluate(() => {
            const fields = document.querySelector('._encerrar-fields');
            return fields.getBoundingClientRect().width / fields.parentElement.getBoundingClientRect().width;
          });
          return [check('Largura dos campos / largura do conteúdo', '< 50%', `${(ratio * 100).toFixed(0)}%`, ratio < 0.5)];
        },
      },
    ],
  },
  {
    section: 'Dependentes',
    title: 'Campo Parentesco — opções e collapsible arredondado',
    request: 'Deixar as 8 opções de parentesco e o collapsible arredondado quando aberto no Desktop.',
    pdfPage: 13,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop — lista aberta',
        setup: async page => {
          await h.openDependentForm(page);
          await page.getByTestId('parentesco-trigger').click();
          await page.getByTestId('parentesco-menu').waitFor();
          await h.scrollIntoCenter(page, '[data-testid="parentesco-menu"]');
        },
        focus: ['[data-testid="parentesco-menu"]', '[data-testid="parentesco-trigger"]'],
        focusPadding: 60,
        marks: [
          { selector: '[data-testid="parentesco-menu"]', label: 'Lista aberta', props: ['border-radius'], expect: { 'border-radius': '12px' } },
          { selector: '[data-testid="parentesco-option"]', all: true, label: 'Opções', props: ['font-size'], tooltip: false },
        ],
        checks: async page => {
          const options = await page.getByTestId('parentesco-option').allInnerTexts();
          return [check('Opções de parentesco', '8', `${options.length}: ${options.map(option => option.trim()).join(', ')}`, options.length === 8)];
        },
      },
    ],
  },
  {
    section: 'Dependentes',
    title: 'Aviso do cadastro de dependentes',
    request: 'Mesmo ícone das modais de aviso (maior no Mobile), segunda frase na linha de baixo e bullet em cada frase.',
    pdfPage: 14,
    shots: ['desktop', 'mobile'].map(viewport => ({
      viewport,
      caption: viewport === 'desktop' ? 'Desktop' : 'Mobile',
      setup: async page => {
        await h.openDependentForm(page);
        await h.scrollIntoCenter(page, '[data-testid="dependent-warning"]');
      },
      focus: ['[data-testid="dependent-warning"]'],
      focusPadding: 50,
      marks: [
        { selector: '[data-testid="dependent-warning"] img', label: 'Ícone de aviso', props: ['size'], expect: { size: viewport === 'mobile' ? '24 × 24' : '18 × 18' } },
        { selector: '[data-testid="dependent-warning"] li', all: true, label: 'Frases com bullet', props: ['list-style-type'] },
      ],
    })),
  },
  {
    section: 'Dependentes',
    title: 'Formulário dos dependentes — bloco roxo como container principal',
    request: 'O bloco roxo tracejado passa a ser o container do formulário (sem o card branco), contínuo até o final; títulos 14px/600; botões com 34px e texto 15,5px; campos na largura do formulário.',
    pdfPage: 15,
    shots: ['desktop', 'mobile'].flatMap(viewport => [
      {
        viewport,
        caption: `${viewport === 'desktop' ? 'Desktop' : 'Mobile'} — topo do formulário`,
        focus: ['.card._dependents-card--editing'],
        setup: async page => {
          await h.openDependentForm(page);
          await h.scrollIntoCenter(page, '._dependents-card--editing ._dependent-form-title');
        },
        marks: [
          { selector: '.card._dependents-card--editing', label: 'Container roxo', props: ['border-top-style', 'border-top-color', 'background-color'], expect: { 'border-top-style': 'dashed', 'border-top-color': '#7367F0', 'background-color': '#F9F8FF' } },
          { selector: '._dependent-form-title', nth: 0, label: 'Título "Novo Dependente"', props: ['font-size', 'font-weight'], expect: { 'font-size': '14px', 'font-weight': '600' } },
          { selector: '[data-testid="dependent-form"] input[placeholder="Nome completo"]', label: 'Campo', props: ['size'] },
        ],
        checks: async page => {
          const ratio = await page.evaluate(() => {
            const form = document.querySelector('[data-testid="dependent-form"]');
            const input = form.querySelector('input[placeholder="Nome completo"]');
            return input.getBoundingClientRect().width / form.getBoundingClientRect().width;
          });
          const formBorder = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="dependent-form"]')).borderTopStyle);
          return [
            check('Campo ocupa a largura do formulário', '> 90%', `${(ratio * 100).toFixed(0)}%`, ratio > 0.9),
            check('Moldura branca interna', 'não existe', formBorder === 'none' ? 'não existe' : `borda ${formBorder}`, formBorder === 'none'),
          ];
        },
      },
      {
        viewport,
        caption: `${viewport === 'desktop' ? 'Desktop' : 'Mobile'} — final do formulário`,
        focus: ['.card._dependents-card--editing'],
        setup: async page => {
          await h.openDependentForm(page);
          await h.scrollIntoCenter(page, '._dependent-action');
        },
        marks: [
          { selector: '._dependent-form-title', nth: 1, label: 'Título "Endereço"', props: ['font-size', 'font-weight'], expect: { 'font-size': '14px', 'font-weight': '600' } },
          { selector: '._dependent-action', all: true, label: 'Botões Cancelar / Confirmar', props: ['height', 'font-size'], expect: { height: '34px', 'font-size': '15.5px' } },
        ],
      },
    ]),
  },
  {
    section: 'Formulários',
    title: 'Validações: obrigatórios, mês/ano, CPF e CEP',
    request: 'Campo inteiro vermelho com "Verifique o mês." / "Verifique o ano."; "CPF inválido! Verifique e tente novamente."; "CEP não encontrado! Verifique e tente novamente."; aviso "Preencha os campos obrigatórios para continuar." com fonte maior e o campo em vermelho.',
    pdfPage: 16,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Campos obrigatórios vazios',
        focus: ['.card._dependents-card--editing'],
        setup: async page => {
          await h.openDependentForm(page);
          await page.getByTestId('dependent-form').getByRole('button', { name: 'Confirmar dependente' }).click();
          await h.scrollIntoCenter(page, '[data-testid="dependent-required-alert"]');
        },
        marks: [
          { selector: '[data-testid="dependent-required-alert"]', label: 'Aviso de obrigatórios', props: ['font-size', 'background-color'] },
          { selector: '[data-testid="dependent-form"] input.is-invalid', all: true, label: 'Campos faltantes', props: ['border-top-color'], expect: { 'border-top-color': '#EA5455' } },
        ],
      },
      {
        viewport: 'desktop',
        caption: 'Mês acima de 12, CPF inválido e CEP inexistente',
        focus: ['.card._dependents-card--editing'],
        setup: async page => {
          await h.openDependentForm(page);
          const form = page.getByTestId('dependent-form');
          await form.getByPlaceholder('DD/MM/AAAA').fill('01/13/2000');
          const cpf = form.getByPlaceholder('000.000.000-00');
          await cpf.fill('111.111.111-11');
          await cpf.blur();
          const cep = form.locator('input[placeholder="00000-000"]');
          await cep.fill('123');
          await cep.blur();
          await h.settle(page, 800);
          await h.scrollIntoCenter(page, '[data-testid="dependent-form"] input[placeholder="000.000.000-00"]');
        },
        marks: [
          { selector: '[data-testid="dependent-form"] *', exactText: 'Verifique o mês.', label: 'Mensagem do mês', props: ['color'] },
          { selector: '[data-testid="dependent-form"] *', exactText: 'CPF inválido! Verifique e tente novamente.', label: 'Mensagem do CPF', props: ['color'] },
          { selector: '[data-testid="dependent-form"] *', exactText: 'CEP não encontrado! Verifique e tente novamente.', label: 'Mensagem do CEP', props: ['color'] },
        ],
      },
      {
        viewport: 'desktop',
        caption: 'Ano à frente do atual',
        setup: async page => {
          await h.openDependentForm(page);
          const date = page.getByTestId('dependent-form').getByPlaceholder('DD/MM/AAAA');
          await date.fill('01/01/2099');
          await date.blur();
          await h.scrollIntoCenter(page, '[data-testid="dependent-form"] input[placeholder="DD/MM/AAAA"]');
        },
        focusPadding: 80,
        focus: ['[data-testid="dependent-form"] input[placeholder="DD/MM/AAAA"]'],
        marks: [
          { selector: '[data-testid="dependent-form"] input[placeholder="DD/MM/AAAA"]', label: 'Campo de data', props: ['border-top-color'], expect: { 'border-top-color': '#EA5455' } },
          { selector: '[data-testid="dependent-form"] *', exactText: 'Verifique o ano.', label: 'Mensagem do ano', props: ['color'] },
        ],
      },
    ],
  },
  {
    section: 'Formulários',
    title: 'Sugestões do e-mail com a mesma fonte do campo',
    request: 'Ao digitar @, as opções aparecem no mesmo tamanho de fonte do campo.',
    pdfPage: 16,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop',
        setup: async page => {
          await h.openDependentForm(page);
          await page.getByPlaceholder('email@exemplo.com').fill('maria@');
          await page.getByText('@gmail.com').first().waitFor();
          await h.scrollIntoCenter(page, 'input[placeholder="email@exemplo.com"]');
        },
        focus: ['input[placeholder="email@exemplo.com"]'],
        focusPadding: 140,
        marks: [
          { selector: 'input[placeholder="email@exemplo.com"]', label: 'Campo de e-mail', props: ['font-size'] },
          { selector: 'div[style*="padding"]', text: '@gmail.com', label: 'Sugestão', props: ['font-size'] },
        ],
        checks: async page => {
          const fonts = await page.evaluate(() => {
            const input = document.querySelector('input[placeholder="email@exemplo.com"]');
            const option = [...document.querySelectorAll('div')].find(element => element.textContent.includes('@gmail.com') && element.style.padding);
            return [getComputedStyle(input).fontSize, getComputedStyle(option).fontSize];
          });
          return [check('Fonte da sugestão = fonte do campo', 'igual', `${fonts[1]} × ${fonts[0]}`, fonts[0] === fonts[1])];
        },
      },
    ],
  },
  {
    section: 'Minha Assinatura',
    title: 'Cards dos dependentes salvos',
    request: 'Nome completo com ellipsis; parentesco na badge roxa com o gênero (Filho / Filha / Filho (a)), CPF mascarado mostrando os 2 últimos dígitos; cadeado com "Alteração somente via suporte".',
    pdfPage: 17,
    shots: ['desktop', 'mobile'].map(viewport => ({
      viewport,
      caption: `${viewport === 'desktop' ? 'Desktop' : 'Mobile'} — Feminino → Filha, Masculino → Irmão, Não-binário → Neto (a)`,
      setup: async page => {
        await h.openFamiliarPlan(page);
        await h.addDependent(page, { name: 'Mariana Oliveira da Silva', kinship: 'Filho (a)', gender: 'Feminino' });
        await h.addDependent(page, { name: 'Pedro Oliveira da Silva', kinship: 'Irmão (a)', gender: 'Masculino' });
        await h.addDependent(page, { name: 'Maria Aparecida da Silva Oliveira Nascimento', kinship: 'Neto (a)', gender: 'Não-binário' });
        await h.scrollIntoCenter(page, '[data-testid="dependent-card"]:nth-of-type(2)');
        await h.scrollIntoCenter(page, '[data-testid="dependent-card"]');
      },
      focus: ['[data-testid="dependent-card"]'],
      focusPadding: viewport === 'mobile' ? 200 : 160,
      marks: [
        { selector: '._dependent-badge', all: true, label: 'Badge de parentesco', props: ['color', 'background-color'], expect: { color: '#7367F0', 'background-color': '#EDE9FF' } },
        { selector: '._dependent-card-name', nth: 2, label: 'Nome longo', props: ['text-overflow'], expect: { 'text-overflow': 'ellipsis' } },
        { selector: '._dependent-card-lock', nth: 0, label: 'Cadeado', props: ['size'] },
      ],
      checks: async page => {
        const cards = (await page.getByTestId('dependent-card').allInnerTexts()).map(text => text.replace(/\s+/g, ' ').trim());
        return [
          check('Card 1 (Feminino, Filho (a))', 'Filha + CPF •••.•••.•••-25', cards[0], cards[0].includes('Filha') && cards[0].includes('•••.•••.•••-25')),
          check('Card 2 (Masculino, Irmão (a))', 'Irmão', cards[1], cards[1].includes('Irmão') && !cards[1].includes('Irmão (a)')),
          check('Card 3 (Não-binário, Neto (a))', 'Neto (a)', cards[2], cards[2].includes('Neto (a)')),
          check('Texto do cadeado', 'Alteração somente via suporte', cards.every(card => card.includes('Alteração somente via suporte')) ? 'em todos os cards' : 'faltando', cards.every(card => card.includes('Alteração somente via suporte'))),
        ];
      },
    })),
  },
  {
    section: 'Barra inferior e Início (Mobile)',
    title: 'Novos ícones do Clube e Suporte e botão Início',
    request: 'Trocar os ícones do Clube e do Suporte, inserir a tela inicial e o botão Início (referência Dribbble), mantendo o mesmo tamanho e espessura dos demais ícones.',
    pdfPage: 18,
    shots: [
      {
        viewport: 'mobile',
        caption: 'Mobile — barra inferior',
        setup: async page => {
          await h.open(page, '/home');
          await page.getByRole('heading', { name: /^Olá, / }).waitFor({ timeout: 30000 });
          await h.settle(page);
        },
        focus: ['._mob-nav'],
        focusPadding: 150,
        marks: [
          { selector: '._mob-nav__item svg', all: true, label: 'Ícones', props: ['size', 'stroke-width'], expect: { size: '24 × 24' } },
          { selector: '._mob-nav__item__label', all: true, label: 'Rótulos', props: ['font-size'], expect: { 'font-size': '12px' }, tooltip: false },
          { selector: '._mob-nav__inicio', label: 'Botão Início (losango)', props: ['size'] },
        ],
      },
      {
        viewport: 'mobile',
        caption: 'Mobile — Início com dados',
        setup: async page => {
          await h.open(page, '/home');
          await page.getByRole('heading', { name: /^Olá, / }).waitFor({ timeout: 30000 });
          await h.settle(page);
        },
        marks: [],
      },
      {
        viewport: 'mobile',
        caption: 'Mobile — Início sem dados',
        setup: async page => {
          await page.addInitScript(() => {
            localStorage.setItem('MOCK_HOME_DATA', JSON.stringify({ appointments: [], referrals: [], history: [] }));
          });
          await h.open(page, '/home');
          await page.getByRole('heading', { name: /^Olá, / }).waitFor({ timeout: 30000 });
          await h.settle(page);
        },
        marks: [],
      },
      {
        viewport: 'desktop',
        caption: 'Desktop — sem barra inferior, menu lateral mantido',
        setup: async page => {
          await h.open(page, '/plantao');
          await h.settle(page);
        },
        marks: [],
        checks: async page => {
          const navVisible = await page.locator('._mob-nav').isVisible().catch(() => false);
          return [check('Barra inferior no Desktop', 'oculta', navVisible ? 'visível' : 'oculta', !navVisible)];
        },
      },
    ],
  },
  {
    section: 'Barra inferior e Início (Mobile)',
    title: 'Plantão 24h com as curvas',
    request: 'Tela do Plantão 24h com as curvas nas barras.',
    pdfPage: 19,
    shots: [
      {
        viewport: 'mobile',
        caption: 'Mobile — Plantão 24h',
        setup: async page => {
          await h.open(page, '/plantao');
          await h.settle(page);
        },
        marks: [],
        checks: async page => {
          const radius = await page.evaluate(() => getComputedStyle(document.querySelector('.app-content'), '::before').borderTopLeftRadius);
          return [check('Curva do topo do conteúdo', 'arredondada', radius, radius !== '0px')];
        },
      },
    ],
  },
  {
    section: 'Minha Assinatura',
    title: 'Card do tipo de plano',
    request: 'Aumentar o texto da descrição (como no checkout), manter título em negrito e preço roxo, e colocar a logo no lugar do wi-fi.',
    pdfPage: 19,
    shots: [
      {
        viewport: 'desktop',
        caption: 'Desktop — Plano Familiar',
        setup: async page => {
          await h.openFamiliarPlan(page);
          await h.scrollIntoCenter(page, '._assinaturas-card');
        },
        focus: ['._assinaturas-card'],
        focusPadding: 60,
        marks: [
          { selector: '._assinaturas-card img', label: 'Logo do plano', props: ['size'] },
          { selector: '._assinaturas-card *', exactText: 'MarshallsMed Familiar', label: 'Título', props: ['font-weight'], expect: { 'font-weight': '700' } },
          { selector: '._assinaturas-card *', exactText: 'Consultas Ilimitadas + [Plantão 24h] + até 3 Dependentes', label: 'Descrição', props: ['font-size'], expect: { 'font-size': '14px' } },
          { selector: '._assinaturas-card *', exactText: 'R$ 89,90/mês', label: 'Preço', props: ['color'], expect: { color: '#7367F0' } },
        ],
      },
    ],
  },
  {
    section: 'Mudar minha senha',
    title: 'Campos iguais aos das outras telas e botões com 34px',
    request: 'Campos arredondados e com a mesma altura dos campos de endereço (Desktop e Mobile); voltar a altura dos botões para 34px.',
    pdfPage: 20,
    shots: [
      ...['desktop', 'mobile'].map(viewport => ({
        viewport,
        caption: viewport === 'desktop' ? 'Desktop — Mudar senha' : 'Mobile — Mudar senha',
        focus: viewport === 'desktop' ? ['.card:has(#current-password)'] : undefined,
        setup: async page => {
          await h.open(page, '/meus-dados');
          const addressHeight = await page.locator('input[placeholder="00000-000"]').evaluate(element => element.getBoundingClientRect().height);
          page.__addressHeight = addressHeight;
          await h.open(page, '/mudar-senha');
        },
        marks: [
          { selector: '#current-password', label: 'Campo de senha', props: ['height'] },
          { selector: '#current-password', label: 'Moldura do campo', props: ['border-radius'], tooltip: false },
          { selector: 'button', exactText: 'Alterar senha', label: 'Botão', props: ['height'], expect: { height: '34px' } },
        ],
        checks: async page => {
          const passwordStyle = await page.locator('#current-password').evaluate(element => ({
            height: element.getBoundingClientRect().height,
            radius: getComputedStyle(element.parentElement).borderRadius,
          }));
          return [
            check('Altura do campo de senha = campo de endereço (Meus dados)', `${page.__addressHeight}px`, `${passwordStyle.height}px`, passwordStyle.height === page.__addressHeight),
            check('Arredondamento do campo', '11px', passwordStyle.radius, passwordStyle.radius === '11px'),
          ];
        },
      })),
      {
        viewport: 'desktop',
        caption: 'Desktop — Canais de contato',
        focus: ['.card:has(a.btn)'],
        focusPadding: 40,
        setup: page => h.open(page, '/canais-de-contato'),
        marks: [
          { selector: 'a', exactText: 'Falar no WhatsApp', label: 'Botão WhatsApp', props: ['height'], expect: { height: '34px' } },
          { selector: 'a', exactText: 'Enviar e-mail', label: 'Botão e-mail', props: ['height'], expect: { height: '34px' } },
        ],
      },
    ],
  },
];

module.exports = { items };
