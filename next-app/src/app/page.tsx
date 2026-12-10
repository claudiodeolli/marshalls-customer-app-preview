'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAppEntryDestination } from '@/app/appEntry';

export default function RootPage(): null {
  const router = useRouter();

  useEffect(() => {
    router.replace(getAppEntryDestination());
  }, [router]);

  return null;
}
