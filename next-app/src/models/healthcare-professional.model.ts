import type { SpecialtySummary } from '@/models/specialty.model';

export interface HealthcareProfessional {
  name: string;
  specialties: SpecialtySummary[];
}
