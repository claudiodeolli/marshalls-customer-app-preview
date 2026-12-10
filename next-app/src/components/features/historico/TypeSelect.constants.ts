import type { TypeSelectOption } from './TypeSelect.interface';

export const TYPE_SELECT_OPTIONS: TypeSelectOption[] = [
  { value: 'all', label: 'Todos', shortLabel: 'Todos' },
  { value: 'scheduled', label: 'Agendamento com especialista', shortLabel: 'Agendamento' },
  { value: 'emergency', label: 'Pronto Atendimento', shortLabel: 'Pronto Atendimento' },
];
