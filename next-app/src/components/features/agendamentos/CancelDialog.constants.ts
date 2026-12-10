export const MINIMUM_MINUTES_TO_KEEP_REFERRAL = 48 * 60;

export const REFERRAL_CANCELLATION_WITH_ENOUGH_NOTICE_WARNINGS: string[] = [
  'Ao cancelar esta consulta com mais de **48 horas de antecedência**, você poderá escolher depois uma nova data e horário para essa especialidade, **sem perder o encaminhamento**.',
];

export const REFERRAL_CANCELLATION_WITHOUT_ENOUGH_NOTICE_WARNINGS: string[] = [
  'Esta consulta está a **menos de 48 horas do horário agendado**. Conforme informado antes do agendamento, se optar pelo cancelamento agora, **o encaminhamento utilizado será encerrado e não poderá ser reutilizado**.',
  'Para agendar novamente com essa especialidade, será necessário passar pelo **Plantão 24h** e obter um **novo encaminhamento**, caso ainda haja indicação médica.',
];

export const PAID_CONSULTATION_CANCELLATION_WITHOUT_ENOUGH_NOTICE_WARNINGS: string[] = [
  'Esta consulta está a **menos de 48 horas do horário agendado**. Conforme informado antes da compra, se optar pelo cancelamento agora, **a consulta será considerada utilizada e o valor pago não será reembolsado**.',
  'Para agendar novamente com essa especialidade, **será necessário adquirir uma nova consulta**.',
];

export const PAID_CONSULTATION_CANCELLATION_WITH_ENOUGH_NOTICE_WARNINGS: string[] = [
  'Ao cancelar esta consulta com mais de **48 horas de antecedência**, você poderá escolher depois uma nova data e horário para essa especialidade, **sem custo adicional**.',
];
