'use client';

import type { ReactElement } from 'react';
import MessageDialog from '@/components/ui/MessageDialog';
import { MODAL_TEXT_MUTED } from '@/components/ui/modalScale';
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
    <MessageDialog
      title={SUPPORT_CONTACT_MESSAGES.title}
      titleId="suporte-alteracao-titulo"
      testId="suporte-alteracao"
      layer={9999}
      actions={[
        { label: SUPPORT_CONTACT_MESSAGES.backButton, variant: 'outline-secondary', onClick: onClose },
        { label: SUPPORT_CONTACT_MESSAGES.contactButton, variant: 'primary', onClick: onContactSupport },
      ]}
    >
      <p style={{ ...MODAL_TEXT_MUTED, marginBottom: '14px' }}>{SUPPORT_CONTACT_MESSAGES.previousChange}</p>
      <p style={{ ...MODAL_TEXT_MUTED, marginBottom: '14px' }}>{requestMessage}</p>
      <p style={{ ...MODAL_TEXT_MUTED, margin: 0 }}>{SUPPORT_CONTACT_MESSAGES.analysis}</p>
    </MessageDialog>
  );
}
