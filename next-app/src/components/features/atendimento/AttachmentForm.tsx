'use client';

import { useEffect, useRef, useState } from 'react';
import type { DragEvent, ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import {
  ACCEPTED_ATTACHMENT_FILE_TYPES,
  ATTACHMENT_DOCUMENT_TYPES,
  MAXIMUM_MEDIA_FILE_SIZE_LABEL,
  MAXIMUM_VIDEO_FILE_SIZE_LABEL,
} from './attachmentFileConstants';
import {
  formatCurrentDate,
  formatCurrentDateTime,
  formatFileSize,
  validateAttachmentFile,
} from './attachmentFileRules';
import AttachmentFileIcon from './AttachmentFileIcon';
import type { AttachmentFormProps } from './AttachmentForm.interface';

export default function AttachmentForm({
  paciente,
  onCancel,
  onSubmit,
  uploadFieldWidth = '35%',
}: AttachmentFormProps): ReactElement {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submissionTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [title, setTitle] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('');
  const [chosenFile, setChosenFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [fileError, setFileError] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState<boolean>(false);
  const [sendingDate] = useState<string>(formatCurrentDate());
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    setIsMobile(window.matchMedia('(hover: none) and (pointer: coarse)').matches);

    return () => clearTimeout(submissionTimeoutRef.current);
  }, []);

  function pickFile(file: File | undefined): void {
    if (file === undefined) {
      return;
    }

    const validationError = validateAttachmentFile(file);

    if (validationError !== null) {
      setFileError(validationError);
      setChosenFile(null);
      return;
    }

    setFileError('');
    setChosenFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsDragOver(false);
    pickFile(event.dataTransfer.files?.[0]);
  }

  function handleSubmit(): void {
    if (!title.trim()) {
      setFormError('Informe o título do documento.');
      return;
    }

    if (!documentType) {
      setFormError('Selecione o tipo de documento.');
      return;
    }

    if (chosenFile === null) {
      setFormError('Selecione um arquivo.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    submissionTimeoutRef.current = setTimeout(() => {
      onSubmit({
        id: Date.now(),
        titulo: title.trim(),
        tipo: documentType,
        paciente,
        arquivo: { name: chosenFile.name, size: chosenFile.size },
        dataEnvio: formatCurrentDateTime(),
      });
      setIsSubmitting(false);
    }, 900);
  }

  return (
    <div className="_attachment-form" data-testid="attachment-form">
      <p className="_attachment-form-description">Preencha os campos abaixo para enviar um novo arquivo.</p>

      {formError && <div className="alert alert-danger _attachment-form-alert">{formError}</div>}

      <div className="form-group">
        <label className="form-label _attachment-form-label" htmlFor="attachment-form-title">
          Título
        </label>
        <input
          id="attachment-form-title"
          type="text"
          className="form-control"
          placeholder="Insira um nome para o documento"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

      <div className="form-group">
        <label className="form-label _attachment-form-label" htmlFor="attachment-form-document-type">
          Tipo de documento
        </label>
        <select
          id="attachment-form-document-type"
          className="custom-select"
          value={documentType}
          onChange={(event) => setDocumentType(event.target.value)}
        >
          <option value="">Selecione</option>
          {ATTACHMENT_DOCUMENT_TYPES.map((documentTypeOption) => (
            <option key={documentTypeOption.value} value={documentTypeOption.value}>
              {documentTypeOption.label}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label _attachment-form-label" htmlFor="attachment-form-patient">
          Paciente
        </label>
        <input
          id="attachment-form-patient"
          type="text"
          className="form-control _attachment-form-readonly"
          value={paciente}
          readOnly
        />
      </div>

      <div className="form-group">
        <div className="_attachment-form-file-label">
          <label className="form-label _attachment-form-label" htmlFor="attachment-form-file">
            Arquivo
          </label>
          <button
            type="button"
            className="_attachment-form-info-button"
            title="Formatos e limites aceitos"
            onClick={() => setIsInfoModalOpen(true)}
          >
            ?
          </button>
        </div>

        <div style={{ width: isMobile ? '90%' : uploadFieldWidth }}>
          <div
            className="_attachment-form-dropzone-wrapper"
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            {chosenFile ? (
              <div className="_attachment-form-chosen-file">
                <span className="_attachment-form-chosen-file-icon">
                  <AttachmentFileIcon />
                </span>
                <span className="_attachment-form-chosen-file-name">{chosenFile.name}</span>
                <span className="_attachment-form-chosen-file-size">{formatFileSize(chosenFile.size)}</span>
                <span className="_attachment-form-change-file">Trocar arquivo</span>
              </div>
            ) : (
              <div className={`_attachment-form-dropzone${isDragOver ? ' _attachment-form-dropzone--active' : ''}`}>
                {isMobile ? (
                  <span className="_attachment-form-dropzone-label">Toque para enviar</span>
                ) : (
                  <span className="_attachment-form-dropzone-label">
                    Arraste seus arquivos aqui
                    <br />
                    ou clique para selecionar
                  </span>
                )}
              </div>
            )}
          </div>

          {chosenFile && (
            <button
              type="button"
              className="_attachment-form-clear-file"
              disabled={isSubmitting}
              onClick={() => {
                setChosenFile(null);
                setFileError('');
              }}
            >
              Cancelar
            </button>
          )}
        </div>

        <input
          id="attachment-form-file"
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_ATTACHMENT_FILE_TYPES}
          className="_attachment-form-input"
          onChange={(event) => pickFile(event.target.files?.[0])}
        />

        {fileError && <small className="_attachment-form-file-error">{fileError}</small>}
      </div>

      <div className="form-group _attachment-form-date-group">
        <label className="form-label _attachment-form-label" htmlFor="attachment-form-date">
          Data de envio
        </label>
        <input
          id="attachment-form-date"
          type="text"
          className="form-control _attachment-form-readonly _attachment-form-date"
          value={sendingDate}
          readOnly
        />
      </div>

      <div className="_attachment-form-actions">
        <button
          type="button"
          className="_attachment-form-back"
          data-testid="attachment-form-back"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          ← Voltar
        </button>
        <button
          type="button"
          className="btn btn-primary _attachment-form-submit"
          data-testid="attachment-form-submit"
          disabled={isSubmitting}
          onClick={handleSubmit}
        >
          {isSubmitting ? 'Enviando...' : 'Anexar Arquivo'}
        </button>
      </div>

      {isInfoModalOpen && (
        <ModalPortal>
          <div
            className="_attachment-form-info-overlay"
            style={{ ...MODAL_OVERLAY, zIndex: 10006, background: 'rgba(34, 41, 47, 0.55)' }}
            onClick={() => setIsInfoModalOpen(false)}
          >
            <div className="_attachment-form-info-card _modal-enter" onClick={(event) => event.stopPropagation()}>
              <div className="_attachment-form-info-header">
                <h5 className="_attachment-form-info-title">Informações do arquivo</h5>
                <button type="button" className="_attachment-form-info-close" onClick={() => setIsInfoModalOpen(false)}>
                  ×
                </button>
              </div>
              <div className="_attachment-form-info-body">
                <div className="_attachment-form-info-group">
                  <div className="_attachment-form-info-label">Formatos aceitos</div>
                  <div className="_attachment-form-info-value">JPG/JPEG, PNG, PDF, MP4 e MOV</div>
                </div>
                <div>
                  <div className="_attachment-form-info-label">Limite por arquivo</div>
                  <div className="_attachment-form-info-value">
                    {MAXIMUM_MEDIA_FILE_SIZE_LABEL} para imagens e PDFs
                    <br />
                    {MAXIMUM_VIDEO_FILE_SIZE_LABEL} para vídeos
                  </div>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
