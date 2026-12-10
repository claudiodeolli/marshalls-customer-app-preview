export interface HistoryDateFieldProps {
  value: string;
  onChange: (isoDate: string) => void;
  label: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export interface CalendarCell {
  isoDate: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}
