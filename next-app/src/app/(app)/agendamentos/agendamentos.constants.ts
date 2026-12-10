import type { CSSProperties } from 'react';
import type { FilterSelectOption } from '@/components/features/encaminhamentos/FilterSelect.interface';
import type { TimezoneSelectOption } from '@/components/features/agendamentos/TimezoneSelect.interface';

export const AGENDAMENTOS_INITIAL_STATUS_FILTER: string = 'SCHEDULED';

export const AGENDAMENTOS_STATUS_BADGE_COLORS: Record<string, string> = {
  SCHEDULED: '#00cfe8',
  FINISHED: '#28c76f',
  CANCELED: '#ea5455',
  UNFINISHED: '#82868b',
  PENDING: '#ff9f43',
};

export const AGENDAMENTOS_DEFAULT_STATUS_BADGE_COLOR: string = '#82868b';

export const AGENDAMENTOS_STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { label: 'Todos', value: '', color: '#82868b' },
  { label: 'Agendadas', value: 'SCHEDULED', color: '#00cfe8' },
  { label: 'Pendentes', value: 'PENDING', color: '#ff9f43' },
  { label: 'Canceladas', value: 'CANCELED', color: '#ea5455' },
  { label: 'Não realizadas', value: 'UNFINISHED', color: '#82868b' },
];

export const AGENDAMENTOS_TIMEZONE_OPTIONS: TimezoneSelectOption[] = [
  { label: 'Automático (navegador)', value: '', pais: null },
  { label: 'Brasil — GMT-3', value: 'America/Sao_Paulo', pais: 'BR' },
  { label: 'Angola — GMT+1', value: 'Africa/Luanda', pais: 'AO' },
  { label: 'Portugal — GMT+0/+1', value: 'Europe/Lisbon', pais: 'PT' },
  { label: 'Moçambique — GMT+2', value: 'Africa/Maputo', pais: 'MZ' },
  { label: 'Nova York — GMT-5/-4', value: 'America/New_York', pais: 'US' },
];

export const AGENDAMENTOS_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Consulta agendada',
  CANCELED: 'Consulta cancelada',
  FINISHED: 'Consulta finalizada',
  UNFINISHED: 'Consulta não realizada',
  PENDING: 'Consulta pendente',
};

export const AGENDAMENTOS_STATUS_DISPLAY_ORDER: string[] = ['SCHEDULED', 'PENDING', 'CANCELED', 'UNFINISHED'];

export const AGENDAMENTOS_ORIGIN_EMERGENCY_LABEL: string = 'Pronto Atendimento';

export const AGENDAMENTOS_ORIGIN_REFERRAL_LABEL: string = 'Encaminhamento';

export const AGENDAMENTOS_ORIGIN_STANDALONE_LABEL: string = 'Consulta avulsa';

export const AGENDAMENTOS_ICON_SIZE_IN_PIXELS: number = 24;

export const AGENDAMENTOS_UNLOCK_MINUTES: number = 15;

export const AGENDAMENTOS_BLOCKED_ENTER_TOOLTIP: string =
  `Este botão será liberado faltando ${AGENDAMENTOS_UNLOCK_MINUTES} minutos para o atendimento ` +
  'e você poderá anexar documentos para avaliação médica caso desejar.';

export const AGENDAMENTOS_ENTER_BUTTON_SIZE = { height: '37px', width: '272.72px' };

export const AGENDAMENTOS_SECONDARY_BUTTON_SIZE = { height: '34px', width: '200px' };

export const AGENDAMENTOS_ENTER_BUTTON_STYLE: CSSProperties = {
  height: AGENDAMENTOS_ENTER_BUTTON_SIZE.height,
  width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
  maxWidth: '100%',
  padding: '0 12px',
};

export const AGENDAMENTOS_SECONDARY_BUTTON_BASE_STYLE: CSSProperties = {
  height: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.height,
  width: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.width,
  maxWidth: '100%',
  padding: '0 12px',
  background: '#fff',
  borderRadius: '6px',
  fontSize: '13px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

export const AGENDAMENTOS_RESCHEDULE_COLOR: string = '#6e6b7b';

export const AGENDAMENTOS_CANCEL_COLOR: string = '#ea5455';

export const AGENDAMENTOS_RESCHEDULE_BUTTON_STYLE: CSSProperties = {
  ...AGENDAMENTOS_SECONDARY_BUTTON_BASE_STYLE,
  border: `1px solid ${AGENDAMENTOS_RESCHEDULE_COLOR}`,
  color: AGENDAMENTOS_RESCHEDULE_COLOR,
};

export const AGENDAMENTOS_CANCEL_BUTTON_STYLE: CSSProperties = {
  ...AGENDAMENTOS_SECONDARY_BUTTON_BASE_STYLE,
  border: `1px solid ${AGENDAMENTOS_CANCEL_COLOR}`,
  color: AGENDAMENTOS_CANCEL_COLOR,
};

export const AGENDAMENTOS_SECONDARY_STACK_STYLE: CSSProperties = {
  width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
  maxWidth: '100%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '8px',
};

export const AGENDAMENTOS_ENTER_GAP: string = '20px';

export const AGENDAMENTOS_COUNTDOWN_FONT_SIZE: string = '14px';

export const AGENDAMENTOS_MINIMUM_RESCHEDULE_MINUTES: number = 48 * 60;

export const AGENDAMENTOS_DEFAULT_FILTER_MIN_WIDTH: string = '200px';

export const AGENDAMENTOS_PENDING_AVULSA_STORAGE_KEY: string = 'pendingAvulsa';

export const AGENDAMENTOS_APPOINTMENT_STORAGE_KEY: string = 'APPOINTMENT';

export const AGENDAMENTOS_CALENDAR_ROUTE: string = '/schedule/calendar';

export const AGENDAMENTOS_APPOINTMENT_ROUTE: string = '/schedule/appointment';

export const AGENDAMENTOS_CONTACT_CHANNELS_ROUTE: string = '/canais-de-contato';

export const AGENDAMENTOS_COUNTDOWN_TICK_INTERVAL_IN_MILLISECONDS: number = 60000;

export const AGENDAMENTOS_TOAST_DURATION_IN_MILLISECONDS: number = 4000;

export const AGENDAMENTOS_DEFAULT_CANCEL_ERROR_MESSAGE: string = 'Erro ao cancelar.';

export const AGENDAMENTOS_CANCEL_WITH_CREDIT_TOAST_MESSAGE: string =
  'Consulta cancelada. Você pode agendar uma nova data sem custo adicional.';

export const AGENDAMENTOS_CANCEL_REMOVED_TOAST_MESSAGE: string =
  'Consulta cancelada. Ela ficará disponível na tela Histórico.';

export const AGENDAMENTOS_DELETE_SUCCESS_TOAST_MESSAGE: string = 'Agendamento deletado com sucesso.';
