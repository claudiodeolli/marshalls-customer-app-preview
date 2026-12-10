'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { usePathname } from 'next/navigation';
import MainMenu from './MainMenu';
import Navbar from './Navbar';
import MobileBottomNav from './MobileBottomNav';
import { getRouteConfig } from '@/data/routeConfig';
import { assetPath } from '@/lib/assetPath';
import { menuItems, plantaoItem } from '@/data/menuItems';
import useEspacoInferiorMobile from '@/hooks/useEspacoInferiorMobile';
import type { MenuNavigationItem } from '@/models/menu.model';
import {
  MAIN_MENU_HIDDEN_TRANSFORM,
  MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS,
  PAGE_LEAVE_BODY_CLASS_REMOVAL_DELAY_IN_MILLISECONDS,
  PAGE_LEAVE_CLONE_REMOVAL_DELAY_IN_MILLISECONDS,
} from './layout.constants';
import type { AppLayoutProps, BreadcrumbIconProps } from './AppLayout.interface';

const BODY_LAYOUT_CLASS_NAMES = [
  'vertical-layout',
  'vertical-menu-modern',
  'navbar-floating',
  'footer-static',
  '2-columns',
  'menu-expanded',
];

const PAGE_LEAVE_CLASS_NAME = '_page-leaving';

function BreadcrumbIcon({ activeHref, iconType }: BreadcrumbIconProps): ReactElement | null {
  const normalizedHref = activeHref === '/' ? '/' : activeHref.replace(/\/$/, '');
  let activeItem: MenuNavigationItem | undefined;

  if (iconType === 'calendar') {
    activeItem = menuItems.find(
      (item): item is MenuNavigationItem => !('header' in item) && item.href === '/agendamentos',
    );
  } else {
    activeItem = menuItems.find(
      (item): item is MenuNavigationItem =>
        !('header' in item) && (normalizedHref === item.href || normalizedHref.startsWith(`${item.href}/`)),
    );

    if (activeItem === undefined && normalizedHref === plantaoItem.href) activeItem = plantaoItem;
  }

  if (activeItem === undefined) {
    const routeConfiguration = getRouteConfig(normalizedHref);
    const parentBreadcrumb = routeConfiguration.breadcrumb.find((breadcrumbItem) => Boolean(breadcrumbItem.href));
    const parentHref = parentBreadcrumb?.href;

    if (parentHref !== undefined) {
      const parentNavigationItem = menuItems.find(
        (item): item is MenuNavigationItem => !('header' in item) && item.href === parentHref,
      );

      activeItem = parentNavigationItem ?? (parentHref === plantaoItem.href ? plantaoItem : undefined);
    }
  }

  if (activeItem === undefined) return null;

  const iconDefinition = activeItem.icon;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="feather align-text-top _bc-custom"
      viewBox={iconDefinition.viewBox}
      fill={iconDefinition.fill ?? 'none'}
      stroke={iconDefinition.stroke ?? 'currentColor'}
      strokeWidth={iconDefinition.strokeWidth ?? '2'}
      strokeLinecap="round"
      strokeLinejoin="round"
      width="16"
      height="16"
      dangerouslySetInnerHTML={{ __html: iconDefinition.inner }}
    />
  );
}

