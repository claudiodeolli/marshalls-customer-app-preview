'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import AttachmentDeleteConfirmDialog from './AttachmentDeleteConfirmDialog';
import AttachmentForm from './AttachmentForm';
import { ATTACHMENT_TEXTS, ATTENDANCE_FLOW_TEXTS } from './attendanceFlowConstants';
import { formatFileSize, getAttachmentDocumentTypeLabel } from './attachmentFileRules';
import type { AttendanceAttachedDocument, AttendanceAttachmentResult } from './attendanceFlow.interface';
import type { AttachedDocumentCardProps, AttachmentStepProps } from './AttachmentStep.interface';

function TrashIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

function AttachedDocumentCard({ document, onDelete }: AttachedDocumentCardProps): ReactElement {
  return (
    <div className="_attendance-attachment-card" data-testid="attendance-attached-document">
      <div className="_attendance-attachment-card-header">
        <p className="_attendance-attachment-card-title">{document.titulo}</p>
        <button
          type="button"
          className="_attendance-attachment-delete"
          title={ATTACHMENT_TEXTS.deleteFile}
          aria-label={ATTACHMENT_TEXTS.deleteFile}
          data-testid="attendance-attachment-delete"
          onClick={onDelete}
        >
          <TrashIcon />
        </button>
      </div>
      <p className="_attendance-attachment-line">Tipo: {getAttachmentDocumentTypeLabel(document.tipo)}</p>
      <p className="_attendance-attachment-line">Paciente: {document.paciente}</p>
      <p className="_attendance-attachment-line">
        Arquivo: {document.arquivo.name} ({formatFileSize(document.arquivo.size)})
      </p>
      <p className="_attendance-attachment-date">Enviado em: {document.dataEnvio}</p>
    </div>
  );
}

export default function AttachmentStep({
  patientName,
  initialDocument = null,
  onBack,
  onFinish,
}: AttachmentStepProps): ReactElement {
  const [attachedDocument, setAttachedDocument] = useState<AttendanceAttachedDocument | null>(initialDocument);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);

  function submitAttachment(document: AttendanceAttachedDocument): void {
    setAttachedDocument(document);
    setIsFormOpen(false);
  }

  function confirmDelete(): void {
    setAttachedDocument(null);
    setIsDeleteDialogOpen(false);
  }

  function finishWithoutAttachment(): void {
    const result: AttendanceAttachmentResult = { attachment: null };
    onFinish(result);
  }

  function finishWithAttachment(): void {
    const result: AttendanceAttachmentResult = { attachment: attachedDocument };
    onFinish(result);
  }

  if (isFormOpen) {
    return (
      <div className="_attendance-step" data-testid="attachment-form-step">
        <h4 className="_attendance-step-title">{ATTACHMENT_TEXTS.formTitle}</h4>
        <AttachmentForm
          paciente={patientName}
          uploadFieldWidth="100%"
          onCancel={() => setIsFormOpen(false)}
          onSubmit={submitAttachment}
        />
      </div>
    );
  }

  if (attachedDocument) {
    return (
      <div className="_attendance-step" data-testid="attachment-attached-step">
        <h4 className="_attendance-step-title">{ATTACHMENT_TEXTS.attachedTitle}</h4>
        <AttachedDocumentCard document={attachedDocument} onDelete={() => setIsDeleteDialogOpen(true)} />
        <button
          type="button"
          className="_attendance-button _attendance-button--confirm _attendance-button--wide"
          data-testid="attachment-enter-now"
          onClick={finishWithAttachment}
        >
          {ATTACHMENT_TEXTS.enterNow}
        </button>
        <AttachmentDeleteConfirmDialog
          isOpen={isDeleteDialogOpen}
          onCancel={() => setIsDeleteDialogOpen(false)}
          onConfirm={confirmDelete}
        />
      </div>
    );
  }

  return (
    <div className="_attendance-step" data-testid="attachment-select-step">
      <h4 className="_attendance-step-title">{ATTACHMENT_TEXTS.title}</h4>
      <p className="_attendance-step-subtitle">{ATTACHMENT_TEXTS.description}</p>

      <button
        type="button"
        className="_attendance-button _attendance-button--outline _attendance-button--wide"
        data-testid="attachment-choose-files"
        onClick={() => setIsFormOpen(true)}
      >
        {ATTACHMENT_TEXTS.chooseFiles}
      </button>

      <div className="_attendance-step-actions">
        <button
          type="button"
          className="_attendance-button _attendance-button--ghost"
          data-testid="attachment-back"
          onClick={onBack}
        >
          {ATTENDANCE_FLOW_TEXTS.back}
        </button>
        <button
          type="button"
          className="_attendance-button _attendance-button--confirm"
          data-testid="attachment-enter-without-file"
          onClick={finishWithoutAttachment}
        >
          {ATTACHMENT_TEXTS.enterWithoutFile}
        </button>
      </div>
    </div>
  );
}
