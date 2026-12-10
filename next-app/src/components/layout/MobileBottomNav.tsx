'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactElement } from 'react';
import { MOBILE_NAVIGATION_ITEMS } from './MobileBottomNav.constants';
import type { MobileBottomNavProps } from './MobileBottomNav.interface';

export default function MobileBottomNav({ onNavClick }: MobileBottomNavProps): ReactElement {
  const pathname = usePathname();
  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/$/, '');

  return (
    <nav className="_mob-nav">
      {MOBILE_NAVIGATION_ITEMS.map((item) => {
        const isActive = normalizedPathname === item.href || normalizedPathname.startsWith(`${item.href}/`);
        const href = item.href === '/meus-dados' ? '/meus-dados?source=mobile-nav' : item.href;

        const iconElement = (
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

        if (item.central === true) {
          return (
            <Link
              key={item.href}
              href={href}
              className={`_mob-nav__item _mob-nav__item--central${isActive ? ' _mob-nav__item--active' : ''}`}
              onClick={onNavClick}
            >
              <span className="_mob-nav__inicio">
                {iconElement}
                <span className="_mob-nav__item__label">{item.label}</span>
              </span>
            </Link>
          );
        }

        return (
          <Link
            key={item.href}
            href={href}
            className={`_mob-nav__item${isActive ? ' _mob-nav__item--active' : ''}`}
            onClick={onNavClick}
          >
            {iconElement}
            <span className="_mob-nav__item__label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
