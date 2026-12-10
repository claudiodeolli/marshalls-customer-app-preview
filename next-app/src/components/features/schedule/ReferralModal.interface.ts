import type { Referral } from '@/models/referral.model';

export interface ReferralModalProps {
  open: boolean;
  loadingReferrals: boolean;
  pendingReferrals: Referral[];
  referralId: string | null;
  onClose: () => void;
  onAvulsa: () => void;
  onSelectReferral: (referral: Referral) => void;
  onConfirm: () => void;
}
