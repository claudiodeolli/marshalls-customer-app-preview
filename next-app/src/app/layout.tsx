import 'perfect-scrollbar/css/perfect-scrollbar.css';
import './globals.scss';
import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import ThemeInjector from '@/components/layout/ThemeInjector';
import LoadingScreen from '@/components/layout/LoadingScreen';
import { BASE_PATH } from '@/constants/environment.constants';
import { AuthProvider } from '@/lib/AuthContext';
import type { RootLayoutProps } from './layout.interface';
import { GOOGLE_FONTS_MONTSERRAT_STYLESHEET_URL } from './layout.constants';

export const metadata: Metadata = {
  title: 'MARSHALLS',
};

export default function RootLayout({ children }: RootLayoutProps): ReactElement {
  return (
    <html lang="pt" dir="ltr">
      <head>
        <link rel="icon" href={`${BASE_PATH}/favicon.ico`} />
        <link href={GOOGLE_FONTS_MONTSERRAT_STYLESHEET_URL} rel="stylesheet" />
        <link rel="stylesheet" href={`${BASE_PATH}/css/chunk-vendors.f866b567.css`} />
        <link rel="stylesheet" href={`${BASE_PATH}/css/app.11caead5.css`} />
        <link rel="stylesheet" href={`${BASE_PATH}/css/chunk-371a653e.53448e5d.css`} />
        <link rel="stylesheet" href={`${BASE_PATH}/css/chunk-d0a9a6f8.4dbea570.css`} />
      </head>
      <body suppressHydrationWarning>
        <AuthProvider>
          <LoadingScreen />
          <ThemeInjector />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
