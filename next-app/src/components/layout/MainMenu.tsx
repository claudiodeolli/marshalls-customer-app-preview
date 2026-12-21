'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactElement } from 'react';
import PerfectScrollbar from 'react-perfect-scrollbar';
import { menuItems, plantaoItem } from '@/data/menuItems';
import { MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS } from './layout.constants';
import type { MainMenuIconProps, MainMenuProps, MainMenuTooltipState } from './MainMenu.interface';

const MENU_CAP_OFFSET_IN_PIXELS = 15;
const MENU_CAP_EXTRA_OFFSET_IN_PIXELS = 10;
const MENU_RESIZE_DEBOUNCE_IN_MILLISECONDS = 350;
const MENU_BOTTOM_TOLERANCE_IN_PIXELS = 2;
const TOOLTIP_OFFSET_IN_PIXELS = 10;

function MenuIcon({ def, hasDot = false }: MainMenuIconProps): ReactElement {
  if (def.component !== undefined) {
    const Icon = def.component;

    return <Icon style={def.style} />;
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={def.viewBox}
      fill={def.fill ?? 'none'}
      stroke={def.stroke ?? 'currentColor'}
      strokeWidth={def.strokeWidth ?? '2'}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={def.style}
      dangerouslySetInnerHTML={{
        __html: hasDot ? `${def.inner}<circle cx="250" cy="250" r="75" class="plantao-svg-dot" />` : def.inner,
      }}
    />
  );
}

