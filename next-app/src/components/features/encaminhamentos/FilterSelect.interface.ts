export interface FilterSelectOption {
  label: string;
  value: string;
  color: string;
}

export interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
}
