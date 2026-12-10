import { STORAGE_KEYS, STORAGE_SEED_VERSION, STORAGE_SEED_VERSION_KEY } from '@/constants/storage.constants';
import type { Appointment } from '@/models/appointment.model';
import type { EvaluationInput } from '@/models/evaluation.model';
import type { HistoryEntry } from '@/models/history-entry.model';
import type { Referral } from '@/models/referral.model';

const SEED_REFERRALS: Referral[] = [
  {
    uuid: 'ref-001',
    status: 'PENDING',
    beneficiary: { name: 'João da Silva' },
    specialty: { name: 'Cardiologia' },
    createdAt: '15/05/2025 09:30:00',
    updatedAt: '15/05/2025 09:30:00',
    urlPath: 'https://example.com/docs/encaminhamento-ref-001.pdf',
  },
  {
    uuid: 'ref-002',
    status: 'PENDING',
    beneficiary: { name: 'Carlos Ferreira' },
    specialty: { name: 'Nutrição' },
    createdAt: '22/05/2025 15:40:00',
    updatedAt: '22/05/2025 15:40:00',
    urlPath: 'https://example.com/docs/encaminhamento-ref-002.pdf',
  },
  {
    uuid: 'ref-003',
    status: 'SCHEDULED',
    beneficiary: { name: 'Maria Oliveira' },
    specialty: { name: 'Ortopedia' },
    createdAt: '10/05/2025 14:20:00',
    updatedAt: '20/05/2025 11:45:00',
    urlPath: 'https://example.com/docs/encaminhamento-003.pdf',
  },
  {
    uuid: 'ref-004',
    status: 'FINISHED',
    beneficiary: { name: 'Pedro Costa' },
    specialty: { name: 'Neurologia' },
    createdAt: '01/04/2025 10:00:00',
    updatedAt: '20/04/2025 16:30:00',
    urlPath: 'https://example.com/docs/encaminhamento-004.pdf',
  },
  {
    uuid: 'ref-005',
    status: 'UNFINISHED',
    beneficiary: { name: 'Ana Santos' },
    specialty: { name: 'Dermatologia' },
    createdAt: '25/03/2025 08:15:00',
    updatedAt: '01/04/2025 12:00:00',
    urlPath: null,
  },
];

const SEED_APPOINTMENTS: Appointment[] = [
  {
    uuid: 'apt-001',
    status: 'SCHEDULED',
    professional: { name: 'Carlos Mendes', specialties: [{ name: 'Cardiologia' }] },
    specialty: { name: 'Cardiologia' },
    detail: { date: '28/05/2026', from: '10:00' },
    beneficiaryMedicalReferral: { createdAt: '15/05/2026' },
    cancel: true,
  },
  {
    uuid: 'apt-002',
    status: 'SCHEDULED',
    professional: { name: 'Ana Beatriz Lima', specialties: [{ name: 'Nutrição' }] },
    specialty: { name: 'Nutrição' },
    detail: { date: '02/06/2026', from: '14:00' },
    beneficiaryMedicalReferral: null,
    cancel: false,
  },
  {
    uuid: 'apt-003',
    status: 'FINISHED',
    professional: { name: 'Roberto Silva', specialties: [{ name: 'Ortopedia' }] },
    specialty: { name: 'Ortopedia' },
    detail: { date: '10/05/2026', from: '09:00' },
    beneficiaryMedicalReferral: { createdAt: '01/05/2026' },
    cancel: false,
  },
  {
    uuid: 'apt-004',
    status: 'CANCELED',
    professional: { name: 'Fernanda Rocha', specialties: [{ name: 'Dermatologia' }] },
    specialty: { name: 'Dermatologia' },
    detail: { date: '05/05/2026', from: '11:00' },
    beneficiaryMedicalReferral: null,
    cancel: false,
  },
  {
    uuid: 'apt-005',
    status: 'UNFINISHED',
    professional: { name: 'Paulo Salave', specialties: [{ name: 'Neurologia' }] },
    specialty: { name: 'Neurologia' },
    detail: { date: '01/05/2026', from: '15:00' },
    beneficiaryMedicalReferral: { createdAt: '20/04/2026' },
    cancel: false,
  },
];

