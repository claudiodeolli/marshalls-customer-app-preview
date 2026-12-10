import type { Appointment } from '@/models/appointment.model';
import type { HistoryEntry } from '@/models/history-entry.model';
import type { Referral } from '@/models/referral.model';

export interface UpcomingAppointmentSummary {
  especialidade: string;
  profissional: string;
  data: string;
  hora: string;
}

export interface PendingReferralSummary {
  uuid: string;
  especialidade: string;
}

export interface RecentDocumentSummary {
  chave: string;
  nome: string;
  origem: string;
  data: string;
  url: string;
}

export interface HomePageData {
  proxima: UpcomingAppointmentSummary | null;
  encaminhamento: PendingReferralSummary | null;
  documentos: RecentDocumentSummary[];
}

export interface HomePageDataOverride {
  appointments?: Appointment[];
  referrals?: Referral[];
  history?: HistoryEntry[];
}
