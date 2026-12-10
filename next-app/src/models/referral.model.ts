import type { Doctor } from '@/models/doctor.model';
import type { PatientSummary } from '@/models/patient-summary.model';
import type { SpecialtySummary } from '@/models/specialty.model';

export type ReferralStatus = 'PENDING' | 'SCHEDULED' | 'FINISHED' | 'UNFINISHED';

export interface Referral {
  uuid: string;
  status: ReferralStatus;
  beneficiary: PatientSummary;
  specialty: SpecialtySummary;
  createdAt: string;
  updatedAt: string;
  urlPath: string | null;
  referredByDoctor?: Doctor;
}
