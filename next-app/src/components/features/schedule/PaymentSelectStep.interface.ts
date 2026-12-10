import type { ReactNode } from 'react';
import type { SpecialtyOffer } from '@/models/specialty.model';

export interface PaymentOptionCardProps {
  onClick: () => void;
  icon: ReactNode;
  title: string;
  subtitle: string;
}

export interface PaymentSelectStepProps {
  avulsaSpecialty?: SpecialtyOffer | null;
  title?: string;
  onSelectPix: () => void;
  onSelectSaved: () => void;
  onSelectNew: () => void;
  onBack: () => void;
  onCancel: () => void;
  confirmModal?: ReactNode;
}
