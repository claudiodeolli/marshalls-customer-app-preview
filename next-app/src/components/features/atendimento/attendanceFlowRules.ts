import { OTHER_SYMPTOM_VALUE, SYMPTOM_OPTIONS, SYMPTOM_SHORTCUT_OPTIONS } from './attendanceFlowConstants';

const ALL_SHORTCUT_VALUES: string[] = SYMPTOM_SHORTCUT_OPTIONS.map((option) => option.value);

export function isShortcutSymptom(value: string): boolean {
  return ALL_SHORTCUT_VALUES.includes(value);
}

export function toggleSymptomSelection(selectedValues: string[], toggledValue: string): string[] {
  if (isShortcutSymptom(toggledValue)) {
    return selectedValues.includes(toggledValue) ? [] : [toggledValue];
  }

  const valuesWithoutShortcut = selectedValues.filter((value) => !isShortcutSymptom(value));

  if (valuesWithoutShortcut.includes(toggledValue)) {
    return valuesWithoutShortcut.filter((value) => value !== toggledValue);
  }

  return [...valuesWithoutShortcut, toggledValue];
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
