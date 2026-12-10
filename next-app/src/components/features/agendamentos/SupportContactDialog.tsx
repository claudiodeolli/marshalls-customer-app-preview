'use client';

import type { ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import {
  MODAL_ACTIONS,
  MODAL_BODY,
  MODAL_BUTTON,
  MODAL_CARD,
  MODAL_OVERLAY,
  MODAL_TEXT_MUTED,
  MODAL_TITLE,
} from '@/components/ui/modalScale';
import { SUPPORT_CONTACT_ACTIONS, SUPPORT_CONTACT_MESSAGES } from './supportContactMessages';
import type { SupportContactDialogProps } from './SupportContactDialog.interface';

export default function SupportContactDialog({
  open,
  action,
  onClose,
  onContactSupport,
}: SupportContactDialogProps): ReactElement | null {
  if (!open) return null;

  const requestMessage =
    action === SUPPORT_CONTACT_ACTIONS.cancel
      ? SUPPORT_CONTACT_MESSAGES.cancelRequest
      : SUPPORT_CONTACT_MESSAGES.rescheduleRequest;

  return (
    <ModalPortal>
      <div
        style={{ ...MODAL_OVERLAY, zIndex: 9999 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="suporte-alteracao-titulo"
      >
        <div className="card mb-0 _modal-enter _app-modal-card" data-testid="suporte-alteracao" style={MODAL_CARD}>
          <div className="card-body" style={MODAL_BODY}>
            <h5 id="suporte-alteracao-titulo" className="_modal-title" style={MODAL_TITLE}>
              {SUPPORT_CONTACT_MESSAGES.title}
            </h5>
            <p style={{ ...MODAL_TEXT_MUTED, marginBottom: '14px' }}>{SUPPORT_CONTACT_MESSAGES.previousChange}</p>
            <p style={{ ...MODAL_TEXT_MUTED, marginBottom: '14px' }}>{requestMessage}</p>
            <p style={{ ...MODAL_TEXT_MUTED, margin: 0 }}>{SUPPORT_CONTACT_MESSAGES.analysis}</p>
            <div style={MODAL_ACTIONS}>
              <button type="button" className="btn btn-outline-secondary" style={MODAL_BUTTON} onClick={onClose}>
                {SUPPORT_CONTACT_MESSAGES.backButton}
              </button>
              <button type="button" className="btn btn-primary" style={MODAL_BUTTON} onClick={onContactSupport}>
                {SUPPORT_CONTACT_MESSAGES.contactButton}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
