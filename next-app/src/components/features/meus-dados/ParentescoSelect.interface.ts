export interface ParentescoSelectProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  isInvalid?: boolean;
}
