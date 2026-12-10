import type { Doctor } from '@/models/doctor.model';

export interface AppointmentReferral {
  uuid?: string;
  urlPath?: string | null;
  referredByDoctor?: Doctor;
  createdAt?: string;
  updatedAt?: string;
}
