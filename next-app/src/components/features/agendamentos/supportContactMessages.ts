import type { SupportContactAction } from './SupportContactDialog.interface';

export const SUPPORT_CONTACT_MESSAGES = {
  title: 'Entre em contato com o suporte',
  previousChange: 'Esta consulta já teve uma alteração anterior.',
  rescheduleRequest: 'Para solicitar um novo reagendamento desta consulta, entre em contato com nosso suporte.',
  cancelRequest: 'Para solicitar o cancelamento desta consulta, entre em contato com nosso suporte.',
  analysis: 'Nossa equipe analisará sua solicitação e orientará você sobre as opções disponíveis.',
  backButton: 'Voltar',
  contactButton: 'Falar com o suporte',
};

export const SUPPORT_CONTACT_ACTIONS: { reschedule: SupportContactAction; cancel: SupportContactAction } = {
  reschedule: 'reagendar',
  cancel: 'cancelar',
};
