'use client';

import type { ReactElement } from 'react';
import SkeletonReferralList from '@/components/features/schedule/SkeletonReferralList';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import styles from './ReferralModal.module.scss';
import type { ReferralModalProps } from './ReferralModal.interface';

export default function ReferralModal({
  open,
  loadingReferrals,
  pendingReferrals,
  referralId,
  onClose,
  onAvulsa,
  onSelectReferral,
  onConfirm,
}: ReferralModalProps): ReactElement | null {
  if (!open) {
    return null;
  }

  function renderEmptyState(): ReactElement {
    return (
      <div
        className="_referral-empty-state"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
          marginTop: 8,
          padding: '0 0 18px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            padding: '12px 14px',
            border: '1px solid #e0e0e0',
            borderRadius: 8,
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <p style={{ color: '#666', fontSize: 14, margin: 0 }}>Você não possui encaminhamentos disponíveis.</p>
        </div>
        <p style={{ color: '#666', fontSize: 14, margin: 0 }}>
          Solicite um encaminhamento médico para agendar esta especialidade, ou:
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <button
            onClick={onAvulsa}
            style={{
              borderRadius: 24,
              padding: '10px 28px',
              fontWeight: 600,
              background: 'linear-gradient(90deg, #4daab6 0%, #461bef 100%)',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Adquirir consulta avulsa
          </button>
        </div>
      </div>
    );
  }

  function renderReferralList(): ReactElement {
    return (
      <div
        style={{
          maxHeight: 300,
          overflowY: 'auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '18px 0',
        }}
      >
        {pendingReferrals.map((referral) => {
          const isSelected = referralId === referral.uuid;
          const shouldAnimateSnake = pendingReferrals.length === 1 || isSelected;

          return (
            <div
              key={referral.uuid}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              onClick={() => onSelectReferral(referral)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') {
                  return;
                }

                event.preventDefault();
                onSelectReferral(referral);
              }}
              className={shouldAnimateSnake ? styles.snakeCard : undefined}
              style={{
                padding: '12px 14px',
                border: `1px solid ${isSelected ? '#4daab6' : '#e0e0e0'}`,
                borderRadius: 8,
                marginBottom: 8,
                cursor: 'pointer',
                background: isSelected ? '#f0f9ff' : 'transparent',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(event) => {
                if (!isSelected) event.currentTarget.style.background = '#f8f9fa';
              }}
              onMouseLeave={(event) => {
                if (!isSelected) event.currentTarget.style.background = 'transparent';
              }}
            >
              {shouldAnimateSnake && (
                <>
                  <span aria-hidden="true" className={`${styles.snake} ${styles.top}`} />
                  <span aria-hidden="true" className={`${styles.snake} ${styles.right}`} />
                  <span aria-hidden="true" className={`${styles.snake} ${styles.bottom}`} />
                  <span aria-hidden="true" className={`${styles.snake} ${styles.left}`} />
                </>
              )}
              <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: 15, color: '#333' }}>
                {referral.specialty?.name || 'Especialidade não informada'}
              </p>
              <p style={{ margin: 0, color: '#666', fontSize: 13 }}>Criado em: {referral.createdAt}</p>
            </div>
          );
        })}
      </div>
    );
  }

  function renderReferralContent(): ReactElement {
    if (loadingReferrals) {
      return <SkeletonReferralList />;
    }

    if (pendingReferrals.length === 0) {
      return renderEmptyState();
    }

    return renderReferralList();
  }

  return (
    <ModalPortal>
      <div
        style={{ ...MODAL_OVERLAY, zIndex: 9999, padding: '14px' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="referral-modal-title"
      >
        <div
          className="_modal-enter"
          style={{
            background: '#fff',
            borderRadius: 24,
            width: '100%',
            maxWidth: 500,
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            overflow: 'hidden',
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '22px 20px',
              borderBottom: '1px solid #eee',
            }}
          >
            <h6 id="referral-modal-title" style={{ margin: 0, fontWeight: 700, fontSize: 16, color: '#333' }}>
              Selecionar Encaminhamento
            </h6>
            <button
              type="button"
              autoFocus
              aria-label="Fechar seleção de encaminhamento"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '10px',
                lineHeight: 1,
                color: '#5e5873',
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <p style={{ fontSize: 14, color: '#666', marginBottom: 12 }}>
              Selecione um encaminhamento médico.
              <br />
              <br />A especialidade do encaminhamento será encontrada automaticamente:
            </p>

            {renderReferralContent()}
          </div>

          {!loadingReferrals && pendingReferrals.length > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 12,
                padding: '20px 20px',
                borderTop: '1px solid #eee',
              }}
            >
              <button
                onClick={onClose}
                style={{
                  borderRadius: 24,
                  padding: '8px 24px',
                  fontWeight: 600,
                  background: 'transparent',
                  border: '1px solid #ccc',
                  color: '#666',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                Cancelar
              </button>
              <button
                onClick={onConfirm}
                disabled={!referralId}
                className="btn btn-primary btn-sm _referral-confirm-btn"
                style={{
                  borderRadius: 24,
                  padding: '8px 24px',
                  fontWeight: 600,
                  color: '#fff',
                  cursor: referralId ? 'pointer' : 'default',
                  fontSize: 14,
                }}
              >
                Confirmar
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
