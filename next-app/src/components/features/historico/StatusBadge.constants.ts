import type { StatusBadgeDefinition } from './StatusBadge.interface';

export const STATUS_BADGE_BY_STATUS: Record<string, StatusBadgeDefinition | undefined> = {
  FINISHED: { label: 'Consulta finalizada', color: '#28c76f' },
  PENDING: { label: 'Consulta pendente', color: '#ff9f43' },
  SCHEDULED: { label: 'Consulta agendada', color: '#00cfe8' },
  CANCELLED: { label: 'Consulta cancelada', color: '#ea5455' },
  CANCELED: { label: 'Consulta cancelada', color: '#ea5455' },
  UNFINISHED: { label: 'Consulta não realizada', color: '#82868b' },
};

export const DEFAULT_STATUS_BADGE_COLOR = '#82868b';
