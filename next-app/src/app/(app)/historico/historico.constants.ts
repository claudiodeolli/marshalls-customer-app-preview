export const HISTORY_STATUS_DISPLAY_ORDER: string[] = [
  'FINISHED',
  'PENDING',
  'SCHEDULED',
  'CANCELLED',
  'CANCELED',
  'UNFINISHED',
];

export const HISTORY_STATUS_RANK: Record<string, number> = {
  FINISHED: 0,
  PENDING: 1,
  SCHEDULED: 2,
  CANCELLED: 3,
  CANCELED: 3,
  UNFINISHED: 4,
};

export const HISTORY_DEFAULT_TYPE_FILTER: string = 'all';

export const HISTORY_DEFAULT_STATUS_FILTER: string = '';

export const HISTORY_FILTER_STORAGE_KEY: string = 'historico_filter';

export const HISTORY_FETCH_LOAD_ERROR_MESSAGE: string = 'Erro ao carregar histórico.';

export const HISTORY_FETCH_SEARCH_ERROR_MESSAGE: string = 'Erro ao buscar registros.';

export const HISTORY_MOBILE_FILTER_MAX_WIDTH_IN_PIXELS: number = 1200;

export const HISTORY_EMERGENCY_TYPE_LABEL: string = 'Pronto Atendimento';

export const HISTORY_SCHEDULED_TYPE_LABEL: string = 'Agendamento com especialista';

export const HISTORY_UNKNOWN_DATE_LABEL: string = 'Não informado';

export const HISTORY_DAYS_IN_INITIAL_PERIOD: number = 7;

export const HISTORY_REFERRAL_MODAL_EMPTY_MESSAGE: string = 'Não há informações do encaminhamento para esta consulta.';
