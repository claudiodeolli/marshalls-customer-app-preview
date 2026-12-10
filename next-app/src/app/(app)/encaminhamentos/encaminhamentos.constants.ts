import type { ReferralStatusPresentation } from './encaminhamentos.interface';

export const REFERRAL_STATUS_PRESENTATIONS: Record<string, ReferralStatusPresentation> = {
  PENDING: { label: 'Pendente', color: '#ff9f43', gradient: 'linear-gradient(90deg, #ff9f43, #ffcd94)' },
  SCHEDULED: { label: 'Agendado', color: '#00cfe8', gradient: 'linear-gradient(90deg, #00cfe8, #84e0f0)' },
};

export const DEFAULT_REFERRAL_STATUS_PRESENTATION: ReferralStatusPresentation = {
  color: '#82868b',
  gradient: 'linear-gradient(90deg, #757575, #bdbdbd)',
  label: '',
};

export const REFERRAL_STATUS_ORDER: Record<string, number> = {
  PENDING: 0,
  SCHEDULED: 1,
};

export const INITIAL_REFERRAL_FILTER: string = 'PENDING';

export const UNKNOWN_REFERRAL_STATUS_ORDER: number = 9;

export const REFERRAL_FETCH_ERROR_MESSAGE: string = 'Ocorreu um erro ao acessar os seus encaminhamentos.';
