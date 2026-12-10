export type HistoryDocumentType = 'notes' | 'medicines' | 'exam' | 'referral' | 'report' | 'medical_report';

export interface HistoryDocument {
  type: HistoryDocumentType;
  url: string;
}
