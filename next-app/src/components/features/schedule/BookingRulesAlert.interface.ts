export type BookingRulesOrigin = 'referral' | 'avulsa';

export interface BookingRulesContent {
  title: string;
  paragraphs: string[];
}

export type BookingRulesContentByOrigin = Record<BookingRulesOrigin, BookingRulesContent>;

export interface BookingRulesAlertProps {
  origin: BookingRulesOrigin;
  requireAcknowledgement?: boolean;
  onAcknowledge?: () => void;
}
