import type { ReactElement } from 'react';
import type { ToastProps } from './Toast.interface';

export default function Toast({ message, type, visible }: ToastProps): ReactElement | null {
  if (!visible) return null;

  const variantClassName = type === 'success' ? 'alert-success' : 'alert-danger';

  return (
    <div
      className={`alert ${variantClassName} mb-0`}
      style={{
        position: 'fixed',
        bottom: '21px',
        right: '21px',
        zIndex: 9999,
        minWidth: '280px',
        maxWidth: '380px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
        borderRadius: '8px',
        fontWeight: 500,
      }}
    >
      {message}
    </div>
  );
}
