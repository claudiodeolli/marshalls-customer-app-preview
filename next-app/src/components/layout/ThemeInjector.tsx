'use client';

import { useEffect } from 'react';
import type { ReactElement } from 'react';
import {
  PRIMARY_THEME_COLOR,
  SECONDARY_THEME_COLOR,
  THEME_SHADOW_HEX_COLOR,
  THEME_STYLE_ELEMENT_ID,
} from './ThemeInjector.constants';

const THEME_SHADOW_ALPHA = 0.6;

function convertHexToRgba(hexColor: string, alpha: number): string {
  const red = Number.parseInt(hexColor.slice(1, 3), 16);
  const green = Number.parseInt(hexColor.slice(3, 5), 16);
  const blue = Number.parseInt(hexColor.slice(5, 7), 16);

  return `rgba(${red},${green},${blue},${alpha})`;
}

function buildThemeStyleSheet(): string {
  const shadow = convertHexToRgba(THEME_SHADOW_HEX_COLOR, THEME_SHADOW_ALPHA);

  return [
    `.btn { transition: box-shadow 150ms ease !important; }`,
    `[dir] .btn-primary { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; border: none !important; }`,
    `[dir] .btn-primary.active,[dir] .btn-primary:active,[dir] .btn-primary:focus { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; border: none !important; }`,
    `[dir] .btn-primary:hover:not(.disabled):not(:disabled) { box-shadow: 0 0 10px 1px ${shadow} !important; }`,
    `[dir] .btn-outline-primary:hover:not(.disabled):not(:disabled) { box-shadow: 0 0 10px 1px ${shadow} !important; }`,
    `[dir] .main-menu.menu-light .navigation>li.active>a { box-shadow: 0 0 10px 1px ${shadow} !important; }`,
    `[dir=ltr] .main-menu.menu-light .navigation>li.active>a { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; }`,
    `[dir=rtl] .main-menu.menu-light .navigation>li.active>a { background: linear-gradient(-135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; }`,
    `[dir=ltr] .main-menu.menu-light .navigation>li ul .active { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; }`,
    `[dir] .vertical-layout.vertical-menu-modern.menu-collapsed .main-menu:not(.expanded) .navigation>li.active>a { background: linear-gradient(118deg,${PRIMARY_THEME_COLOR},${SECONDARY_THEME_COLOR}) !important; box-shadow: 0 0 10px 1px ${shadow} !important; }`,
    `[data-plantao-shortcut]:not(.plantao-inactive) > a { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; box-shadow: 0 0 10px 1px ${shadow} !important; }`,
    `[dir=ltr] .card-congratulations { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; }`,
    `._ct-gradient { background: linear-gradient(135deg,${PRIMARY_THEME_COLOR} 0%,${SECONDARY_THEME_COLOR} 100%) !important; transition: box-shadow 150ms ease !important; }`,
    `._ct-gradient:hover:not(:disabled) { box-shadow: 0 0 10px 1px ${shadow} !important; }`,
    `.navbar-header { border-bottom-right-radius: 2.492px !important; }`,
  ].join('\n');
}

export default function ThemeInjector(): ReactElement | null {
  useEffect(() => {
    const themeStyleSheet = buildThemeStyleSheet();
    let styleElement = document.getElementById(THEME_STYLE_ELEMENT_ID);

    if (styleElement === null) {
      const createdStyleElement = document.createElement('style');
      createdStyleElement.id = THEME_STYLE_ELEMENT_ID;
      document.head.appendChild(createdStyleElement);
      styleElement = createdStyleElement;
    }

    styleElement.textContent = themeStyleSheet;
  }, []);

  return null;
}
