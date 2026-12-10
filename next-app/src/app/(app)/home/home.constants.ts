export const HOME_PREVIEW_STORAGE_KEY: string = 'MOCK_HOME_DATA';

export const HOME_BENEFICIARY_ID: string = '00000';

export const HOME_MONTH_ABBREVIATIONS: string[] = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export const HOME_DOCUMENT_LABELS: Record<string, string> = {
  notes: 'Atestado médico',
  medicines: 'Receita médica',
  exam: 'Pedido de exames',
  referral: 'Encaminhamento',
  report: 'Laudo médico',
  medical_report: 'Relatório médico',
};

export const HOME_QUICK_ACCESS_ITEMS = [
  { label: 'Histórico', href: '/historico', iconName: 'clock' },
  { label: 'Meus arquivos', href: '/meus-arquivos', iconName: 'folder' },
  { label: 'Minha assinatura', href: '/minha-conta', iconName: 'card' },
  { label: 'Mudar minha senha', href: '/mudar-senha', iconName: 'lock' },
] as const;

export const HOME_DEFAULT_SPECIALTY_LABEL: string = 'Consulta';

export const HOME_DEFAULT_REFERRAL_LABEL: string = 'Encaminhamento';

export const HOME_DEFAULT_DOCUMENT_LABEL: string = 'Documento';

export const HOME_EMERGENCY_ORIGIN_LABEL: string = 'Pronto Atendimento';

export const HOME_SCHEDULED_ORIGIN_LABEL: string = 'Consulta';

export const HOME_MAXIMUM_RECENT_DOCUMENTS: number = 2;

export const HOME_COPIED_FEEDBACK_DURATION_IN_MILLISECONDS: number = 2000;
