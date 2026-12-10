import type { EmojiIconName } from '@/components/ui/EmojiIcon.constants';
import type { HistoryDocument } from '@/models/history-document.model';

export interface DocumentPresentation {
  icone: EmojiIconName;
  label: string;
}

export interface DocumentsAccordionProps {
  documents: HistoryDocument[];
}
