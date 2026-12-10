import type { ReactElement } from 'react';
import type { ButtonProps } from './Button.interface';

export default function Button({
  variant = 'primary',
  size,
  href,
  target,
  onClick,
  block,
  children,
  className = '',
  type = 'button',
  disabled,
}: ButtonProps): ReactElement {
  const buttonClassName = [
    'btn',
    `btn-${variant}`,
    size !== undefined && size !== '' ? `btn-${size}` : '',
    block === true ? 'btn-block' : '',
    className,
  ]
    .filter((classNamePart) => classNamePart !== '')
    .join(' ');

  if (href !== undefined && href !== '') {
    return (
      <a href={href} target={target} className={buttonClassName} onClick={onClick}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={buttonClassName} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
