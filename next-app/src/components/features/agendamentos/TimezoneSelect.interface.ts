import type { CSSProperties } from 'react';

export interface TimezoneSelectOption {
  label: string;
  value: string;
  pais?: string | null;
}

export interface TimezoneSelectProps {
  options: TimezoneSelectOption[];
  value: string;
  onChange: (value: string) => void;
  style?: CSSProperties;
}

export interface TimezoneOptionContentProps {
  option: TimezoneSelectOption;
}
