export interface StatusSelectOption {
  value: string;
  label: string;
  color: string;
}

export interface StatusSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}
