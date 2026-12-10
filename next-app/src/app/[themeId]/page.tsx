import type { ReactElement } from 'react';
import ThemeRedirect from './ThemeRedirect';

const VALID_THEME_IDS = ['1', '2', '3', '4', '5', '6', '7', '8'];

export function generateStaticParams(): Array<{ themeId: string }> {
  return VALID_THEME_IDS.map((themeId) => ({ themeId }));
}

export default function ThemeSetPage(): ReactElement {
  return <ThemeRedirect />;
}
