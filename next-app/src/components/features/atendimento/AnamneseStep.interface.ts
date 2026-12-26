import type { AnamneseValues, AttendanceFlowOption } from './attendanceFlow.interface';

export type AnamneseView = 'select' | 'describe' | 'review';

export interface SymptomOptionProps {
  option: AttendanceFlowOption;
  isSelected: boolean;
  onToggle: (value: string) => void;
}

export interface AnamneseStepProps {
  initialSymptoms: string[];
  initialDescription: string;
  initialView: AnamneseView;
  onConfirm: (values: AnamneseValues) => void;
}
