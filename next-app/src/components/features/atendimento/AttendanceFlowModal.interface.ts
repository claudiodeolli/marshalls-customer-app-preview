import type {
  AnamneseValues,
  AttendanceAttachmentResult,
  CompletedAttendanceFlow,
  MedicationValues,
} from './attendanceFlow.interface';

export interface AttendanceFlowModalProps {
  onClose: () => void;
  onFinish: (completedFlow: CompletedAttendanceFlow) => void;
  paciente?: string;
  headerTitle?: string;
}
