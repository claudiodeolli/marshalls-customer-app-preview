import type { StatusSelectOption } from './StatusSelect.interface';

export const STATUS_SELECT_OPTIONS: StatusSelectOption[] = [
  { value: '', label: 'Todos os status', color: '#82868b' },
  { value: 'FINISHED', label: 'Consultas finalizadas', color: '#28c76f' },
  { value: 'PENDING', label: 'Consultas em andamento', color: '#ff9f43' },
  { value: 'SCHEDULED', label: 'Consultas agendadas', color: '#00cfe8' },
  { value: 'CANCELLED', label: 'Consultas canceladas', color: '#ea5455' },
  { value: 'UNFINISHED', label: 'Consultas não realizadas', color: '#82868b' },
];
