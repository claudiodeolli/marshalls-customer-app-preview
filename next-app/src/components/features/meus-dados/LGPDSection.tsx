'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import { LGPD_SECTION_BRAND_COLOR } from './LGPDSection.constants';

export default function LGPDSection(): ReactElement {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  function openModal(): void {
    setIsModalOpen(true);
  }

  function closeModal(): void {
    setIsModalOpen(false);
  }

  return (
    <>
      <div
        className="card mt-2 _lgpd-card mb-2 mb-sm-3"
        style={{
          border: `1px solid ${LGPD_SECTION_BRAND_COLOR}33`,
          cursor: 'pointer',
          transition: 'box-shadow 0.2s, border-color 0.2s',
        }}
        onClick={openModal}
        onMouseEnter={(event) => {
          event.currentTarget.style.boxShadow = `0 4px 16px ${LGPD_SECTION_BRAND_COLOR}22`;
          event.currentTarget.style.borderColor = LGPD_SECTION_BRAND_COLOR;
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.boxShadow = '';
          event.currentTarget.style.borderColor = `${LGPD_SECTION_BRAND_COLOR}33`;
        }}
      >
        <div className="card-body" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <span style={{ color: LGPD_SECTION_BRAND_COLOR, flexShrink: 0, marginTop: '2px' }}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
            <div style={{ flex: 1 }}>
              <p
                style={{
                  margin: 0,
                  fontWeight: 600,
                  color: LGPD_SECTION_BRAND_COLOR,
                  fontSize: '17.99px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <span>Privacidade e proteção dos seus dados</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={LGPD_SECTION_BRAND_COLOR}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ flexShrink: 0 }}
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </p>
            </div>
          </div>
          <p
            className="_lgpd-desc"
            style={{
              margin: '12px 0 0',
              fontWeight: 700,
              fontSize: '14px',
              color: LGPD_SECTION_BRAND_COLOR,
              lineHeight: 1.6,
              textAlign: 'justify',
            }}
          >
            Sua privacidade é importante para nós. Revise como tratamos e protegemos seus dados pessoais, em
            conformidade com a Lei Geral de Proteção de Dados (LGPD – Lei nº 13.709/2018).
          </p>
        </div>
      </div>

      {isModalOpen && (
        <ModalPortal>
          <div
            style={{
              ...MODAL_OVERLAY,
              zIndex: 10000,
              background: 'rgba(34,41,47,0.55)',
              padding: '16px',
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setIsModalOpen(false);
            }}
          >
            <div
              className="_modal-enter"
              style={{
                background: '#fff',
                borderRadius: '12px',
                width: '100%',
                maxWidth: 540,
                boxShadow: '0 12px 40px rgba(34,41,47,0.25)',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: '90vh',
              }}
            >
              <div
                style={{
                  padding: '18px 24px 16px',
                  borderBottom: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <h5 style={{ margin: 0, fontWeight: 700, color: LGPD_SECTION_BRAND_COLOR, fontSize: '16px' }}>
                  Política de Privacidade – MarshallsMed
                </h5>
                <button
                  onClick={closeModal}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#aaa',
                    fontSize: '24px',
                    lineHeight: 1,
                    padding: '0 4px',
                  }}
                >
                  ×
                </button>
              </div>

              <div
                style={{ padding: '20px 24px', overflowY: 'auto', fontSize: '13px', color: '#5e5873', lineHeight: 1.7 }}
              >
                <p style={{ marginBottom: '8px' }}>
                  <strong>Última atualização:</strong> 22/06/2026
                </p>
                <p style={{ marginBottom: '16px' }}>
                  <strong>Aceita por você em:</strong> 22/06/2026
                </p>

                <p>
                  <strong>Por que coletamos seus dados?</strong>
                </p>
                <p>
                  Coletamos seus dados pessoais com a finalidade de prestar os serviços de saúde contratados, incluindo
                  o agendamento de consultas, emissão de documentos médicos e comunicações relacionadas ao seu
                  atendimento.
                </p>

                <p>
                  <strong>Base legal</strong>
                </p>
                <p>
                  Os dados são tratados com base no consentimento do titular e no cumprimento de obrigação legal ou
                  regulatória, conforme o Art. 7º da Lei nº 13.709/2018.
                </p>

                <p>
                  <strong>Seus direitos</strong>
                </p>
                <p>
                  Você tem direito à confirmação da existência de tratamento, acesso aos dados, correção, anonimização,
                  portabilidade, eliminação e revogação do consentimento, conforme Art. 18 da LGPD.
                </p>

                <p style={{ marginBottom: 0 }}>
                  Para exercer seus direitos, entre em contato pelo canal de atendimento disponível na plataforma.
                </p>
              </div>

              <div
                style={{
                  padding: '12px 24px 20px',
                  borderTop: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  flexShrink: 0,
                }}
              >
                <button className="btn btn-primary" style={{ padding: '8px 24px' }} onClick={closeModal}>
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
