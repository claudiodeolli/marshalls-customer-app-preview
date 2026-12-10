'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import EmailInput from '@/components/features/meus-dados/EmailInput';
import { isValidCpf } from '@/lib/cpf';
import { fetchViaCEP } from '@/lib/viaCep';
import ModalPortal from '@/components/ui/ModalPortal';
import {
  BRAZILIAN_STATE_OPTIONS,
  INVALID_CPF_MESSAGE,
  MOCK_PAYMENT_TRANSACTION_UUID,
  PAYMENT_SECTION_STYLE,
  PAYMENT_SECTION_TITLE_STYLE,
  PAYMENT_SIMULATION_DELAY_IN_MILLISECONDS,
} from './PaymentModal.constants';
import type { PaymentModalProps } from './PaymentModal.interface';

function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;

  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);

  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function maskCep(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 5) return digits;

  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function maskCardNumber(value: string): string {
  return value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})(?=.)/g, '$1 ');
}

function maskExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function maskCvv(value: string): string {
  return value.replace(/\D/g, '').slice(0, 3);
}

export default function PaymentModal({
  open,
  onClose,
  onSuccess,
  alertMessage,
  price = 0,
  specialty,
}: PaymentModalProps): ReactElement | null {
  const [loading, setLoading] = useState<boolean>(false);
  const [birthday, setBirthday] = useState<string>('');
  const [cpf, setCpf] = useState<string>('');
  const [nome, setNome] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [estado, setEstado] = useState<string>('');
  const [cidade, setCidade] = useState<string>('');
  const [endereco, setEndereco] = useState<string>('');
  const [numero, setNumero] = useState<string>('');
  const [bairro, setBairro] = useState<string>('');
  const [cep, setCep] = useState<string>('');
  const [cpfError, setCpfError] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardholder, setCardholder] = useState<string>('');
  const [expiry, setExpiry] = useState<string>('');
  const [cvv, setCvv] = useState<string>('');

  async function handleCepChange(rawValue: string): Promise<void> {
    setCep(maskCep(rawValue));

    const digits = rawValue.replace(/\D/g, '');

    if (digits.length !== 8) {
      return;
    }

    const address = await fetchViaCEP(digits);

    if (address === null) {
      return;
    }

    setEndereco(address.logradouro);
    setBairro(address.bairro);
    setCidade(address.cidade);
    setEstado(address.estado);
  }

  async function handleSubmit(): Promise<void> {
    if (loading) return;

    if (!isValidCpf(cpf)) {
      setCpfError(INVALID_CPF_MESSAGE);
      return;
    }

    setLoading(true);

    await new Promise<void>((resolve) => {
      setTimeout(resolve, PAYMENT_SIMULATION_DELAY_IN_MILLISECONDS);
    });

    setLoading(false);
    onSuccess({ approveAdditionalPayment: true, rdpayTransactionUuid: MOCK_PAYMENT_TRANSACTION_UUID });
  }

  if (!open) return null;

  return (
    <ModalPortal>
      <div style={{ ...MODAL_OVERLAY, zIndex: 1050, padding: '16px' }} onClick={onClose}>
        <div
          className="_modal-enter"
          style={{
            position: 'relative',
            background: '#fff',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
            width: '100%',
            maxWidth: '800px',
            minWidth: '330px',
            maxHeight: '90vh',
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '32px',
          }}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            onClick={onClose}
            style={{
              cursor: 'pointer',
              position: 'absolute',
              right: '16px',
              top: '16px',
              color: '#94a3b8',
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </div>

          <div style={{ padding: '20px 0' }}>
            <h5 style={{ textAlign: 'center', fontWeight: 'bold', color: '#1e293b', marginBottom: '24px' }}>
              Finalizar Pagamento
            </h5>

            {alertMessage && (
              <div
                style={{
                  backgroundColor: '#fef2f2',
                  padding: '16px',
                  borderRadius: '8px',
                  marginBottom: '24px',
                  marginRight: '12px',
                  marginLeft: '12px',
                  color: '#dc2626',
                  border: '1px solid #fecaca',
                }}
              >
                <p style={{ margin: 0 }}>{alertMessage}</p>
              </div>
            )}

            <div style={{ maxWidth: '700px', margin: '0 auto' }}>
              <div
                style={{
                  ...PAYMENT_SECTION_STYLE,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '16px',
                  marginBottom: '24px',
                }}
              >
                <div>
                  {specialty ? (
                    <>
                      <p style={{ fontSize: '13px', margin: 0 }}>Valor a pagar:</p>
                      <p style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>{specialty.name}</p>
                    </>
                  ) : (
                    <p style={{ fontSize: '17px', fontWeight: 600, margin: 0 }}>Valor a pagar:</p>
                  )}
                </div>
                <p style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>R$ {price.toFixed(2).replace('.', ',')}</p>
              </div>

              <div style={PAYMENT_SECTION_STYLE}>
                <p style={PAYMENT_SECTION_TITLE_STYLE}>Dados Pessoais</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        Data de Nascimento
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={birthday}
                        onChange={(event) => setBirthday(event.target.value)}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        CPF
                      </label>
                      <input
                        className={`form-control${cpfError ? ' is-invalid' : ''}`}
                        placeholder="Digite somente números"
                        value={cpf}
                        onChange={(event) => {
                          setCpf(maskCpf(event.target.value));
                          setCpfError('');
                        }}
                        onBlur={() => {
                          if (cpf !== '' && !isValidCpf(cpf)) setCpfError(INVALID_CPF_MESSAGE);
                        }}
                      />
                      {cpfError && <div className="invalid-feedback">{cpfError}</div>}
                    </div>
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '13px' }}>
                      Nome
                    </label>
                    <input
                      className="form-control"
                      placeholder="Digite seu nome..."
                      value={nome}
                      onChange={(event) => setNome(event.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '13px' }}>
                      Email
                    </label>
                    <EmailInput placeholder="Digite seu email..." value={email} onChange={setEmail} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '13px' }}>
                      Telefone
                    </label>
                    <input
                      className="form-control"
                      placeholder="Digite somente números"
                      value={phone}
                      onChange={(event) => setPhone(maskPhone(event.target.value))}
                    />
                  </div>
                </div>
              </div>

              <div style={PAYMENT_SECTION_STYLE}>
                <p style={PAYMENT_SECTION_TITLE_STYLE}>Endereço</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        Estado
                      </label>
                      <select
                        className="custom-select"
                        value={estado}
                        onChange={(event) => setEstado(event.target.value)}
                      >
                        <option value="">Selecione...</option>
                        {BRAZILIAN_STATE_OPTIONS.map(([stateInitials, stateName]) => (
                          <option key={stateInitials} value={stateInitials}>
                            {stateName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        Cidade
                      </label>
                      <input
                        className="form-control"
                        placeholder="Digite o nome da sua cidade..."
                        value={cidade}
                        onChange={(event) => setCidade(event.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '13px' }}>
                      Endereço
                    </label>
                    <input
                      className="form-control"
                      placeholder="Digite seu endereço..."
                      value={endereco}
                      onChange={(event) => setEndereco(event.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        Número
                      </label>
                      <input
                        className="form-control"
                        placeholder="Número da residência..."
                        value={numero}
                        onChange={(event) => setNumero(event.target.value)}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        Bairro
                      </label>
                      <input
                        className="form-control"
                        placeholder="Nome do seu bairro..."
                        value={bairro}
                        onChange={(event) => setBairro(event.target.value)}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        CEP
                      </label>
                      <input
                        className="form-control"
                        placeholder="Digite somente números"
                        value={cep}
                        onChange={(event) => handleCepChange(event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div style={PAYMENT_SECTION_STYLE}>
                <p style={PAYMENT_SECTION_TITLE_STYLE}>Dados do Cartão</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '13px' }}>
                      Número do cartão
                    </label>
                    <input
                      className="form-control"
                      placeholder="Digite somente números"
                      value={cardNumber}
                      onChange={(event) => setCardNumber(maskCardNumber(event.target.value))}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '13px' }}>
                      Nome do titular
                    </label>
                    <input
                      className="form-control"
                      placeholder="Digite o nome impresso no cartão"
                      value={cardholder}
                      onChange={(event) => setCardholder(event.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        Validade
                      </label>
                      <input
                        className="form-control"
                        placeholder="Digite somente números"
                        value={expiry}
                        onChange={(event) => setExpiry(maskExpiry(event.target.value))}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="form-label" style={{ fontSize: '13px' }}>
                        CVV
                      </label>
                      <input
                        className="form-control"
                        placeholder="Digite somente números"
                        value={cvv}
                        onChange={(event) => setCvv(maskCvv(event.target.value))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  width: '100%',
                  marginTop: '6px',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: 600,
                  ...(loading ? { backgroundColor: '#94a3b8', borderColor: '#94a3b8' } : {}),
                }}
              >
                {loading ? 'Processando...' : 'Finalizar pagamento'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
