'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactElement } from 'react';
import type { ModalPortalProps, SavedPageScrollStyles } from './ModalPortal.interface';

let openModalCount = 0;
let savedPageScrollStyles: SavedPageScrollStyles | null = null;

function lockPageScroll(): void {
  if (openModalCount === 0) {
    const body = document.body;
    const root = document.documentElement;

    savedPageScrollStyles = {
      bodyOverflow: body.style.overflow,
      rootScrollbarGutter: root.style.scrollbarGutter,
    };

    root.style.scrollbarGutter = 'stable';
    body.style.overflow = 'hidden';
  }

  openModalCount += 1;
}

function unlockPageScroll(): void {
  openModalCount = Math.max(0, openModalCount - 1);

  if (openModalCount > 0 || savedPageScrollStyles === null) return;

  document.body.style.overflow = savedPageScrollStyles.bodyOverflow;
  document.documentElement.style.scrollbarGutter = savedPageScrollStyles.rootScrollbarGutter;
  savedPageScrollStyles = null;
}

export default function ModalPortal({ children }: ModalPortalProps): ReactElement | null {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    lockPageScroll();

    return unlockPageScroll;
  }, []);

  if (!isMounted) return null;

  return createPortal(<div className="_modal-portal">{children}</div>, document.body);
}
