import type { AvailabilitySlot } from '@/models/availability-slot.model';
import type { SpecialtySummary } from '@/models/specialty.model';

export interface BookingSuccessScreenProps {
  selectedSpecialty?: SpecialtySummary | null;
  selectedDate?: string | null;
  selectedSlot?: AvailabilitySlot | null;
  confirmedTime?: string | null;
  onViewAppointments: () => void;
}
