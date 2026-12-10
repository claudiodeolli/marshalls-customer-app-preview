import type { SpecialtyOffer } from '@/models/specialty.model';

export type PaymentPixState = 'waiting' | 'received';

export interface PaymentPixStepProps {
  avulsaSpecialty?: SpecialtyOffer | null;
  onConfirmPayment: () => void;
  onBack: () => void;
}
