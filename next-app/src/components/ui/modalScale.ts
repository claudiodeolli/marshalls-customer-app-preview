import type { CSSProperties } from 'react';

export const MODAL_BLUR: string = '3px';

export const MODAL_Z_INDEX: number = 1050;

export const MODAL_OVERLAY: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: MODAL_Z_INDEX,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(0,0,0,0.5)',
  backdropFilter: `blur(${MODAL_BLUR})`,
  WebkitBackdropFilter: `blur(${MODAL_BLUR})`,
};

export const MODAL_CARD: CSSProperties = { width: '460px', maxWidth: '92vw', borderRadius: '24px' };

export const MODAL_CARD_VIEWPORT_LIMIT: CSSProperties = { maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto' };

export const MODAL_BODY: CSSProperties = { padding: '24.5px' };

export const MODAL_TITLE: CSSProperties = { fontSize: '20px', fontWeight: 700, marginBottom: '14px' };

export const MODAL_TEXT: CSSProperties = { fontSize: '16px', lineHeight: 1.6, color: '#333' };

export const MODAL_TEXT_MUTED: CSSProperties = { fontSize: '16px', lineHeight: 1.6, color: '#5e5873' };

export const MODAL_ACTIONS: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '10px',
  flexWrap: 'wrap',
  marginTop: '21px',
};

export const MODAL_BUTTON: CSSProperties = {
  minHeight: '44px',
  fontSize: '16px',
  padding: '0 20px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};
