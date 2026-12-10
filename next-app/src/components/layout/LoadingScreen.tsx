'use client';

import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

const LOADING_SCREEN_VISIBLE_DURATION_IN_MILLISECONDS = 400;

export default function LoadingScreen(): ReactElement | null {
  const [isMounted, setIsMounted] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const timer = setTimeout(() => setIsHidden(true), LOADING_SCREEN_VISIBLE_DURATION_IN_MILLISECONDS);

    return () => clearTimeout(timer);
  }, []);

  if (!isMounted || isHidden) return null;

  return (
    <div
      id="loading-bg"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div className="loading-logo">
        <img
          src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/img/MarshallsMed%20novo2_%20Med%20maior.png`}
          alt="Logo"
          width="200"
        />
      </div>
      <div className="loading">
        <div className="effect-1 effects" />
        <div className="effect-2 effects" />
        <div className="effect-3 effects" />
      </div>
    </div>
  );
}
