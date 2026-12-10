import type { ReactElement } from 'react';
import type { AlertProps } from './Alert.interface';

export default function Alert({
  variant = 'info',
  show = true,
  children,
  className = '',
}: AlertProps): ReactElement | null {
  if (!show) return null;

  return (
    <div className={`alert alert-${variant} ${className}`} role="alert">
      {children}
    </div>
  );
}
