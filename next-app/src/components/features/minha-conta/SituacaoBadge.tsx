import type { ReactElement } from 'react';
import { DEFAULT_PAYMENT_STATUS_STYLE, PAYMENT_STATUS_STYLES } from './SituacaoBadge.constants';
import type { PaymentStatusStyle, SituacaoBadgeProps } from './SituacaoBadge.interface';

export default function SituacaoBadge({ s }: SituacaoBadgeProps): ReactElement {
  const statusStyle: PaymentStatusStyle = PAYMENT_STATUS_STYLES[s] ?? DEFAULT_PAYMENT_STATUS_STYLE;

  return (
    <span
      style={{
        background: statusStyle.background,
        color: statusStyle.color,
        fontSize: '11px',
        fontWeight: 700,
        padding: '3px 9px',
        borderRadius: '4px',
        whiteSpace: 'nowrap',
      }}
    >
      {s}
    </span>
  );
}
