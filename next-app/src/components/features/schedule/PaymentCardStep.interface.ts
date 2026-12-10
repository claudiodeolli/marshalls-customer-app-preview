import type { Dispatch, ReactNode, SetStateAction } from 'react';

export interface PaymentCardForm {
  number: string;
  name: string;
  expiry: string;
  cvv: string;
}

export interface SavedAppContentStyles {
  paddingBottom: string;
  paddingBottomPriority: string;
  transitionDuration: string;
  transitionDurationPriority: string;
}

export interface PaymentCardStepProps {
  cardForm: PaymentCardForm;
  setCardForm: Dispatch<SetStateAction<PaymentCardForm>>;
  onConfirmPayment: () => void;
  onBack: () => void;
  confirmModal?: ReactNode;
}
