'use client';

import { useEffect } from 'react';
import type { ReactElement } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { useAuth } from '@/lib/AuthContext';
import { resetarEstadoInicialUmaVez } from '@/lib/previewState';
import type { AppGroupLayoutProps } from './layout.interface';

const LOADING_MESSAGE_STYLE = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  fontSize: '15px',
  color: '#6e6b7b',
};

export default function AppGroupLayout({ children }: AppGroupLayoutProps): ReactElement | null {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) return;

    router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    resetarEstadoInicialUmaVez();
  }, []);

  useEffect(() => {
    history.scrollRestoration = 'manual';
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);

  if (isLoading) {
    return <div style={LOADING_MESSAGE_STYLE}>Carregando...</div>;
  }

  if (!isAuthenticated) return null;

  return <AppLayout>{children}</AppLayout>;
}
