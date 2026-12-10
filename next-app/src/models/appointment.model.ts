import type { AppointmentDetail } from '@/models/appointment-detail.model';
import type { AppointmentReferral } from '@/models/appointment-referral.model';
import type { HealthcareProfessional } from '@/models/healthcare-professional.model';
import type { SpecialtySummary } from '@/models/specialty.model';

export type AppointmentStatus = 'SCHEDULED' | 'PENDING' | 'FINISHED' | 'UNFINISHED' | 'CANCELED';

export interface Appointment {
  uuid: string;
  status: AppointmentStatus;
  professional: HealthcareProfessional;
  specialty: SpecialtySummary;
  detail: AppointmentDetail;
  beneficiaryMedicalReferral: AppointmentReferral | null;
  createdAt?: string;
  cancel: boolean;
}
