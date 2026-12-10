'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import Stars from './Stars';
import ModalPortal from '@/components/ui/ModalPortal';
import type { EvaluationModalProps } from './EvaluationModal.interface';

export default function EvaluationModal({ record, onClose, onSave }: EvaluationModalProps): ReactElement {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  function handleSave(): void {
    if (rating === 0) return;

    setIsSaving(true);

    setTimeout(() => {
      onSave(record.uuid, { rating, comment });
      setIsSaving(false);
      onClose();
    }, 400);
  }

  return (
    <ModalPortal>
      <div style={{ ...MODAL_OVERLAY, zIndex: 1060, padding: '16px' }} onClick={onClose}>
        <div
          className="_modal-enter"
          style={{
            background: '#fff',
            borderRadius: '16px',
            padding: '28px',
            width: '100%',
            maxWidth: '420px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <h5 style={{ fontWeight: 700, marginBottom: '4px' }}>Avaliar consulta</h5>
          <p style={{ fontSize: '13px', color: '#6e6b7b', marginBottom: '20px' }}>
            Dr(a) {record.professional.name} — {record.professional.specialties[0].name}
          </p>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Sua nota</label>
            <Stars value={rating} onChange={setRating} size={32} />
            {rating === 0 && (
              <small style={{ color: '#ea5455', display: 'block', marginTop: '4px' }}>
                Selecione uma nota para continuar
              </small>
            )}
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
              Comentário <span style={{ color: '#aaa', fontWeight: 400 }}>(opcional)</span>
            </label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Compartilhe sua experiência..."
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              style={{ resize: 'none', fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button className="btn btn-outline-secondary btn-sm" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={rating === 0 || isSaving}>
              {isSaving ? 'Salvando...' : 'Enviar avaliação'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
