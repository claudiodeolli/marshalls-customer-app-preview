import type { AvailabilitySlot } from '@/models/availability-slot.model';
import type { SpecialtyOffer } from '@/models/specialty.model';

export type CalendarPaymentStep = 'select' | 'pix' | 'card-new' | 'success';

export interface ConfirmedAppointment {
  date: string;
  time: string;
  slot: AvailabilitySlot;
}

export interface CalendarStageSnapshot {
  referralId: string;
  specialtyLocked: boolean;
  lockedSpecialtyUuid: string | null;
  selectedSpecialty: SpecialtyOffer | null;
  showPrices: boolean;
  paymentStep: CalendarPaymentStep | null;
  selectedDate: string | null;
  selectedSlot: AvailabilitySlot | null;
}

export interface UserSubscriptionPlan {
  paymentType?: string;
}
