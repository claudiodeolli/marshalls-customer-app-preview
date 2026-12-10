import type { SpecialtyOffer } from '@/models/specialty.model';

export interface PaymentConfirmModalProps {
  avulsaSpecialty?: SpecialtyOffer | null;
  paymentMethodLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}