export default function AppLayout({ children }: AppLayoutProps): ReactElement {
  const pathname = usePathname();
  const [breadcrumbSearch, setBreadcrumbSearch] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileOpenRef = useRef(false);
  const pathnameRef = useRef(pathname);
  const cloneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bodyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const syncBreadcrumbSearch = (): void => setBreadcrumbSearch(window.location.search);

    syncBreadcrumbSearch();
    window.addEventListener('popstate', syncBreadcrumbSearch);
    window.addEventListener('avulsa-breadcrumb-change', syncBreadcrumbSearch);

    return () => {
      window.removeEventListener('popstate', syncBreadcrumbSearch);
      window.removeEventListener('avulsa-breadcrumb-change', syncBreadcrumbSearch);
    };
  }, [pathname]);

  useEspacoInferiorMobile(pathname);

  useEffect(() => {
    mobileOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const handleResize = (): void => {
      const mainMenuElement = document.querySelector<HTMLElement>('.main-menu');

      if (mainMenuElement === null) return;

      if (window.innerWidth >= MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS) {
        mainMenuElement.style.transform = '';

        if (mobileOpenRef.current) setMobileOpen(false);
        return;
      }

      if (!mobileOpenRef.current) mainMenuElement.style.transform = MAIN_MENU_HIDDEN_TRANSFORM;
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const routeConfiguration = getRouteConfig(pathname, breadcrumbSearch);

  useEffect(() => {
    const handleNavClick = (event: MouseEvent): void => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;

      if (!(event.target instanceof Element)) return;

      const anchor = event.target.closest('a[href]');

      if (anchor === null) return;

      const anchorHref = anchor.getAttribute('href') ?? '';

      if (anchor.closest('.breadcrumb') !== null && anchorHref.includes('avulsaEtapa=')) return;

      if (anchorHref === '' || /^(https?:)?\/\/|^#|^mailto:|^tel:/.test(anchorHref)) return;

      const normalizePath = (path: string): string => (path === '/' ? '/' : path.replace(/\/$/, ''));

      if (normalizePath(anchorHref) === normalizePath(pathnameRef.current)) return;

      const contentBody = document.querySelector<HTMLElement>('.content-body');

      if (contentBody === null) return;

      const contentBodyRectangle = contentBody.getBoundingClientRect();
      const contentBodyClone = contentBody.cloneNode(true);

      if (!(contentBodyClone instanceof HTMLElement)) return;

      Object.assign(contentBodyClone.style, {
        position: 'fixed',
        top: `${contentBodyRectangle.top}px`,
        left: `${contentBodyRectangle.left}px`,
        width: `${contentBodyRectangle.width}px`,
        height: `${contentBodyRectangle.height}px`,
        margin: '0',
        zIndex: window.innerWidth < MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS ? '1000' : '9999',
        pointerEvents: 'none',
        overflow: 'hidden',
        animation: 'zoom-fade-out-opacity .28s ease-in-out forwards, zoom-fade-out-scale .35s ease forwards',
      });

      document.body.appendChild(contentBodyClone);
      document.body.classList.add(PAGE_LEAVE_CLASS_NAME);

      if (cloneTimerRef.current !== null) clearTimeout(cloneTimerRef.current);

      cloneTimerRef.current = setTimeout(() => {
        contentBodyClone.parentNode?.removeChild(contentBodyClone);
      }, PAGE_LEAVE_CLONE_REMOVAL_DELAY_IN_MILLISECONDS);

      if (bodyTimerRef.current !== null) clearTimeout(bodyTimerRef.current);

      bodyTimerRef.current = setTimeout(() => {
        document.body.classList.remove(PAGE_LEAVE_CLASS_NAME);
      }, PAGE_LEAVE_BODY_CLASS_REMOVAL_DELAY_IN_MILLISECONDS);
    };

    document.addEventListener('click', handleNavClick, true);

    return () => {
      document.removeEventListener('click', handleNavClick, true);

      if (cloneTimerRef.current !== null) clearTimeout(cloneTimerRef.current);
      if (bodyTimerRef.current !== null) clearTimeout(bodyTimerRef.current);

      document.body.classList.remove(PAGE_LEAVE_CLASS_NAME);
    };
  }, []);

  useEffect(() => {
    const body = document.body;

    body.classList.add(...BODY_LAYOUT_CLASS_NAMES);

    return () => {
      body.classList.remove(...BODY_LAYOUT_CLASS_NAMES, 'menu-collapsed', 'menu-open');
    };
  }, []);

  useEffect(() => {
    const body = document.body;

    if (collapsed) {
      body.classList.add('menu-collapsed');
      body.classList.remove('menu-expanded');
      return;
    }

    body.classList.remove('menu-collapsed');
    body.classList.add('menu-expanded');
  }, [collapsed]);

  useEffect(() => {
    const body = document.body;

    if (mobileOpen) {
      body.classList.add('menu-open');
      return;
    }

    body.classList.remove('menu-open');
  }, [mobileOpen]);

  useEffect(() => {
    closeMobileMenu();
  }, [pathname]);

  function closeMobileMenu(): void {
    setMobileOpen(false);

    if (window.innerWidth >= MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS) return;

    const mainMenuElement = document.querySelector<HTMLElement>('.main-menu');

    if (mainMenuElement !== null) mainMenuElement.style.transform = MAIN_MENU_HIDDEN_TRANSFORM;
  }

  function handleHamburger(): void {
    if (window.innerWidth >= MOBILE_LAYOUT_MAX_WIDTH_IN_PIXELS) {
      setCollapsed((currentCollapsed) => !currentCollapsed);
      return;
    }

    if (mobileOpen) {
      closeMobileMenu();
      return;
    }

    setMobileOpen(true);

    const mainMenuElement = document.querySelector<HTMLElement>('.main-menu');

    if (mainMenuElement !== null) mainMenuElement.style.transform = 'translateX(0)';
  }

  const normalizedPathname = pathname.replace(/\/$/, '');
  let pageTitleStyle: CSSProperties | undefined;

  if (normalizedPathname === '/meus-dados') pageTitleStyle = { fontWeight: 550 };
  if (normalizedPathname === '/plantao') pageTitleStyle = { fontWeight: 500 };

  return (
    <>
      <div
        className={`vertical-layout vertical-menu-modern${collapsed ? ' menu-collapsed' : ' menu-expanded'}${
          mobileOpen ? ' menu-open' : ''
        } menu-light menu-accordion menu-shadow`}
        dir="ltr"
      >
        <MainMenu
          collapsed={collapsed}
          onToggleCollapse={handleHamburger}
          onOverlayClick={closeMobileMenu}
          mobileOpen={mobileOpen}
        />

        <Navbar onHamburgerClick={handleHamburger} />

        <div className="app-content content">
          <div className="content-overlay" />
          <div className="header-navbar-shadow" />
          <div className="content-wrapper">
            <div className="content-header row">
              <div className="content-header-left col-md-9 col-12 mb-2">
                <div className="row breadcrumbs-top">
                  <div className="col-12">
                    <h2 className="content-header-title float-left pr-1 mb-0" style={pageTitleStyle}>
                      {routeConfiguration.pageTitleImage !== undefined && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={assetPath(routeConfiguration.pageTitleImage)}
                          alt=""
                          className="_page-title-image"
                          data-testid="page-title-image"
                        />
                      )}
                      {routeConfiguration.pageTitle}
                    </h2>
                    <div className="breadcrumb-wrapper">
                      <ol className="breadcrumb">
                        <li className="breadcrumb-item">
                          <span style={{ cursor: 'default', pointerEvents: 'none' }}>
                            {routeConfiguration.breadcrumbImage === undefined ? (
                              <BreadcrumbIcon activeHref={pathname} iconType={routeConfiguration.breadcrumbIcon} />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={assetPath(routeConfiguration.breadcrumbImage)}
                                alt=""
                                className="_breadcrumb-image"
                                data-testid="breadcrumb-image"
                              />
                            )}
                          </span>
                        </li>
                        {routeConfiguration.breadcrumb.map((breadcrumbItem, index) => {
                          const shouldHighlightBreadcrumb =
                            breadcrumbItem.active !== true ||
                            (breadcrumbItem.href !== undefined && breadcrumbItem.href !== '');
                          const breadcrumbStyle: CSSProperties | undefined = shouldHighlightBreadcrumb
                            ? { color: '#0052ff' }
                            : undefined;

                          return (
                            <li
                              key={index}
                              className={`breadcrumb-item${breadcrumbItem.active === true ? ' active' : ''}`}
                            >
                              <span style={breadcrumbStyle}>{breadcrumbItem.text}</span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="content-body" key={pathname}>
              {children}
            </div>
          </div>
        </div>
      </div>

      <MobileBottomNav onNavClick={closeMobileMenu} />

      <div
        className="_bottom-bar"
        style={{
          position: 'fixed',
          bottom: 0,
          right: 0,
          height: '5px',
          background: 'linear-gradient(135deg,#003DFF 0%,#00E5FF 100%)',
          zIndex: 1020,
          borderRadius: '2px',
        }}
      />
    </>
  );
}
