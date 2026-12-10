import type { RescheduleContentByOrigin } from './RescheduleDialog.interface';

export const RESCHEDULE_CONTENT_BY_ORIGIN: RescheduleContentByOrigin = {
  referral: {
    rule: '48 horas antes do horário agendado, sem perder o Encaminhamento',
  },
  avulsa: {
    rule: '48 horas antes do horário agendado, sem perder a consulta adquirida',
  },
};
