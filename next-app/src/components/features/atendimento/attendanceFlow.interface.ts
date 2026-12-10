export interface AttendanceFlowOption {
  value: string;
  label: string;
}

export interface AnamneseValues {
  symptoms: string[];
  otherSymptomDescription: string;
}

export interface MedicationValues {
  choice: string;
  description: string;
}

export interface AttendanceAttachmentFile {
  name: string;
  size: number;
}

export interface AttendanceAttachedDocument {
  id: number;
  titulo: string;
  tipo: string;
  paciente: string;
  arquivo: AttendanceAttachmentFile;
  dataEnvio: string;
}

export interface AttendanceAttachmentResult {
  attachment: AttendanceAttachedDocument | null;
}

export interface CompletedAttendanceFlow {
  anamnese: AnamneseValues;
  medication: MedicationValues;
  attachment: AttendanceAttachedDocument | null;
}

export type AttendanceStepState = 'completed' | 'current' | 'upcoming';
