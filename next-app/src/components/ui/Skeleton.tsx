import type { ReactElement } from 'react';
import type { SkeletonProps } from './Skeleton.interface';

export default function Skeleton({ width, height, radius, circle = false, style }: SkeletonProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className="sk"
      style={{ width, height, borderRadius: circle ? '50%' : radius, ...style }}
    />
  );
}
