import type { DocumentPresentation } from './DocumentsAccordion.interface';

export const DOCUMENT_PRESENTATIONS_BY_TYPE: Record<string, DocumentPresentation | undefined> = {
  notes: { icone: 'prancheta', label: 'Atestado médico' },
  medicines: { icone: 'comprimido', label: 'Receita médica' },
  exam: { icone: 'microscopio', label: 'Solicitação de exames' },
  referral: { icone: 'clipe', label: 'Encaminhamento' },
  report: { icone: 'bloco', label: 'Laudo médico' },
  medical_report: { icone: 'documento', label: 'Relatório médico' },
};

export const DEFAULT_DOCUMENT_PRESENTATION: DocumentPresentation = {
  icone: 'documento',
  label: 'Documento',
};
