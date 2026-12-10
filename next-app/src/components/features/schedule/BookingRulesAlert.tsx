'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import EmojiIcon from '@/components/ui/EmojiIcon';
import ModalPortal from '@/components/ui/ModalPortal';
import { withEmphasis } from '@/components/ui/emphasis';
import {
  MODAL_ACTIONS,
  MODAL_BODY,
  MODAL_BUTTON,
  MODAL_CARD,
  MODAL_OVERLAY,
  MODAL_TEXT,
  MODAL_TITLE,
} from '@/components/ui/modalScale';
import { BOOKING_RULES_CONTENT_BY_ORIGIN, BOOKING_RULES_RECOMMENDATION } from './BookingRulesAlert.constants';
import type { BookingRulesAlertProps } from './BookingRulesAlert.interface';

export default function BookingRulesAlert({ origin, onAcknowledge }: BookingRulesAlertProps): ReactElement | null {
  const content = BOOKING_RULES_CONTENT_BY_ORIGIN[origin];
  const searchParams = useSearchParams();
  const isRescheduling = searchParams?.has('reagendarDe') ?? false;
  const title = origin === 'avulsa' && isRescheduling ? 'Lembre-se!' : content.title;
  const [isOpen, setIsOpen] = useState<boolean>(true);
  const acknowledgeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      acknowledgeButtonRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function blockEscapeKey(keyboardEvent: KeyboardEvent): void {
      if (keyboardEvent.key === 'Escape') {
        keyboardEvent.preventDefault();
      }
    }

    document.addEventListener('keydown', blockEscapeKey);
    return () => document.removeEventListener('keydown', blockEscapeKey);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <ModalPortal>
      <div
        style={{ ...MODAL_OVERLAY, padding: '16px' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`booking-rules-title-${origin}`}
      >
        <div
          ref={(card) => {
            card?.style.setProperty('border-radius', '24px', 'important');
          }}
          className="card"
          style={{
            ...MODAL_CARD,
            margin: 0,
            borderRadius: '24px',
            maxHeight: 'calc(100dvh - 64px)',
            overflowY: 'auto',
            background: '#fff8e1',
            border: '1px solid #ffe082',
          }}
        >
          <div
            lang="pt-BR"
            data-testid={`booking-rules-alert-${origin}`}
            style={{ ...MODAL_BODY, color: '#7a5c00', textAlign: 'left' }}
          >
            <strong
              id={`booking-rules-title-${origin}`}
              style={{ ...MODAL_TITLE, display: 'flex', alignItems: 'center', gap: '8px', color: '#7a5c00' }}
            >
              <EmojiIcon name="aviso" size={22} />
              {title}
            </strong>
            {content.paragraphs.map((paragraph, paragraphIndex) => (
              <p key={paragraphIndex} style={{ ...MODAL_TEXT, color: '#7a5c00', textAlign: 'justify' }}>
                {withEmphasis(paragraph)}
              </p>
            ))}
            <p style={{ ...MODAL_TEXT, color: '#7a5c00', marginBottom: 0, textAlign: 'justify' }}>
              {withEmphasis(BOOKING_RULES_RECOMMENDATION)}
            </p>
            <div style={MODAL_ACTIONS}>
              <button
                ref={acknowledgeButtonRef}
                type="button"
                className="btn btn-primary"
                style={MODAL_BUTTON}
                onClick={() => {
                  setIsOpen(false);
                  onAcknowledge?.();
                }}
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
