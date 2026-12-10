import type { ReactElement } from 'react';
import FeatherIcon from './FeatherIcon';
import type { AvatarProps } from './Avatar.interface';

export default function Avatar({
  variant = 'light-primary',
  size = 38,
  text,
  icon,
  rounded = '',
  className = '',
  style,
}: AvatarProps): ReactElement {
  let shapeClassName = '';

  if (rounded === 'circle') shapeClassName = 'rounded-circle';

  if (rounded === '' || rounded === true) shapeClassName = 'rounded';

  const sizeInPixels = typeof size === 'number' ? size : Number.parseInt(size, 10);
  const iconSizeInPixels = Math.round(sizeInPixels * 0.47);
  const variantClassName = variant !== '' ? `badge-${variant}` : '';
  const hasText = text !== undefined && text !== '';
  const hasIcon = icon !== undefined && icon !== '';

  return (
    <span
      className={`b-avatar ${variantClassName} ${shapeClassName} ${className}`}
      style={{
        width: `${sizeInPixels}px`,
        height: `${sizeInPixels}px`,
        borderRadius: '50%',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...style,
      }}
    >
      {hasText && (
        <span className="b-avatar-text">
          <span>{text}</span>
        </span>
      )}
      {hasIcon && !hasText && (
        <span className="b-avatar-icon">
          <FeatherIcon icon={icon} size={iconSizeInPixels} />
        </span>
      )}
    </span>
  );
}