export default function MainMenu({ collapsed, onOverlayClick, mobileOpen }: MainMenuProps): ReactElement {
  const pathname = usePathname();
  const [tooltip, setTooltip] = useState<MainMenuTooltipState>({ visible: false, text: '', top: 0, left: 0 });
  const [capTop, setCapTop] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const updateIsMobile = (): void => setIsMobile(window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS);

    updateIsMobile();
    window.addEventListener('resize', updateIsMobile);

    return () => window.removeEventListener('resize', updateIsMobile);
  }, []);

  useLayoutEffect(() => {
    const updateCapTop = (): void => {
      const menuContent = menuRef.current?.querySelector<HTMLElement>('.main-menu-content');

      if (menuContent !== null && menuContent !== undefined)
        setCapTop(menuContent.offsetTop - MENU_CAP_OFFSET_IN_PIXELS);
    };

    updateCapTop();
    window.addEventListener('resize', updateCapTop);

    const navbarHeader = menuRef.current?.querySelector<HTMLElement>('.navbar-header') ?? null;
    let resizeObserver: ResizeObserver | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;

    if (navbarHeader !== null && 'ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => {
        if (debounceTimer !== undefined) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(updateCapTop, MENU_RESIZE_DEBOUNCE_IN_MILLISECONDS);
      });
      resizeObserver.observe(navbarHeader);
    }

    return () => {
      window.removeEventListener('resize', updateCapTop);
      if (debounceTimer !== undefined) clearTimeout(debounceTimer);
      resizeObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isMobile) return;

    const menuElement = menuRef.current;
    const menuContent = menuElement?.querySelector<HTMLElement>('.main-menu-content') ?? null;

    if (menuElement === null || menuContent === null) return;

    const updateBottomState = (): void => {
      const isAtBottom =
        menuContent.scrollHeight - menuContent.scrollTop - menuContent.clientHeight < MENU_BOTTOM_TOLERANCE_IN_PIXELS;

      menuElement.classList.toggle('_menu-at-bottom', isAtBottom);
    };

    updateBottomState();
    menuContent.addEventListener('scroll', updateBottomState, { passive: true });

    return () => menuContent.removeEventListener('scroll', updateBottomState);
  }, [isMobile, mobileOpen]);

  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
  const hasActiveMenuItem = menuItems.some(
    (item) =>
      !('header' in item) && (normalizedPathname === item.href || normalizedPathname.startsWith(`${item.href}/`)),
  );
  const isPlantaoInactive = hasActiveMenuItem;

  function hideTooltip(): void {
    setTooltip((currentTooltip) => ({ ...currentTooltip, visible: false }));
  }

  function handleMouseOver(event: MouseEvent<HTMLElement>): void {
    if (!collapsed) {
      hideTooltip();
      return;
    }

    if (!(event.target instanceof Element)) {
      hideTooltip();
      return;
    }

    const navigationListItem = event.target.closest('.navigation > li:not(.navigation-header)');

    if (navigationListItem === null) {
      hideTooltip();
      return;
    }

    const titleElement = navigationListItem.querySelector('a .menu-title');

    if (titleElement === null) return;

    const navigationListItemRectangle = navigationListItem.getBoundingClientRect();

    setTooltip({
      visible: true,
      text: (titleElement.textContent ?? '').trim(),
      top: navigationListItemRectangle.top + navigationListItemRectangle.height / 2,
      left: navigationListItemRectangle.right + TOOLTIP_OFFSET_IN_PIXELS,
    });
  }

  function handleMouseLeave(): void {
    hideTooltip();
  }

  const menuList = (
    <ul className="navigation navigation-main" id="main-menu-navigation">
      {menuItems.map((item, index) => {
        if ('header' in item) {
          return (
            <li key={`header-${index}`} className="navigation-header text-truncate">
              <span>{item.header}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                width="16"
                height="16"
              >
                <circle cx="12" cy="12" r="1" />
                <circle cx="19" cy="12" r="1" />
                <circle cx="5" cy="12" r="1" />
              </svg>
            </li>
          );
        }

        const isActive = normalizedPathname === item.href || normalizedPathname.startsWith(`${item.href}/`);

        return (
          <li key={item.href} className={`nav-item${isActive ? ' active' : ''}`}>
            <Link
              href={item.href}
              className={isActive ? 'active' : ''}
              aria-current={isActive ? 'page' : undefined}
              onClick={(event) => {
                if (isActive) event.preventDefault();
                onOverlayClick();
              }}
            >
              <MenuIcon def={item.sideMenuIcon ?? item.icon} />
              <span className="menu-title">{item.title}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div
        className="main-menu menu-fixed menu-light menu-accordion menu-shadow"
        data-scroll-to-active="true"
        ref={menuRef}
      >
        <div className="navbar-header expanded">
          <ul className="nav navbar-nav flex-row">
            <li className="nav-item mr-auto">
              <Link
                className="navbar-brand"
                href="/plantao"
                onClick={(event) => {
                  if (normalizedPathname === plantaoItem.href) event.preventDefault();
                  onOverlayClick();
                }}
              >
                <span className="brand-logo">
                  <img
                    src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/img/MarshallsMed%20novo2_%20Med%20maior.png`}
                    alt="Logo"
                    className="_logo-full"
                    style={{ width: '149.98px', height: '46.55px', objectFit: 'contain' }}
                  />
                </span>
              </Link>
              <img
                className="_logo-collapsed"
                src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/img/MarshallsMed%20novo2_%20Med%20menor.png`}
                alt="Logo"
              />
            </li>
            <li className="nav-item nav-toggle d-block d-xl-none">
              <button
                type="button"
                className="nav-link modern-nav-toggle"
                onClick={onOverlayClick}
                style={{
                  background: '#eef1f6',
                  border: '1.5px solid #dbdce3',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  padding: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1,
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="feather feather-x font-medium-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  width="14"
                  height="14"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </li>
          </ul>

          <ul
            className={`${isPlantaoInactive ? 'plantao-inactive' : ''}`}
            data-plantao-shortcut="1"
            style={{ listStyle: 'none', margin: '0', marginTop: '7px', padding: '0', paddingTop: '14px' }}
          >
            <Link
              href={plantaoItem.href}
              onClick={(event) => {
                if (normalizedPathname === plantaoItem.href) event.preventDefault();
                onOverlayClick();
              }}
            >
              <span className="_sb-plantao-icon-wrap">
                <MenuIcon def={plantaoItem.icon} />
                <span className="plantao-pulse-dot _sb-plantao-dot" />
              </span>
              <span className="menu-title">{plantaoItem.title}</span>
            </Link>
          </ul>
        </div>

        <div
          className="shadow-bottom"
          style={capTop !== null ? { top: capTop + MENU_CAP_EXTRA_OFFSET_IN_PIXELS } : undefined}
        />

        {/* On the phone a plain div keeps native touch scrolling: PerfectScrollbar
            calls preventDefault() on touch events and iOS Safari then needs two
            taps to follow a link. */}
        {isMobile ? (
          <div className="main-menu-content" onMouseOver={handleMouseOver} onMouseLeave={handleMouseLeave}>
            {menuList}
          </div>
        ) : (
          <PerfectScrollbar
            className="main-menu-content"
            options={{ suppressScrollX: true }}
            onMouseOver={handleMouseOver}
            onMouseLeave={handleMouseLeave}
          >
            {menuList}
          </PerfectScrollbar>
        )}

        {capTop !== null && (
          <>
            <div className="_sb-sq _sb-sq--bg" style={{ top: capTop }} />
            <div className="_sb-sq _sb-sq--fg" style={{ top: capTop }} />
          </>
        )}
      </div>

      <div
        id="_sb-tip"
        style={{
          position: 'fixed',
          zIndex: 99999,
          background: 'rgba(22,33,52,.93)',
          color: '#fff',
          padding: '5px 13px',
          borderRadius: '7px',
          fontSize: '10.92px',
          fontWeight: 600,
          letterSpacing: '.025em',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          opacity: tooltip.visible ? 1 : 0,
          transform: 'translateY(-50%)',
          transition: 'opacity .15s ease',
          boxShadow: '0 4px 18px rgba(0,0,0,.22)',
          fontFamily: 'Montserrat, Helvetica, Arial, serif',
          top: tooltip.top,
          left: tooltip.left,
        }}
      >
        {tooltip.text}
      </div>

      <div className={`sidenav-overlay${mobileOpen ? ' show' : ''}`} onClick={onOverlayClick} />
      <div className="drag-target" />
    </>
  );
}
