import type { EvaluationInput } from '@/models/evaluation.model';
import type { HistoryEntry } from '@/models/history-entry.model';

export interface EvaluationModalProps {
  record: HistoryEntry;
  onClose: () => void;
  onSave: (uuid: string, evaluation: EvaluationInput) => void;
}
