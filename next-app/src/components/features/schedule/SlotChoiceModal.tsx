import type { ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import type { SlotChoiceModalProps } from './SlotChoiceModal.interface';

export default function SlotChoiceModal({
  show,
  onClose,
  onAgendarAgora,
  onAgendarDepois,
  mensagem = (
    <>
      Você não precisa escolher o dia e horário agora, pode fazer isso depois.
      <br />
      <br />
      Mas, se preferir, vá em frente e selecione agora mesmo o dia e horário da sua consulta avulsa.
    </>
  ),
  rotuloPrimario = 'Escolher agora',
  rotuloSecundario = (
    <>
      Escolher depois, <br />
      continuar para o pagamento
    </>
  ),
  testId,
}: SlotChoiceModalProps): ReactElement | null {
  if (!show) {
    return null;
  }

  return (
    <ModalPortal>
      <div
        onClick={onClose}
        style={{
          ...MODAL_OVERLAY,
          zIndex: 9999,
          background: 'rgba(0,0,0,0.45)',
          padding: '14px',
        }}
      >
        <div
          className="_modal-enter"
          data-testid={testId}
          onClick={(event) => event.stopPropagation()}
          style={{
            background: '#fff',
            borderRadius: 12,
            width: '100%',
            maxWidth: 420,
            boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            padding: '28px 24px 24px',
            textAlign: 'center',
          }}
        >
          <p style={{ fontSize: 15, color: '#5e5873', lineHeight: 1.6, marginBottom: 20 }}>{mensagem}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              onClick={onAgendarAgora}
              className="btn btn-primary"
              style={{
                width: '100%',
                borderRadius: 24,
                fontWeight: 700,
                padding: '10px',
                lineHeight: 1.5,
                border: '1.5px solid transparent',
              }}
            >
              {rotuloPrimario}
            </button>
            <button
              onClick={onAgendarDepois}
              style={{
                width: '100%',
                background: 'none',
                border: '1.5px solid #ebe9f1',
                borderRadius: 24,
                fontWeight: 600,
                fontSize: 14,
                color: '#6e6b7b',
                cursor: 'pointer',
                padding: '10px',
                lineHeight: 1.5,
              }}
            >
              {rotuloSecundario}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
