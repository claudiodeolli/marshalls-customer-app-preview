import type { AttendanceAttachedDocument, AttendanceAttachmentResult } from './attendanceFlow.interface';

export interface AttachedDocumentCardProps {
  document: AttendanceAttachedDocument;
  onDelete: () => void;
}

export interface AttachmentStepProps {
  patientName: string;
  initialDocument?: AttendanceAttachedDocument | null;
  onBack: () => void;
  onFinish: (result: AttendanceAttachmentResult) => void;
}
