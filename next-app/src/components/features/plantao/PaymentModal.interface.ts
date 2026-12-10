import type { SpecialtySummary } from '@/models/specialty.model';

export interface PaymentResult {
  approveAdditionalPayment: boolean;
  rdpayTransactionUuid: string;
}

export interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (result: PaymentResult) => void;
  alertMessage?: string;
  price?: number;
  specialty?: SpecialtySummary | null;
}
