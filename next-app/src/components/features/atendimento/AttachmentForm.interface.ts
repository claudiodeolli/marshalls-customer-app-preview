import type { AttendanceAttachedDocument } from './attendanceFlow.interface';

export interface AttachmentFormProps {
  paciente: string;
  onCancel: () => void;
  onSubmit: (document: AttendanceAttachedDocument) => void;
  uploadFieldWidth?: string;
}
