'use client';

import { useEffect, useState } from 'react';
import { IS_MOCK, MOCK_FIRST_LOAD_MS } from '@/lib/loadingDelay';

export default function usePrimeiraCarga(): boolean {
  const [isFirstLoad, setIsFirstLoad] = useState<boolean>(IS_MOCK);

  useEffect(() => {
    if (!IS_MOCK) return undefined;

    const timer = setTimeout(() => setIsFirstLoad(false), MOCK_FIRST_LOAD_MS);

    return () => clearTimeout(timer);
  }, []);

  return isFirstLoad;
}
