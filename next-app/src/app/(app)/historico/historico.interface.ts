export interface HistoryFilters {
  dateInitial: string;
  dateFinal: string;
  typeFilter: string;
  statusFilter: string;
}

export interface ReferralDetails {
  medico: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ConvertedAppointmentDateTime {
  date: string;
  time: string;
}

export type OpenHistoryDateField = 'initial' | 'final' | null;
