import type { BookingRulesContentByOrigin } from './BookingRulesAlert.interface';

export const BOOKING_RULES_CONTENT_BY_ORIGIN: BookingRulesContentByOrigin = {
  referral: {
    title: 'Importante!',
    paragraphs: [
      'Nesta modalidade, as **consultas** podem ser **reagendadas ou** **canceladas até 48 horas** **antes do horário agendado, sem perder o Encaminhamento.**',
      'Se cancelar **fora do prazo** ou não comparecer ao atendimento, **a consulta será considerada utilizada.**',
    ],
  },
  avulsa: {
    title: 'Importante!',
    paragraphs: [
      'As **Consultas Avulsas** podem ser **reagendadas ou canceladas até 48 horas antes do** **horário agendado, sem perder a consulta adquirida.**',
      'Se cancelar **fora do prazo** ou não comparecer ao atendimento, **a consulta será considerada utilizada.**',
    ],
  },
};

export const BOOKING_RULES_RECOMMENDATION =
  '**Recomendação:** Escolha uma data e horário em que **realmente tenha disponibilidade** para realizar a consulta, especialmente se o atendimento ocorrer nas próximas **48 horas**.';
