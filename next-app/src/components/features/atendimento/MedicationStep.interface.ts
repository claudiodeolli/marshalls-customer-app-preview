import type { AttendanceFlowOption, MedicationValues } from './attendanceFlow.interface';

export type MedicationView = 'select' | 'describe' | 'review';

export interface MedicationOptionProps {
  option: AttendanceFlowOption;
  isSelected: boolean;
  onSelect: (value: string) => void;
}

export interface MedicationStepProps {
  initialChoice: string;
  initialDescription: string;
  initialView: MedicationView;
  onBack: (draft: MedicationValues) => void;
  onConfirm: (values: MedicationValues) => void;
}
