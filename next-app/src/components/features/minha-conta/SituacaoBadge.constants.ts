import type { PaymentStatusStyle } from './SituacaoBadge.interface';

export const PAYMENT_STATUS_STYLES: Record<string, PaymentStatusStyle> = {
  Pago: { background: '#e8f5e9', color: '#2e7d32' },
  Pendente: { background: '#fff8e1', color: '#f57f17' },
  Cancelado: { background: '#fce4ec', color: '#c62828' },
};

export const DEFAULT_PAYMENT_STATUS_STYLE: PaymentStatusStyle = { background: '#eeeeee', color: '#616161' };
