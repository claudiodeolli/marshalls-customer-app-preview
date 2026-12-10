export const CALENDAR_WEEK_DAY_LABELS: string[] = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const CALENDAR_MONTH_LABELS: string[] = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const ORIGIN_NOTICE_SPACING_IN_PIXELS: number = 16;

export const ORIGIN_NOTICE_LINES = {
  encaminhamento: [
    'Esta consulta é gratuita e está coberta pelo seu encaminhamento médico.',
    'Selecione a data e o horário de sua preferência para confirmar o agendamento.',
  ],
  avulsa: [
    'Você optou por uma consulta avulsa.',
    'Selecione a data e o horário desejados. O pagamento será realizado na próxima etapa.',
  ],
};

export const EXEMPT_SPECIALTY_NAMES: string[] = ['Nutrição', 'Psicologia'];

export const CALENDAR_PENDING_AVULSA_STORAGE_KEY: string = 'pendingAvulsa';

export const CALENDAR_MOCK_HISTORY_STORAGE_KEY: string = 'MOCK_HISTORY';

export const CALENDAR_APPOINTMENTS_ROUTE: string = '/agendamentos';

export const CALENDAR_BOOKING_FALLBACK_ERROR_MESSAGE: string = 'Falha ao executar esta ação.';

export const CALENDAR_DESKTOP_MIN_WIDTH_IN_PIXELS: number = 768;

export const CALENDAR_AVAILABILITY_DAYS_AHEAD: number = 30;

export const CALENDAR_MOCK_SLOT_DELAY_IN_MILLISECONDS: number = 800;

export const CALENDAR_SLOT_SCROLL_DELAY_IN_MILLISECONDS: number = 100;

export const CALENDAR_MOCK_BOOKING_DELAY_IN_MILLISECONDS: number = 1000;

export const CALENDAR_MOCK_BACK_NAVIGATION_DELAY_IN_MILLISECONDS: number = 2000;
