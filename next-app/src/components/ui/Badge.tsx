import type { ReactElement } from 'react';
import type { BadgeProps, StatusBadgeDefinition } from './Badge.interface';

export default function Badge({
  variant = 'primary',
  pill = false,
  children,
  className = '',
}: BadgeProps): ReactElement {
  return <span className={`badge ${pill ? 'badge-pill' : ''} badge-${variant} ${className}`}>{children}</span>;
}

export function statusBadge(status: string): ReactElement {
  const statusDefinitions: Record<string, StatusBadgeDefinition> = {
    paid: { variant: 'light-success', label: 'Pago' },
    pending: { variant: 'light-warning', label: 'Pendente' },
    overdue: { variant: 'light-danger', label: 'Atrasado' },
    sent: { variant: 'light-info', label: 'Enviado' },
    canceled: { variant: 'light-secondary', label: 'Cancelado' },
  };

  const definition = statusDefinitions[status] ?? { variant: 'light-secondary', label: status };

  return (
    <Badge variant={definition.variant} pill>
      {definition.label}
    </Badge>
  );
}
