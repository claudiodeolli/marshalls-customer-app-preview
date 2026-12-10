'use client';

import { USER } from '@/data/user';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { useAuth } from '@/lib/AuthContext';
import AttendanceFlowModal from '@/components/features/atendimento/AttendanceFlowModal';

export default function PlantaoPage(): ReactElement {
  const { user } = useAuth();
  const [consultationUrl, setConsultationUrl] = useState<string | null>(null);
  const [loadingState, setLoadingState] = useState<'media' | null>(null);
  const [hasMediaError, setHasMediaError] = useState(false);
  const [isAttendanceFlowOpen, setIsAttendanceFlowOpen] = useState(false);
  const patientName = `${user?.name ?? 'João da Silva'} – Titular`;

  function openAttendanceFlow(): void {
    setIsAttendanceFlowOpen(true);
  }

  function finishAttendanceFlow(): void {
    setIsAttendanceFlowOpen(false);
    startAttendance();
  }

  function closeAttendanceFlow(): void {
    setIsAttendanceFlowOpen(false);
  }

  async function startAttendance(): Promise<void> {
    if (loadingState === 'media') return;

    setConsultationUrl(null);
    setHasMediaError(false);
    setLoadingState('media');

    try {
      await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch {
      setHasMediaError(true);
    }

    await new Promise((resolve) => setTimeout(resolve, 800));
    setConsultationUrl('mock');
    setLoadingState(null);
  }

  function closeConsultation(): void {
    setConsultationUrl(null);
    setLoadingState(null);
  }

  return (
    <div className="_plantao-page" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 224px)' }}>
      <h4 style={{ fontWeight: '600', fontSize: '17.5px', color: '#5e5873', marginBottom: '21px', lineHeight: '1.5' }}>
        <span className="_hidden-desktop">
          <span className="_plantao-name">{USER.firstName}</span>, inicie seu atendimento médico <br /> online de forma
          segura
        </span>
        <span className="_hidden-mobile">Inicie seu atendimento médico online de forma segura</span>
      </h4>

      {hasMediaError && (
        <div className="alert alert-warning mb-2" style={{ borderRadius: '8px', fontSize: '14px' }}>
          O acesso à câmera e/ou ao microfone está bloqueado. Verifique as permissões no seu navegador e tente
          novamente.
        </div>
      )}

      <div
        className="card"
        style={{
          flex: '1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: '28px',
        }}
      >
        {consultationUrl !== null ? (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #0d1b2a, #1b2a3b)',
              color: '#fff',
              gap: '21px',
            }}
          >
            <div style={{ opacity: 0.7 }}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M23 7 16 12 23 17V7z" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </div>
            <p style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Sala de Teleconsulta</p>
            <p style={{ margin: 0, fontSize: '14px', opacity: 0.6 }}>Aguardando o médico entrar na sala...</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: '#28c76f',
                  display: 'inline-block',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
              />
              <span style={{ fontSize: '13px', opacity: 0.8, color: '#28c76f' }}>Conectado</span>
            </div>
            <button
              className="btn btn-outline-secondary btn-sm"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)', marginTop: '14px' }}
              onClick={closeConsultation}
            >
              Encerrar atendimento
            </button>
          </div>
        ) : loadingState === 'media' ? (
          <div className="spinner-border text-primary" style={{ width: '49px', height: '49px' }} />
        ) : (
          <>
            <div className="_plantao-mobile-hint">
              <p>Toque no botão abaixo para iniciar</p>
              <div style={{ animation: 'fade_down 2.6s ease-in-out infinite', display: 'inline-flex' }}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="40"
                  height="40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="7 8 12 13 17 8" />
                  <polyline points="7 13 12 18 17 13" />
                </svg>
              </div>
            </div>
            <button
              className="btn btn-primary _start-btn"
              onClick={openAttendanceFlow}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '20px',
                padding: '27px 28px',
                fontSize: '18px',
                borderRadius: '100px',
                fontWeight: '600',
                letterSpacing: '0.3px',
                whiteSpace: 'nowrap',
                boxShadow: '0px 0px 4px 0px rgba(0,0,0,0.5)',
              }}
            >
              <span className="plantao-pulse-dot" style={{ width: '10px', height: '10px', flexShrink: 0 }} />
              Iniciar atendimento
            </button>
          </>
        )}
      </div>

      {isAttendanceFlowOpen && (
        <AttendanceFlowModal
          paciente={patientName}
          headerTitle="Iniciando Pronto Atendimento"
          onClose={closeAttendanceFlow}
          onFinish={finishAttendanceFlow}
        />
      )}
    </div>
  );
}
