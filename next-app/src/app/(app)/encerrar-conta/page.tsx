'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import {
  ACCOUNT_CLOSURE_CONFIRMATION_WORD,
  ACCOUNT_CLOSURE_CONSEQUENCES,
  ENCERRAR_CONTA_BRAND_COLOR,
} from './encerrar-conta.constants';

export default function EncerrarContaPage(): ReactElement {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmationWord, setConfirmationWord] = useState('');
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const canCloseAccount =
    password.trim() !== '' &&
    confirmationWord.trim().toLowerCase() === ACCOUNT_CLOSURE_CONFIRMATION_WORD &&
    hasAcceptedTerms;

  if (hasSubmitted) {
    return (
      <div style={{ maxWidth: 560, margin: '28px auto', textAlign: 'center', padding: '0 16px' }}>
        <div className="card" style={{ border: `1px solid ${ENCERRAR_CONTA_BRAND_COLOR}33`, padding: '40px 24px' }}>
          <div style={{ marginBottom: '16px' }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke={ENCERRAR_CONTA_BRAND_COLOR}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h5 style={{ fontWeight: 700, color: '#5e5873', marginBottom: '8px' }}>Solicitação recebida</h5>
          <p style={{ fontSize: '14px', color: '#6e6b7b', marginBottom: '24px' }}>
            Sua solicitação de encerramento de conta foi registrada. Nossa equipe entrará em contato em até{' '}
            <strong>5 dias úteis</strong> para concluir o processo.
          </p>
          <button className="btn btn-primary" onClick={() => router.push('/meus-dados')}>
            Voltar para Meus Dados
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '42px' }}>
      <p style={{ fontSize: '14px', color: '#5e5873', fontWeight: 600, lineHeight: 1.7, marginBottom: '20px' }}>
        Para solicitar o encerramento definitivo da sua conta e a exclusão dos seus dados pessoais armazenados em nosso
        sistema, conforme previsto na LGPD, revise e confirme as informações abaixo.
      </p>

      <div
        style={{
          background: '#fff8f8',
          border: '1.5px solid #fca5a5',
          borderRadius: '10px',
          padding: '16px 20px',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ea5455"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span style={{ fontWeight: 700, color: '#ea5455', fontSize: '14px', textAlign: 'justify' }}>Atenção</span>
        </div>

        <p style={{ margin: '0 0 4px', fontSize: '13px', color: '#ea5455', fontWeight: 600, textAlign: 'justify' }}>
          Esta solicitação é irreversível.
        </p>
        <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#6e6b7b', textAlign: 'justify' }}>Ao confirmar:</p>

        <div style={{ background: '#fff', border: '1px solid #fca5a5', borderRadius: '8px', padding: '14px 16px' }}>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ACCOUNT_CLOSURE_CONSEQUENCES.map((consequence) => (
              <li
                key={consequence}
                style={{ fontSize: '13px', color: '#ea5455', lineHeight: 1.6, textAlign: 'justify' }}
              >
                {consequence}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="_encerrar-fields">
        <div className="form-group" style={{ marginBottom: '16px' }}>
          <label className="form-label" style={{ fontWeight: 600, color: '#5e5873' }}>
            Senha atual
          </label>
          <input
            type="password"
            className="form-control"
            placeholder="Digite sua senha atual"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: '28px' }}>
          <label className="form-label" style={{ fontWeight: 600, color: '#5e5873' }}>
            Digite a palavra <em>encerrar</em> para confirmar
          </label>
          <input
            type="text"
            className="form-control"
            placeholder="encerrar"
            value={confirmationWord}
            onChange={(event) => setConfirmationWord(event.target.value)}
          />
        </div>
      </div>

      <label className="_encerrar-consent">
        <input
          type="checkbox"
          checked={hasAcceptedTerms}
          onChange={(event) => setHasAcceptedTerms(event.target.checked)}
          data-testid="encerrar-consent-checkbox"
        />
        <span>
          Confirmo que compreendo as consequências do encerramento da minha conta e da solicitação de exclusão dos meus
          dados pessoais. Concordo e reconheço, portanto, que não mais terei acesso aos pedidos, serviços, benefícios,
          créditos, funcionalidades e demais recursos vinculados à minha conta, inclusive aqueles ainda pendentes de
          utilização, conclusão, resgate ou disponibilização.
        </span>
      </label>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button className="btn btn-outline-secondary" onClick={() => router.push('/meus-dados')}>
          Cancelar
        </button>
        <button
          className="btn btn-danger"
          disabled={!canCloseAccount}
          onClick={() => setHasSubmitted(true)}
          style={{
            background: '#ea5455',
            borderColor: '#ea5455',
            opacity: canCloseAccount ? 1 : 0.5,
            textAlign: 'center',
            lineHeight: 1.4,
          }}
        >
          Encerrar Conta
          <br />e Excluir meus Dados
        </button>
      </div>
    </div>
  );
}
