import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

const CENTRAL_OFFSET_PROPERTY = '--mob-nav-central-offset';

function getHorizontalCentre(element: HTMLElement): number {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
}

/**
 * Publishes on the bar how far the central item sits from the middle of the
 * bar, so the cut-out of the surface can follow it.
 */
export function useCentralItemOffset(barRef: RefObject<HTMLElement>, centralItemRef: RefObject<HTMLElement>): void {
  useLayoutEffect(() => {
    const bar = barRef.current;
    const centralItem = centralItemRef.current;
    if (!bar || !centralItem) {
      return undefined;
    }

    const publishOffset = (): void => {
      const isHidden = bar.offsetWidth === 0;
      if (isHidden) return;

      const offset = getHorizontalCentre(centralItem) - getHorizontalCentre(bar);
      bar.style.setProperty(CENTRAL_OFFSET_PROPERTY, `${offset.toFixed(2)}px`);
    };

    publishOffset();
    const observer = new ResizeObserver(publishOffset);
    observer.observe(bar);
    Array.from(bar.children).forEach((child) => observer.observe(child));
    void document.fonts.ready.then(publishOffset);

    return () => observer.disconnect();
  }, [barRef, centralItemRef]);
}
