export interface TypeSelectOption {
  value: string;
  label: string;
  shortLabel: string;
}

export interface TypeSelectProps {
  value: string;
  onChange: (value: string) => void;
}
