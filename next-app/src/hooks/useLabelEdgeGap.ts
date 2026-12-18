import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

const GAPS_PER_SIDE = 3;
const EDGE_GAP_PROPERTY = '--mob-nav-edge-gap';

function measureEvenGap(side: HTMLElement): number {
  const itemsWidth = Array.from(side.children).reduce((total, item) => total + item.getBoundingClientRect().width, 0);
  return Math.max(0, (side.getBoundingClientRect().width - itemsWidth) / GAPS_PER_SIDE);
}

/**
 * Publishes on the bar the even gap of its first side, so the other side can
 * use the same gap at the screen edge and next to the central item.
 */
export function useLabelEdgeGap(barRef: RefObject<HTMLElement>, measuredSideRef: RefObject<HTMLElement>): void {
  useLayoutEffect(() => {
    const bar = barRef.current;
    const side = measuredSideRef.current;
    if (!bar || !side) {
      return undefined;
    }

    const publishGap = (): void => {
      bar.style.setProperty(EDGE_GAP_PROPERTY, `${measureEvenGap(side).toFixed(2)}px`);
    };

    publishGap();
    const observer = new ResizeObserver(publishGap);
    observer.observe(side);
    Array.from(side.children).forEach((item) => observer.observe(item));
    void document.fonts.ready.then(publishGap);

    return () => observer.disconnect();
  }, [barRef, measuredSideRef]);
}
