'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import type { ReactElement } from 'react';
import { useLabelEdgeGap } from '@/hooks/useLabelEdgeGap';
import { MOBILE_NAVIGATION_ITEMS } from './MobileBottomNav.constants';
import type { MobileBottomNavigationItem, MobileBottomNavProps } from './MobileBottomNav.interface';

const CENTRAL_ITEM_INDEX = MOBILE_NAVIGATION_ITEMS.findIndex((item) => item.central === true);
const LEFT_ITEMS = MOBILE_NAVIGATION_ITEMS.slice(0, CENTRAL_ITEM_INDEX);
const CENTRAL_ITEM = MOBILE_NAVIGATION_ITEMS[CENTRAL_ITEM_INDEX];
const RIGHT_ITEMS = MOBILE_NAVIGATION_ITEMS.slice(CENTRAL_ITEM_INDEX + 1);

function buildHref(item: MobileBottomNavigationItem): string {
  return item.href === '/meus-dados' ? '/meus-dados?source=mobile-nav' : item.href;
}

function renderIcon(item: MobileBottomNavigationItem): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={item.icon.viewBox}
      fill={item.icon.fill ?? 'none'}
      stroke={item.icon.stroke ?? 'currentColor'}
      strokeWidth={item.icon.strokeWidth ?? '2'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: item.icon.inner }}
    />
  );
}

export default function MobileBottomNav({ onNavClick }: MobileBottomNavProps): ReactElement {
  const pathname = usePathname();
  const barRef = useRef<HTMLElement>(null);
  const startSideRef = useRef<HTMLDivElement>(null);
  useLabelEdgeGap(barRef, startSideRef);
  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
  const isActive = (item: MobileBottomNavigationItem): boolean =>
    normalizedPathname === item.href || normalizedPathname.startsWith(`${item.href}/`);

  const renderSideItem = (item: MobileBottomNavigationItem): ReactElement => (
    <Link
      key={item.href}
      href={buildHref(item)}
      className={`_mob-nav__item${isActive(item) ? ' _mob-nav__item--active' : ''}`}
      onClick={onNavClick}
    >
      {renderIcon(item)}
      <span className="_mob-nav__item__label">{item.label}</span>
    </Link>
  );

  return (
    <nav className="_mob-nav" ref={barRef}>
      <span className="_mob-nav__surface" aria-hidden="true">
        <span className="_mob-nav__surface-fill" />
      </span>
      <div className="_mob-nav__side _mob-nav__side--start" ref={startSideRef}>
        {LEFT_ITEMS.map(renderSideItem)}
      </div>
      <Link
        href={buildHref(CENTRAL_ITEM)}
        className={`_mob-nav__item _mob-nav__item--central${isActive(CENTRAL_ITEM) ? ' _mob-nav__item--active' : ''}`}
        onClick={onNavClick}
      >
        <span className="_mob-nav__inicio">
          {renderIcon(CENTRAL_ITEM)}
          <span className="_mob-nav__item__label">{CENTRAL_ITEM.label}</span>
        </span>
      </Link>
      <div className="_mob-nav__side _mob-nav__side--end">{RIGHT_ITEMS.map(renderSideItem)}</div>
    </nav>
  );
}
