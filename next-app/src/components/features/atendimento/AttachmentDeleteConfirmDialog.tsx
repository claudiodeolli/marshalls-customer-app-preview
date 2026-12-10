'use client';

import { useEffect } from 'react';
import type { ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import { DELETE_ATTACHMENT_TEXTS } from './attendanceFlowConstants';
import type { AttachmentDeleteConfirmDialogProps } from './AttachmentDeleteConfirmDialog.interface';

export default function AttachmentDeleteConfirmDialog({
  isOpen,
  onCancel,
  onConfirm,
}: AttachmentDeleteConfirmDialogProps): ReactElement | null {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        onCancel();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <ModalPortal>
      <div className="_attachment-delete-overlay" style={{ ...MODAL_OVERLAY, zIndex: 10005 }}>
        <div
          className="card mb-0 _attachment-delete-card _modal-enter"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attachment-delete-title"
          data-testid="attachment-delete-confirm"
        >
          <div className="card-body _attachment-delete-body">
            <h5 className="_attachment-delete-title" id="attachment-delete-title">
              {DELETE_ATTACHMENT_TEXTS.title}
            </h5>
            <p className="_attachment-delete-description">{DELETE_ATTACHMENT_TEXTS.description}</p>
            <div className="_attachment-delete-actions">
              <button
                type="button"
                className="_attachment-delete-cancel"
                data-testid="attachment-delete-cancel"
                onClick={onCancel}
              >
                {DELETE_ATTACHMENT_TEXTS.cancel}
              </button>
              <button
                type="button"
                className="_attachment-delete-confirm-button"
                data-testid="attachment-delete-accept"
                onClick={onConfirm}
              >
                {DELETE_ATTACHMENT_TEXTS.confirm}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
