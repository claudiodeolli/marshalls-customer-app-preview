import {
  MEDICATION_VALUES,
  OTHER_SYMPTOM_VALUE,
  SYMPTOM_OPTIONS,
  SYMPTOM_SHORTCUT_OPTIONS,
} from './attendanceFlowConstants';
import type { AnamneseView } from './AnamneseStep.interface';
import type { MedicationView } from './MedicationStep.interface';

const ALL_SHORTCUT_VALUES: string[] = SYMPTOM_SHORTCUT_OPTIONS.map((option) => option.value);

export function isShortcutSymptom(value: string): boolean {
  return ALL_SHORTCUT_VALUES.includes(value);
}

function isExclusiveSymptom(value: string): boolean {
  return value === OTHER_SYMPTOM_VALUE || isShortcutSymptom(value);
}

export function toggleSymptomSelection(selectedValues: string[], toggledValue: string): string[] {
  if (selectedValues.includes(toggledValue)) {
    return selectedValues.filter((value) => value !== toggledValue);
  }

  if (isExclusiveSymptom(toggledValue)) {
    return [toggledValue];
  }

  return [...selectedValues.filter((value) => !isExclusiveSymptom(value)), toggledValue];
}

export function getLastAnamneseView(selectedSymptoms: string[]): AnamneseView {
  return selectedSymptoms.some(isShortcutSymptom) ? 'select' : 'review';
}

export function getLastMedicationView(choice: string): MedicationView {
  return choice === MEDICATION_VALUES.PREFER_TO_INFORM ? 'select' : 'review';
}

export function getSymptomLabel(value: string): string {
  const option = [...SYMPTOM_OPTIONS, ...SYMPTOM_SHORTCUT_OPTIONS].find((item) => item.value === value);
  return option?.label ?? value;
}

export function buildSymptomReviewItems(selectedValues: string[], otherSymptomDescription: string): string[] {
  const items = selectedValues.filter((value) => value !== OTHER_SYMPTOM_VALUE).map(getSymptomLabel);

  const trimmedDescription = otherSymptomDescription.trim();

  if (selectedValues.includes(OTHER_SYMPTOM_VALUE) && trimmedDescription) {
    items.push(trimmedDescription);
  }

  return items;
}
