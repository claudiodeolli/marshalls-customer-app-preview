'use client';

import { useRef, useState } from 'react';
import type { ChangeEvent, ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import {
  MODAL_OVERLAY,
  MODAL_CARD,
  MODAL_BODY,
  MODAL_TITLE,
  MODAL_TEXT_MUTED,
  MODAL_ACTIONS,
  MODAL_BUTTON,
} from '@/components/ui/modalScale';
import type { AttachDocumentsModalProps } from './AttachDocumentsModal.interface';

export default function AttachDocumentsModal({
  open,
  onClose,
  onContinue,
}: AttachDocumentsModalProps): ReactElement | null {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  if (!open) return null;

  function handleContinue(): void {
    onContinue(files);
    setFiles([]);
  }

  function handleClose(): void {
    setFiles([]);
    onClose();
  }

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>): void {
    setFiles(Array.from(event.target.files ?? []));
  }

  return (
    <ModalPortal>
      <div style={{ ...MODAL_OVERLAY, zIndex: 9998 }}>
        <div className="card mb-0 _modal-enter _app-modal-card" style={MODAL_CARD}>
          <div className="card-body" style={MODAL_BODY}>
            <h5 className="_modal-title" style={MODAL_TITLE}>
              Anexar documentos?
            </h5>
            <p style={{ ...MODAL_TEXT_MUTED, marginBottom: '17.5px' }}>
              Deseja anexar algum arquivo para ser avaliado pelo médico durante o atendimento?
            </p>

            <input ref={inputRef} type="file" multiple style={{ display: 'none' }} onChange={handleFileSelection} />
            <button
              className="btn btn-outline-secondary"
              style={{ ...MODAL_BUTTON, width: '100%' }}
              onClick={() => inputRef.current?.click()}
            >
              Escolher arquivos
            </button>

            {files.length > 0 && (
              <ul style={{ ...MODAL_TEXT_MUTED, listStyle: 'none', padding: 0, margin: '14px 0 0' }}>
                {files.map((file, fileIndex) => (
                  <li key={fileIndex}>{file.name}</li>
                ))}
              </ul>
            )}

            <div style={MODAL_ACTIONS}>
              <button className="btn btn-outline-secondary" style={MODAL_BUTTON} onClick={handleClose}>
                Voltar
              </button>
              <button className="btn btn-success" style={MODAL_BUTTON} onClick={handleContinue}>
                {files.length > 0 ? 'Anexar e entrar' : 'Entrar sem anexar'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
