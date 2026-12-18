import type { ReactNode } from 'react';

export interface SlotChoiceModalProps {
  show: boolean;
  onClose: () => void;
  onAgendarAgora: () => void;
  onAgendarDepois: () => void;
  mensagem?: ReactNode;
  rotuloPrimario?: string;
  rotuloSecundario?: ReactNode;
  testId?: string;
}
