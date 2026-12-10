import type { AvailabilitySlot } from '@/models/availability-slot.model';
import type { SpecialtyOffer } from '@/models/specialty.model';

export interface PaymentSuccessStepProps {
  avulsaSpecialty?: SpecialtyOffer | null;
  avulsaBooked: boolean;
  selectedDate?: string | null;
  selectedSlot?: AvailabilitySlot | null;
  onViewAppointment: () => void;
  onAgendarAgora: () => void;
  onAgendarDepois: () => void;
}