const SEED_HISTORY: HistoryEntry[] = [
  {
    uuid: 'hist-001',
    type: 'scheduled',
    status: 'FINISHED',
    appointmentBegin: '15/05/2026 09:00',
    appointmentEnd: '15/05/2026 09:32',
    professional: { name: 'Carlos Mendes', specialties: [{ name: 'Cardiologia' }] },
    beneficiaryMedicalReferral: { urlPath: 'https://example.com/docs/referral-001.pdf' },
    documents: [
      { type: 'report', url: 'https://example.com/docs/report-001.pdf' },
      { type: 'exam', url: 'https://example.com/docs/exam-001.pdf' },
    ],
  },
  {
    uuid: 'hist-002',
    type: 'emergency',
    status: 'FINISHED',
    appointmentBegin: '10/05/2026 14:10',
    appointmentEnd: '10/05/2026 14:28',
    professional: { name: 'Ana Beatriz Lima', specialties: [{ name: 'Clínica Geral' }] },
    beneficiaryMedicalReferral: null,
    documents: [
      { type: 'notes', url: 'https://example.com/docs/atestado-002.pdf' },
      { type: 'medicines', url: 'https://example.com/docs/receita-002.pdf' },
    ],
  },
  {
    uuid: 'hist-003',
    type: 'scheduled',
    status: 'UNFINISHED',
    appointmentBegin: '05/05/2026 10:00',
    appointmentEnd: null,
    professional: { name: 'Roberto Silva', specialties: [{ name: 'Ortopedia' }] },
    beneficiaryMedicalReferral: null,
    documents: [],
  },
  {
    uuid: 'hist-004',
    type: 'emergency',
    status: 'CANCELLED',
    appointmentBegin: '01/05/2026 16:00',
    appointmentEnd: null,
    professional: { name: 'Fernanda Rocha', specialties: [{ name: 'Dermatologia' }] },
    beneficiaryMedicalReferral: null,
    documents: [],
  },
  {
    uuid: 'hist-005',
    type: 'scheduled',
    status: 'FINISHED',
    appointmentBegin: '20/04/2026 11:00',
    appointmentEnd: '20/04/2026 11:45',
    professional: { name: 'Paulo Salave', specialties: [{ name: 'Neurologia' }] },
    beneficiaryMedicalReferral: { urlPath: 'https://example.com/docs/referral-005.pdf' },
    documents: [{ type: 'referral', url: 'https://example.com/docs/ref-doc-005.pdf' }],
  },
];

function clearOutdatedSeed(): void {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem(STORAGE_SEED_VERSION_KEY) === STORAGE_SEED_VERSION) return;

  for (const storageKey of Object.values(STORAGE_KEYS)) localStorage.removeItem(storageKey);

  localStorage.setItem(STORAGE_SEED_VERSION_KEY, STORAGE_SEED_VERSION);
}

clearOutdatedSeed();

function readStoredList<Item>(storageKey: string, seed: Item[]): Item[] {
  if (typeof window === 'undefined') return seed;

  try {
    const rawValue = localStorage.getItem(storageKey);

    if (rawValue !== null) {
      const parsedValue: unknown = JSON.parse(rawValue);

      if (Array.isArray(parsedValue)) return parsedValue as Item[];
    }

    localStorage.setItem(storageKey, JSON.stringify(seed));

    return seed;
  } catch {
    return seed;
  }
}

function persistList<Item>(storageKey: string, data: Item[]): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    return;
  }
}

function createCurrentTimestamp(): string {
  return new Date()
    .toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    .replace(',', '');
}

export function getReferrals(): Referral[] {
  return readStoredList(STORAGE_KEYS.referrals, SEED_REFERRALS);
}

export function saveReferrals(data: Referral[]): void {
  persistList(STORAGE_KEYS.referrals, data);
}

export function updateReferral(uuid: string, patch: Partial<Referral>): Referral[] {
  const updatedAt = createCurrentTimestamp();
  const referrals = getReferrals().map((referral) =>
    referral.uuid === uuid ? { ...referral, ...patch, updatedAt } : referral,
  );

  saveReferrals(referrals);

  return referrals;
}

export function getAppointments(): Appointment[] {
  return readStoredList(STORAGE_KEYS.appointments, SEED_APPOINTMENTS);
}

export function saveAppointments(data: Appointment[]): void {
  persistList(STORAGE_KEYS.appointments, data);
}

export function addAppointment(appointment: Appointment): Appointment[] {
  const appointments = [appointment, ...getAppointments()];

  saveAppointments(appointments);

  return appointments;
}

export function updateAppointment(uuid: string, patch: Partial<Appointment>): Appointment[] {
  const appointments = getAppointments().map((appointment) =>
    appointment.uuid === uuid ? { ...appointment, ...patch } : appointment,
  );

  saveAppointments(appointments);

  return appointments;
}

export function getHistory(): HistoryEntry[] {
  return readStoredList(STORAGE_KEYS.history, SEED_HISTORY);
}

export function saveEvaluation(uuid: string, evaluationInput: EvaluationInput): HistoryEntry[] {
  const historyEntries = getHistory().map((entry) =>
    entry.uuid === uuid ? { ...entry, evaluation: { ...evaluationInput, createdAt: new Date().toISOString() } } : entry,
  );

  persistList(STORAGE_KEYS.history, historyEntries);

  return historyEntries;
}
