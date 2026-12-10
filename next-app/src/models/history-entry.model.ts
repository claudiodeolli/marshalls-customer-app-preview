import type { AppointmentReferral } from '@/models/appointment-referral.model';
import type { Evaluation } from '@/models/evaluation.model';
import type { HealthcareProfessional } from '@/models/healthcare-professional.model';
import type { HistoryDocument } from '@/models/history-document.model';
import type { PurchaseDetails } from '@/models/purchase-details.model';

export type HistoryEntryType = 'scheduled' | 'emergency';

export type HistoryEntryStatus = 'SCHEDULED' | 'PENDING' | 'FINISHED' | 'UNFINISHED' | 'CANCELED' | 'CANCELLED';

export interface HistoryEntry {
  uuid: string;
  type: HistoryEntryType;
  status: HistoryEntryStatus;
  appointmentBegin: string | null;
  appointmentEnd: string | null;
  professional: HealthcareProfessional;
  beneficiaryMedicalReferral: AppointmentReferral | null;
  purchasedAt?: string | null;
  purchaseDetails?: PurchaseDetails | null;
  documents: HistoryDocument[];
  evaluation?: Evaluation | null;
  createdAt?: string;
  updatedAt?: string;
}
