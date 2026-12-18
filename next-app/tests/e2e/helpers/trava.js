// Shared by the lock specs (trava-*.spec.js): the client's screens, how to open
// each modal or state, and the style collector.
const { expect } = require('@playwright/test');
const { esperarCarregamento } = require('./esperarCarregamento');

// Mock data is relative to "now": fixing the clock keeps every date, countdown
// and card stage identical between runs.
const FIXED_NOW = new Date('2026-12-12T10:00:00-03:00');
const SCREENSHOT_OPTIONS = { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.002 };

const VIEWPORTS = {
  mobile: { viewport: { width: 390, height: 844 } },
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
};

// Every screen the client reaches from the side menu, the bottom bar or the
// account pages. The routes left in src/app from the template (impostos,
// empresas, nfse...) are not part of the client's app.
const CLIENT_SCREENS = [
  '/plantao',
  '/home',
  '/historico',
  '/agendamentos',
  '/encaminhamentos',
  '/meus-dados',
  '/meus-arquivos',
  '/meu-clube',
  '/minha-conta',
  '/mudar-senha',
  '/canais-de-contato',
  '/encerrar-conta',
  '/schedule/calendar',
];

async function openStableScreen(page, route) {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.goto(route);
  await esperarCarregamento(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

function appointmentCard(page, doctorName) {
  return page.locator('.card', { hasText: doctorName }).filter({ visible: true }).first();
}

async function openAppointmentModal(page, doctorName, buttonName) {
  await openStableScreen(page, '/agendamentos');
  await appointmentCard(page, doctorName).getByRole('button', { name: buttonName, exact: true }).first().click();
  await settle(page);
}

async function dismissRulesAlert(page) {
  const understood = page.getByRole('button', { name: 'Entendi' });
  await understood
    .first()
    .waitFor({ state: 'visible', timeout: 2500 })
    .catch(() => {});
  if (await understood.count()) await understood.first().click();
}

async function openAttendanceFlow(page) {
  await openStableScreen(page, '/agendamentos');
  await appointmentCard(page, 'Marina Costa').getByRole('button', { name: 'Entrar no atendimento' }).first().click();
  await page.getByTestId('teleconsulta-start-button').click({ timeout: 20000 });
  await expect(page.getByTestId('anamnese-select')).toBeVisible({ timeout: 15000 });
}

// Each state: a name for the files and the steps that reach it from scratch.
const CLIENT_STATES = [
  {
    name: 'reagendar-confirmacao',
    open: (page) => openAppointmentModal(page, 'Renata Alves', 'Reagendar'),
  },
  {
    name: 'reagendar-nova-data',
    open: async (page) => {
      await openAppointmentModal(page, 'Renata Alves', 'Reagendar');
      await page.getByRole('button', { name: 'Reagendar consulta' }).click();
      await settle(page);
    },
  },
  { name: 'cancelar-encaminhamento-no-prazo', open: (page) => openAppointmentModal(page, 'Renata Alves', 'Cancelar') },
  {
    name: 'cancelar-encaminhamento-fora-do-prazo',
    open: (page) => openAppointmentModal(page, 'Sofia Marques', 'Cancelar'),
  },
  { name: 'cancelar-avulsa-no-prazo', open: (page) => openAppointmentModal(page, 'Gustavo Pinto', 'Cancelar') },
  { name: 'cancelar-avulsa-fora-do-prazo', open: (page) => openAppointmentModal(page, 'Camila Ferraz', 'Cancelar') },
  {
    name: 'fuso-horario-ajuda',
    open: async (page) => {
      await openStableScreen(page, '/agendamentos');
      await page.locator('._agend-tz-help').filter({ visible: true }).first().click();
      await settle(page);
    },
  },
  {
    name: 'selecionar-encaminhamento',
    open: async (page) => {
      await openStableScreen(page, '/schedule/calendar');
      await page.getByText('Ortopedia', { exact: true }).first().click();
      await expect(page.getByRole('button', { name: 'Adquirir consulta avulsa' })).toBeVisible();
      await settle(page);
    },
  },
  {
    name: 'escolher-agora-ou-depois',
    open: async (page) => {
      await openStableScreen(page, '/schedule/calendar');
      await page.getByText('Nutrição', { exact: true }).first().click();
      await page.getByRole('button', { name: 'Adquirir consulta avulsa' }).click();
      await dismissRulesAlert(page);
      await page.getByText('Nutrição', { exact: true }).first().click();
      await expect(page.getByRole('button', { name: 'Escolher agora' })).toBeVisible();
      await settle(page);
    },
  },
  {
    name: 'pagamento-escolha',
    open: async (page) => {
      await openStableScreen(page, '/schedule/calendar');
      await page.getByText('Nutrição', { exact: true }).first().click();
      await page.getByRole('button', { name: 'Adquirir consulta avulsa' }).click();
      await dismissRulesAlert(page);
      await page.getByText('Nutrição', { exact: true }).first().click();
      await page.getByRole('button', { name: /Escolher depois/ }).click();
      await dismissRulesAlert(page);
      await settle(page);
    },
  },
  {
    name: 'teleconsulta',
    open: async (page) => {
      await openStableScreen(page, '/agendamentos');
      await appointmentCard(page, 'Marina Costa')
        .getByRole('button', { name: 'Entrar no atendimento' })
        .first()
        .click();
      await expect(page.getByTestId('teleconsulta-start-button')).toBeVisible({ timeout: 20000 });
      await settle(page);
    },
  },
  {
    name: 'atendimento-sintomas',
    open: async (page) => {
      await openAttendanceFlow(page);
      await settle(page);
    },
  },
  {
    name: 'atendimento-sintomas-revisao',
    open: async (page) => {
      await openAttendanceFlow(page);
      await page.getByTestId('anamnese-symptom-option').first().click();
      await page.getByTestId('anamnese-advance').click();
      await expect(page.getByTestId('anamnese-review')).toBeVisible();
      await settle(page);
    },
  },
  {
    name: 'atendimento-medicamentos',
    open: async (page) => {
      await openAttendanceFlow(page);
      await page.getByTestId('anamnese-symptom-option').first().click();
      await page.getByTestId('anamnese-advance').click();
      await page.getByTestId('anamnese-confirm').click();
      await expect(page.getByTestId('medication-select')).toBeVisible();
      await settle(page);
    },
  },
  {
    // P-261217-W06: the "Sair" menu stays above the line under the header.
    name: 'avatar-aberto',
    open: async (page) => {
      await openStableScreen(page, '/plantao');
      await page.locator('.nav-item-user-btn').click();
      await expect(page.locator('[data-user-dd]')).toBeVisible();
      await settle(page);
    },
  },
];

const MOBILE_ONLY_STATES = [
  {
    name: 'menu-lateral-aberto',
    open: async (page) => {
      await openStableScreen(page, '/plantao');
      await page.locator('.menu-toggle').filter({ visible: true }).first().click();
      await settle(page);
    },
  },
];

// The elements whose look the client has approved one by one.
const STYLED_ELEMENTS =
  'button, a.btn, [role="button"], input, select, textarea, .card, .badge, h1, h2, h3, h4, h5, h6, ' +
  '._modal-portal > div > div, .modal-content, .header-navbar, ._mob-nav__surface, ._mob-nav__inicio, ' +
  '._mob-nav__item, [data-user-dd]';

// The icons the client chose one by one. A swapped icon changes too few pixels
// for the photo comparison to notice, so their drawing is recorded as well.
const APPROVED_ICONS = '.main-menu svg, ._mob-nav svg, ._bc-custom, .header-navbar svg';

const STYLE_PROPERTIES = [
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderTopWidth',
  'borderTopColor',
  'borderBottomWidth',
  'borderBottomColor',
  'backgroundColor',
  'backgroundImage',
  'color',
  'boxShadow',
  'opacity',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'textTransform',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
];

// Reads the computed look of every visible approved element, in page order.
// Text is kept short only to tell the elements apart in the diff.
async function collectStyles(page) {
  const entries = await page.evaluate(
    ({ selector, properties }) => {
      const describe = (element) => {
        const classes = [...element.classList].slice(0, 3).join('.');
        const text = (element.getAttribute('aria-label') || element.textContent || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 30);
        return `${element.tagName.toLowerCase()}${classes ? `.${classes}` : ''}${text ? ` "${text}"` : ''}`;
      };
      return [...document.querySelectorAll(selector)]
        .filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden')
        .map((element) => {
          const computed = getComputedStyle(element);
          const box = element.getBoundingClientRect();
          const style = Object.fromEntries(properties.map((property) => [property, computed[property].slice(0, 160)]));
          const isControl =
            /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(element.tagName) || element.classList.contains('btn');
          if (isControl) style.height = `${Math.round(box.height)}px`;
          return { element: describe(element), ...style };
        });
    },
    { selector: STYLED_ELEMENTS, properties: STYLE_PROPERTIES },
  );
  const icons = await page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)]
        .filter((icon) => icon.getClientRects().length > 0)
        .map((icon) => ({
          icon: (icon.closest('a, button, li')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30),
          strokeWidth: icon.getAttribute('stroke-width'),
          drawing: icon.innerHTML.replace(/\s+/g, ' ').trim().slice(0, 400),
        })),
    APPROVED_ICONS,
  );
  entries.push(...icons);
  return `${JSON.stringify(entries, null, 1)}\n`;
}

function fileName(viewportName, route) {
  return `${viewportName}${route.replace(/[/?=&]/g, '-')}`;
}

module.exports = {
  CLIENT_SCREENS,
  CLIENT_STATES,
  MOBILE_ONLY_STATES,
  SCREENSHOT_OPTIONS,
  VIEWPORTS,
  collectStyles,
  fileName,
  openStableScreen,
};
