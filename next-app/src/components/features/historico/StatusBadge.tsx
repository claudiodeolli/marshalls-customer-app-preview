import type { ReactElement } from 'react';
import { DEFAULT_STATUS_BADGE_COLOR, STATUS_BADGE_BY_STATUS } from './StatusBadge.constants';
import type { StatusBadgeProps } from './StatusBadge.interface';

export default function StatusBadge({ status }: StatusBadgeProps): ReactElement {
  const statusBadgeDefinition = STATUS_BADGE_BY_STATUS[status];
  const badgeDefinition = statusBadgeDefinition ?? { label: status, color: DEFAULT_STATUS_BADGE_COLOR };

  return (
    <span
      className="hist-status-badge"
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        border: `1px solid ${badgeDefinition.color}`,
        borderRadius: '20px',
        color: badgeDefinition.color,
        fontSize: '11px',
        fontWeight: 700,
        lineHeight: 1.4,
        background: `${badgeDefinition.color}1f`,
        whiteSpace: 'nowrap',
      }}
    >
      {badgeDefinition.label}
    </span>
  );
}
