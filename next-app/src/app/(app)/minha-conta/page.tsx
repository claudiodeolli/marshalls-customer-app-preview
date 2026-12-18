'use client';

import { useState, Fragment } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import Image from 'next/image';
import Modal from '@/components/ui/Modal';
import { assetPath } from '@/lib/assetPath';
import { MastercardIcon, AlertTriangle } from '@/components/features/minha-conta/icons';
import SituacaoBadge from '@/components/features/minha-conta/SituacaoBadge';
import SkeletonPaymentsTable from '@/components/features/minha-conta/SkeletonPaymentsTable';
import SkeletonPlanCard from '@/components/features/minha-conta/SkeletonPlanCard';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import EmailInput from '@/components/features/meus-dados/EmailInput';
import PhoneInput from '@/components/features/meus-dados/PhoneInput';
import ParentescoSelect from '@/components/features/meus-dados/ParentescoSelect';
import EmojiIcon from '@/components/ui/EmojiIcon';
import { isValidCpf } from '@/lib/cpf';
import { fetchViaCEP } from '@/lib/viaCep';
import { documentUrl } from '@/lib/documentUrl';
import {
  BIRTH_DATE_MESSAGES,
  CEP_NOT_FOUND_MESSAGE,
  DEPENDENT_MAXIMUM_COUNT,
  DEPENDENT_REQUIRED_FIELDS_MESSAGE,
  EMPTY_DEPENDENT,
  EMPTY_PAYMENT_CARD,
  GENDERED_PARENTESCO,
  GENDER_OPTIONS,
  INVALID_CPF_MESSAGE,
  MOCK_PAYMENTS,
  PARENTESCO_OPTIONS,
  PLAN_INFORMATION,
  REQUIRED_DEPENDENT_FIELDS,
  SINGLE_PURCHASE_HEADERS,
  SINGLE_PURCHASE_PAYMENTS,
  SUBSCRIPTION_HEADERS,
  SUBSCRIPTION_INFORMATION,
} from './minha-conta.constants';
import type {
  DependentField,
  DependentFieldErrors,
  DependentFormValues,
  PaymentCardForm,
  PlanChangeDirection,
  PlanChangeStep,
  SubscriptionPlanType,
  SubscriptionTab,
} from './minha-conta.interface';

function maskCpf(cpfValue: string): string {
  const digits = cpfValue.replace(/\D/g, '').slice(0, 11);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;

  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function maskDate(dateValue: string): string {
  const digits = dateValue.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function maskCep(cepValue: string): string {
  const digits = cepValue.replace(/\D/g, '').slice(0, 8);

  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

function getBirthDateError(dateValue: string): string {
  const [dayPart, monthPart, yearPart] = dateValue.split('/');

  if (dayPart === undefined || monthPart === undefined || yearPart === undefined) {
    return BIRTH_DATE_MESSAGES.incomplete;
  }

  if (dayPart.length === 0 || monthPart.length === 0 || yearPart.length < 4) {
    return BIRTH_DATE_MESSAGES.incomplete;
  }

  const monthNumber = Number(monthPart);
  const yearNumber = Number(yearPart);

  if (monthNumber > 12) return BIRTH_DATE_MESSAGES.invalidMonth;
  if (yearNumber > new Date().getFullYear()) return BIRTH_DATE_MESSAGES.invalidYear;

  const birthDate = new Date(yearNumber, monthNumber - 1, Number(dayPart));

  if (Number.isNaN(birthDate.getTime()) || birthDate > new Date()) return BIRTH_DATE_MESSAGES.invalidOrFuture;

  return '';
}

function getDisplayParentesco(parentesco: string, genero: string): string {
  const genderMap = GENDERED_PARENTESCO[parentesco];

  if (genderMap === undefined) return parentesco;

  return genderMap[genero] ?? parentesco;
}

function getMaskedCpf(cpfValue: string): string {
  const digits = cpfValue.replace(/\D/g, '');

  return `CPF •••.•••.•••-${digits.slice(-2)}`;
}

export default function MinhaContaPage(): ReactElement {
  const [planType, setPlanType] = useState<SubscriptionPlanType>('individual');
  const [activeTab, setActiveTab] = useState<SubscriptionTab>('historico');
  const primeiraCarga = usePrimeiraCarga();

  const [isChangeCardModalOpen, setIsChangeCardModalOpen] = useState(false);
  const [paymentCard, setPaymentCard] = useState<PaymentCardForm>(EMPTY_PAYMENT_CARD);

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [planChangeStep, setPlanChangeStep] = useState<PlanChangeStep | null>(null);
  const [planChangeDirection, setPlanChangeDirection] = useState<PlanChangeDirection | null>(null);

  const [dependents, setDependents] = useState<DependentFormValues[]>([]);
  const [isAddingDependent, setIsAddingDependent] = useState(false);
  const [newDependent, setNewDependent] = useState<DependentFormValues>(EMPTY_DEPENDENT);
  const [dependentError, setDependentError] = useState('');
  const [dependentCpfError, setDependentCpfError] = useState('');
  const [dependentDateError, setDependentDateError] = useState('');
  const [dependentCepError, setDependentCepError] = useState('');
  const [dependentFieldErrors, setDependentFieldErrors] = useState<DependentFieldErrors>({});

  const plan = PLAN_INFORMATION[planType];

  function handleChangePlan(): void {
    if (planType === 'individual') {
      setPlanChangeDirection('toFamiliar');
      setPlanChangeStep('checkout');
      return;
    }

    setPlanChangeDirection('toIndividual');
    setPlanChangeStep('warning');
  }

  function handleCheckoutConfirm(): void {
    if (planChangeDirection === 'toFamiliar') {
      setPlanType('familiar');
    } else {
      setPlanType('individual');
      setDependents([]);
      setIsAddingDependent(false);
      setNewDependent(EMPTY_DEPENDENT);
    }

    setPlanChangeStep('success');
  }

  function handleSuccessClose(): void {
    setPlanChangeStep(null);
    setPlanChangeDirection(null);
    setActiveTab('historico');
  }

  function closePlanModal(): void {
    setPlanChangeStep(null);
    setPlanChangeDirection(null);
  }

  function updateDependentField(field: DependentField, value: string): void {
    setNewDependent((currentDependent) => ({ ...currentDependent, [field]: value }));
    setDependentFieldErrors((currentErrors) => {
      if (currentErrors[field] !== true) return currentErrors;

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];

      return nextErrors;
    });
    setDependentError('');
  }

  function collectMissingDependentFields(): DependentFieldErrors {
    const missingFields: DependentFieldErrors = {};

    for (const field of REQUIRED_DEPENDENT_FIELDS) {
      if (String(newDependent[field]).trim().length > 0) continue;

      missingFields[field] = true;
    }

    return missingFields;
  }

  function handleConfirmDependent(): void {
    const missingFields = collectMissingDependentFields();

    if (Object.keys(missingFields).length > 0) {
      setDependentFieldErrors(missingFields);
      setDependentError(DEPENDENT_REQUIRED_FIELDS_MESSAGE);
      return;
    }

    const dateError = getBirthDateError(newDependent.dataNasc);

    if (dateError.length > 0) {
      setDependentDateError(dateError);
      return;
    }

    if (!isValidCpf(newDependent.cpf)) {
      setDependentCpfError(INVALID_CPF_MESSAGE);
      return;
    }

    if (newDependent.cep.replace(/\D/g, '').length !== 8) {
      setDependentCepError(CEP_NOT_FOUND_MESSAGE);
      return;
    }

    setDependents((previousDependents) => [...previousDependents, { ...newDependent }]);
    setNewDependent(EMPTY_DEPENDENT);
    setIsAddingDependent(false);
    setDependentError('');
    setDependentCpfError('');
    setDependentDateError('');
    setDependentCepError('');
    setDependentFieldErrors({});
  }

  async function handleDependentCepChange(rawCep: string): Promise<void> {
    updateDependentField('cep', maskCep(rawCep));
    setDependentCepError('');
    const cepDigits = rawCep.replace(/\D/g, '');

    if (cepDigits.length !== 8) return;

    const address = await fetchViaCEP(cepDigits);

    if (address === null) {
      setDependentCepError(CEP_NOT_FOUND_MESSAGE);
      return;
    }

    setNewDependent((currentDependent) => ({
      ...currentDependent,
      rua: address.logradouro,
      bairro: address.bairro,
      cidade: address.cidade,
      estado: address.estado,
    }));
  }

  function cancelDependentForm(): void {
    setIsAddingDependent(false);
    setNewDependent(EMPTY_DEPENDENT);
    setDependentError('');
    setDependentDateError('');
    setDependentCpfError('');
    setDependentCepError('');
    setDependentFieldErrors({});
  }

  const targetPlan = PLAN_INFORMATION[planChangeDirection === 'toFamiliar' ? 'familiar' : 'individual'];

  function createCellStyle(extraStyles: CSSProperties = {}): CSSProperties {
    return {
      fontSize: '13px',
      color: '#6e6b7b',
      padding: '12px 0',
      whiteSpace: 'nowrap',
      textAlign: 'center',
      borderBottom: '1px solid #ebe9f1',
      ...extraStyles,
    };
  }

  return (
    <div>
      <div style={{ marginBottom: '21px' }}>
        <p className="text-muted mb-0" style={{ fontSize: '14px' }}>
          Consulte as informações do seu plano
          <br className="_br-mobile" /> e gerencie sua assinatura.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
        <h4 style={{ margin: 0, fontWeight: 600, fontSize: '15.4px', color: '#5e5873' }}>
          Plano de assinatura: {planType === 'individual' ? 'Individual' : 'Familiar'}
        </h4>
        <span
          style={{
            background: '#28c76f',
            color: '#fff',
            fontSize: '11px',
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: '4px',
            letterSpacing: '0.5px',
          }}
        >
          ATIVO
        </span>
      </div>
      <p style={{ color: '#6e6b7b', fontSize: '14px', margin: '0 0 4px' }}>
        Titular responsável: <strong style={{ color: '#5e5873' }}>{SUBSCRIPTION_INFORMATION.titular}</strong>
      </p>
      <p style={{ color: '#6e6b7b', fontSize: '14px', marginBottom: '21px' }}>
        CPF: <strong style={{ color: '#5e5873' }}>{SUBSCRIPTION_INFORMATION.cpf}</strong>
      </p>
      <div
        style={{
          display: 'inline-block',
          border: '1px solid rgb(232, 232, 232)',
          borderRadius: '12px',
          padding: '8px 16px',
          marginTop: '8px',
          marginBottom: '21px',
          background: '#fff',
        }}
      >
        <small style={{ display: 'block', fontSize: '11px', color: '#aaa', marginBottom: '2px' }}>
          Número da Assinatura
        </small>
        <span style={{ fontWeight: 700, color: '#5e5873', fontSize: '14px' }}>{SUBSCRIPTION_INFORMATION.contract}</span>
      </div>

      {primeiraCarga ? (
        <SkeletonPlanCard />
      ) : (
        <div className="card mb-2 _assinaturas-card" style={{ border: '1px solid rgb(232, 232, 232)' }}>
          <div className="card-body">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '16px',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '220px' }}>
                <div
                  style={{
                    border: '2px solid #1c2b5a',
                    borderRadius: '10px',
                    padding: '6px',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#fff',
                  }}
                >
                  <Image src={assetPath('/img/produto-familiar.png')} alt="" width={40} height={40} />
                </div>
                <div>
                  <p style={{ fontWeight: 700, margin: '0 0 2px', color: '#5e5873', fontSize: '15px' }}>{plan.name}</p>
                  <p
                    style={{ color: '#6e6b7b', display: 'block', margin: '0 0 6px', fontSize: '16px', lineHeight: 1.4 }}
                  >
                    {plan.description}
                  </p>
                  <strong style={{ color: '#7367f0', fontSize: '16px' }}>{plan.price}</strong>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: '8px',
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: '12px', color: '#aaa' }}>
                  Próximo pagamento:{' '}
                  <strong style={{ color: '#5e5873' }}>{SUBSCRIPTION_INFORMATION.nextPayment}</strong>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MastercardIcon />
                  <span
                    style={{
                      fontSize: '14px',
                      color: '#5e5873',
                      letterSpacing: '2px',
                      fontFamily: 'monospace',
                    }}
                  >
                    {SUBSCRIPTION_INFORMATION.cardMasked}
                  </span>
                </div>
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setIsChangeCardModalOpen(true)}
                  style={{ fontSize: '12px' }}
                >
                  Alterar cartão
                </button>
              </div>
            </div>

            <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #ebe9f1' }}>
              <span
                style={{
                  display: 'inline-block',
                  background: '#e8f0ff',
                  color: '#7367f0',
                  fontWeight: 600,
                  fontSize: '12px',
                  padding: '4px 14px',
                  borderRadius: '20px',
                }}
              >
                Assinante desde {SUBSCRIPTION_INFORMATION.since}
              </span>
            </div>
          </div>
        </div>
      )}

      {planType === 'familiar' && (
        <div className={`card mb-2${isAddingDependent ? ' _dependents-card--editing' : ''}`}>
          <div
            className="card-header"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <h5 className="card-title mb-0">Dependentes</h5>
            <span style={{ fontSize: '12px', color: '#aaa', fontWeight: 500 }}>
              {dependents.length} / {DEPENDENT_MAXIMUM_COUNT} cadastrados
            </span>
          </div>
          <div className="card-body">
            {dependents.map((dependent, dependentIndex) => (
              <div key={dependentIndex} className="_dependent-card" data-testid="dependent-card">
                <div className="_dependent-card-header">
                  <span className="_dependent-card-name" title={dependent.nome}>
                    {dependent.nome}
                  </span>
                </div>
                <div className="_dependent-card-meta">
                  <span className="_dependent-badge">
                    {getDisplayParentesco(dependent.parentesco, dependent.genero)}
                  </span>
                  <span className="_dependent-cpf">{getMaskedCpf(dependent.cpf)}</span>
                </div>
                <div className="_dependent-card-lock">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="#9aa0a6" strokeWidth="2.4" />
                    <rect x="3.5" y="10" width="17" height="12" rx="3" fill="#f5b72a" />
                    <rect x="3.5" y="10" width="17" height="3" rx="1.5" fill="#ffd35c" />
                    <circle cx="12" cy="16" r="1.8" fill="#8a5a00" />
                  </svg>
                  <span>Alteração somente via suporte</span>
                </div>
              </div>
            ))}

            {isAddingDependent && (
              <div className="_dependent-form" data-testid="dependent-form">
                <div className="_dependent-warning" data-testid="dependent-warning">
                  <EmojiIcon name="aviso" size={18} />
                  <ul>
                    <li>Após a confirmação do cadastro, o dependente não poderá ser alterado.</li>
                    <li>Para realizar alterações, entre em contato com o suporte.</li>
                  </ul>
                </div>

                <h6 className="_dependent-form-title">Novo dependente</h6>

                <div className="_dependent-field-pair">
                  <div className="form-group">
                    <label className="form-label">
                      Nome completo <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentFieldErrors.nome === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="Nome completo"
                      maxLength={100}
                      value={newDependent.nome}
                      onChange={(event) => updateDependentField('nome', event.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Data de nascimento <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentDateError.length > 0 || dependentFieldErrors.dataNasc === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="DD/MM/AAAA"
                      inputMode="numeric"
                      value={newDependent.dataNasc}
                      onChange={(event) => {
                        const maskedDate = maskDate(event.target.value);
                        updateDependentField('dataNasc', maskedDate);
                        setDependentDateError('');
                        const [, monthPart] = maskedDate.split('/');

                        if (monthPart === undefined || monthPart.length !== 2) return;
                        if (Number(monthPart) > 12) setDependentDateError(BIRTH_DATE_MESSAGES.invalidMonth);
                      }}
                      onBlur={() => {
                        if (newDependent.dataNasc.length === 0) return;

                        setDependentDateError(getBirthDateError(newDependent.dataNasc));
                      }}
                    />
                    {dependentDateError.length > 0 && (
                      <div className="invalid-feedback d-block">{dependentDateError}</div>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    CPF <strong style={{ color: '#ea5455' }}>*</strong>
                  </label>
                  <input
                    className={`form-control${dependentCpfError.length > 0 || dependentFieldErrors.cpf === true ? ' is-invalid' : ''}`}
                    type="text"
                    placeholder="000.000.000-00"
                    inputMode="numeric"
                    value={newDependent.cpf}
                    onChange={(event) => {
                      updateDependentField('cpf', maskCpf(event.target.value));
                      setDependentCpfError('');
                    }}
                    onBlur={() => {
                      if (newDependent.cpf.length === 0) return;
                      if (isValidCpf(newDependent.cpf)) return;

                      setDependentCpfError(INVALID_CPF_MESSAGE);
                    }}
                  />
                  {dependentCpfError.length > 0 && <div className="invalid-feedback d-block">{dependentCpfError}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Parentesco <strong style={{ color: '#ea5455' }}>*</strong>
                  </label>
                  <ParentescoSelect
                    value={newDependent.parentesco}
                    options={PARENTESCO_OPTIONS}
                    isInvalid={dependentFieldErrors.parentesco === true}
                    onChange={(value) => updateDependentField('parentesco', value)}
                  />
                </div>

                <div
                  className={`form-group _dependent-gender${dependentFieldErrors.genero === true ? ' _field-invalid-group' : ''}`}
                >
                  <label className="form-label">
                    Gênero <strong style={{ color: '#ea5455' }}>*</strong>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '6px' }}>
                    {GENDER_OPTIONS.map((genderOption) => (
                      <label
                        key={genderOption}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          fontSize: '14px',
                          color: '#5e5873',
                        }}
                      >
                        <input
                          type="radio"
                          name="depGenero"
                          value={genderOption}
                          checked={newDependent.genero === genderOption}
                          onChange={() => updateDependentField('genero', genderOption)}
                        />
                        {genderOption}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="_dependent-field-pair">
                  <div className="form-group">
                    <label className="form-label">
                      E-mail <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <EmailInput
                      className={`form-control${dependentFieldErrors.email === true ? ' is-invalid' : ''}`}
                      placeholder="email@exemplo.com"
                      value={newDependent.email}
                      onChange={(value) => updateDependentField('email', value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Telefone <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <div className={dependentFieldErrors.telefone === true ? '_field-invalid' : ''}>
                      <PhoneInput
                        countryCode={newDependent.phoneCountry}
                        onCountryChange={(value) =>
                          setNewDependent((currentDependent) => ({ ...currentDependent, phoneCountry: value }))
                        }
                        value={newDependent.telefone}
                        onChange={(value) => updateDependentField('telefone', value)}
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                  </div>
                </div>

                <h6 className="_dependent-form-title">Endereço</h6>

                <div className="_dependent-field-pair">
                  <div className="form-group _dependent-field--4">
                    <label className="form-label">
                      CEP <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentCepError.length > 0 || dependentFieldErrors.cep === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="00000-000"
                      inputMode="numeric"
                      value={newDependent.cep}
                      onChange={(event) => handleDependentCepChange(event.target.value)}
                      onBlur={() => {
                        if (newDependent.cep.replace(/\D/g, '').length === 8) return;

                        setDependentCepError(CEP_NOT_FOUND_MESSAGE);
                      }}
                    />
                    {dependentCepError.length > 0 && (
                      <div className="invalid-feedback d-block">{dependentCepError}</div>
                    )}
                  </div>

                  <div className="form-group _dependent-field--8">
                    <label className="form-label">
                      Rua <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentFieldErrors.rua === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="Nome da rua"
                      maxLength={150}
                      value={newDependent.rua}
                      onChange={(event) => updateDependentField('rua', event.target.value)}
                    />
                  </div>
                </div>

                <div className="_dependent-field-pair">
                  <div className="form-group _dependent-field--3">
                    <label className="form-label">
                      Número <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentFieldErrors.numero === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="Nº"
                      inputMode="numeric"
                      value={newDependent.numero}
                      onChange={(event) => updateDependentField('numero', event.target.value.replace(/\D/g, ''))}
                    />
                  </div>

                  <div className="form-group _dependent-field--9">
                    <label className="form-label">Complemento</label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder="Apto, sala..."
                      maxLength={60}
                      value={newDependent.compl}
                      onChange={(event) =>
                        setNewDependent((currentDependent) => ({ ...currentDependent, compl: event.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Bairro <strong style={{ color: '#ea5455' }}>*</strong>
                  </label>
                  <input
                    className={`form-control${dependentFieldErrors.bairro === true ? ' is-invalid' : ''}`}
                    type="text"
                    placeholder="Nome do bairro"
                    maxLength={80}
                    value={newDependent.bairro}
                    onChange={(event) => updateDependentField('bairro', event.target.value)}
                  />
                </div>

                <div className="_dependent-field-pair">
                  <div className="form-group _dependent-field--8">
                    <label className="form-label">
                      Cidade <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentFieldErrors.cidade === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="Sua cidade"
                      maxLength={80}
                      value={newDependent.cidade}
                      onChange={(event) => updateDependentField('cidade', event.target.value)}
                    />
                  </div>

                  <div className="form-group _dependent-field--4">
                    <label className="form-label">
                      Estado <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${dependentFieldErrors.estado === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="UF"
                      maxLength={2}
                      value={newDependent.estado}
                      onChange={(event) =>
                        updateDependentField('estado', event.target.value.toUpperCase().replace(/[^A-Z]/g, ''))
                      }
                    />
                  </div>
                </div>

                {dependentError.length > 0 && (
                  <div className="_dependent-required-alert" data-testid="dependent-required-alert">
                    {dependentError}
                  </div>
                )}

                <div className="_dependent-form-actions">
                  <button className="btn btn-flat-secondary _dependent-action" onClick={cancelDependentForm}>
                    Cancelar
                  </button>
                  <button className="btn btn-primary _dependent-action" onClick={handleConfirmDependent}>
                    Confirmar dependente
                  </button>
                </div>
              </div>
            )}

            {!isAddingDependent && dependents.length < DEPENDENT_MAXIMUM_COUNT && (
              <button
                className="btn btn-outline-primary btn-sm"
                onClick={() => setIsAddingDependent(true)}
                style={{ fontSize: '13px' }}
              >
                + Adicionar dependente
              </button>
            )}
            {dependents.length === DEPENDENT_MAXIMUM_COUNT && !isAddingDependent && (
              <p style={{ fontSize: '12px', color: '#aaa', margin: 0 }}>Limite máximo de 3 dependentes atingido.</p>
            )}
          </div>
        </div>
      )}

      <div style={{ borderBottom: '2px solid #ebe9f1', display: 'flex', marginBottom: '21px' }}>
        {[
          { key: 'historico' as SubscriptionTab, label: 'Histórico de pagamentos' },
          { key: 'gerenciar' as SubscriptionTab, label: 'Gerenciar Assinatura' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              borderBottom: activeTab === key ? '2px solid #7367f0' : '2px solid transparent',
              color: activeTab === key ? '#7367f0' : '#6e6b7b',
              fontWeight: activeTab === key ? 600 : 400,
              fontSize: '14px',
              marginBottom: '-2px',
              transition: 'color 0.15s',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'historico' &&
        (primeiraCarga ? (
          <SkeletonPaymentsTable />
        ) : (
          <div
            data-testid="historico-assinaturas"
            className="card _assinaturas-card"
            style={{ border: '1px solid rgb(232, 232, 232)' }}
          >
            <div className="table-responsive">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(max-content, 1fr))',
                  columnGap: '24px',
                  padding: '0 16px',
                  minWidth: 'max-content',
                  width: '100%',
                }}
              >
                {SUBSCRIPTION_HEADERS.map((header) => (
                  <div
                    key={header}
                    style={{
                      fontSize: '11px',
                      letterSpacing: '.5px',
                      color: '#6e6b7b',
                      padding: '12px 0',
                      textTransform: 'uppercase',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                      borderBottom: '2px solid #ebe9f1',
                    }}
                  >
                    {header}
                  </div>
                ))}
                {MOCK_PAYMENTS.map((payment, paymentIndex) => {
                  const rowBorder = paymentIndex < MOCK_PAYMENTS.length - 1 ? '1px solid #ebe9f1' : 'none';
                  const cellStyle = (extraStyles: CSSProperties = {}): CSSProperties => ({
                    ...createCellStyle(extraStyles),
                    borderBottom: rowBorder,
                  });

                  return (
                    <Fragment key={paymentIndex}>
                      <div style={cellStyle({ color: '#5e5873', fontWeight: 500 })}>{payment.contrato}</div>
                      <div style={cellStyle()}>{payment.assinatura}</div>
                      <div style={cellStyle()}>{payment.dataGeracao}</div>
                      <div style={cellStyle()}>{payment.descricao}</div>
                      <div style={cellStyle({ color: '#5e5873', fontWeight: 600 })}>{payment.valor}</div>
                      <div style={{ padding: '12px 0', textAlign: 'center', borderBottom: rowBorder }}>
                        <SituacaoBadge s={payment.situacao} />
                      </div>
                      <div style={cellStyle()}>
                        {payment.notaFiscal.length > 0 ? (
                          <a
                            href={payment.notaFiscal}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: '12px', color: '#7367f0', fontWeight: 600 }}
                          >
                            Visualizar
                          </a>
                        ) : (
                          <span style={{ color: '#aaa', fontSize: '12px' }}>—</span>
                        )}
                      </div>
                    </Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

      {activeTab === 'historico' && !primeiraCarga && SINGLE_PURCHASE_PAYMENTS.length > 0 && (
        <div
          data-testid="historico-compras-avulsas"
          className="card _assinaturas-card"
          style={{ border: '1px solid rgb(232, 232, 232)', marginTop: '21px' }}
        >
          <div className="table-responsive">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(max-content, 1fr))',
                columnGap: '24px',
                padding: '0 16px',
                minWidth: 'max-content',
                width: '100%',
              }}
            >
              {SINGLE_PURCHASE_HEADERS.map((header) => (
                <div
                  key={header}
                  style={{
                    fontSize: '11px',
                    letterSpacing: '.5px',
                    color: '#6e6b7b',
                    padding: '12px 0',
                    textTransform: 'uppercase',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    textAlign: 'center',
                    borderBottom: '2px solid #ebe9f1',
                  }}
                >
                  {header}
                </div>
              ))}
              {SINGLE_PURCHASE_PAYMENTS.map((payment, paymentIndex) => {
                const rowBorder = paymentIndex < SINGLE_PURCHASE_PAYMENTS.length - 1 ? '1px solid #ebe9f1' : 'none';
                const cellStyle = (extraStyles: CSSProperties = {}): CSSProperties => ({
                  ...createCellStyle(extraStyles),
                  borderBottom: rowBorder,
                });

                return (
                  <Fragment key={payment.purchaseCode}>
                    <div style={cellStyle({ color: '#5e5873', fontWeight: 500 })}>{payment.purchaseCode}</div>
                    <div style={cellStyle()}>{payment.consultation}</div>
                    <div style={cellStyle()}>{payment.purchaseDate}</div>
                    <div style={cellStyle()}>{payment.description}</div>
                    <div style={cellStyle({ color: '#5e5873', fontWeight: 600 })}>{payment.amount}</div>
                    <div style={{ padding: '12px 0', textAlign: 'center', borderBottom: rowBorder }}>
                      <SituacaoBadge s={payment.status} />
                    </div>
                    <div style={cellStyle()}>
                      {payment.invoiceUrl.length > 0 ? (
                        <a
                          href={documentUrl(payment.invoiceUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: '12px', color: '#7367f0', fontWeight: 600 }}
                        >
                          Visualizar
                        </a>
                      ) : (
                        <span style={{ color: '#aaa', fontSize: '12px' }}>—</span>
                      )}
                    </div>
                  </Fragment>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'gerenciar' && (
        <div>
          <div className="card mb-2 _assinaturas-card" style={{ border: '1px solid rgb(232, 232, 232)' }}>
            <div className="card-body">
              <h6 style={{ fontWeight: 600, color: '#5e5873', marginBottom: '14px' }}>Opções da Assinatura</h6>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  className="btn btn-outline-primary"
                  onClick={handleChangePlan}
                  style={{ fontSize: '14px', padding: '8px 22px' }}
                >
                  Alterar Plano
                </button>
                <button
                  className="btn btn-outline-danger"
                  onClick={() => setIsCancelModalOpen(true)}
                  style={{ fontSize: '14px', padding: '8px 22px' }}
                >
                  Cancelar Assinatura
                </button>
              </div>
              <p style={{ fontSize: '12px', color: '#aaa', margin: '12px 0 0' }}>
                Somente o Titular pode alterar ou cancelar o plano.
              </p>
            </div>
          </div>
        </div>
      )}

      {isChangeCardModalOpen && (
        <Modal
          title="Alterar cartão"
          onClose={() => setIsChangeCardModalOpen(false)}
          footer={
            <>
              <button className="btn btn-flat-secondary" onClick={() => setIsChangeCardModalOpen(false)}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={() => setIsChangeCardModalOpen(false)}>
                Salvar cartão
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Nome do Titular <strong style={{ color: '#ea5455' }}>*</strong>
            </label>
            <input
              className="form-control"
              type="text"
              placeholder="Nome no cartão"
              value={paymentCard.titular}
              onChange={(event) => setPaymentCard((currentCard) => ({ ...currentCard, titular: event.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              Número do Cartão <strong style={{ color: '#ea5455' }}>*</strong>
            </label>
            <input
              className="form-control"
              type="text"
              placeholder="0000 0000 0000 0000"
              maxLength={19}
              value={paymentCard.numero}
              onChange={(event) => setPaymentCard((currentCard) => ({ ...currentCard, numero: event.target.value }))}
            />
          </div>
          <div className="row">
            <div className="col-7">
              <div className="form-group">
                <label className="form-label">
                  Vencimento <strong style={{ color: '#ea5455' }}>*</strong>
                </label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="MM/AA"
                  maxLength={5}
                  value={paymentCard.vencimento}
                  onChange={(event) =>
                    setPaymentCard((currentCard) => ({ ...currentCard, vencimento: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="col-5">
              <div className="form-group">
                <label className="form-label">
                  CVV <strong style={{ color: '#ea5455' }}>*</strong>
                </label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="000"
                  maxLength={4}
                  value={paymentCard.cvv}
                  onChange={(event) => setPaymentCard((currentCard) => ({ ...currentCard, cvv: event.target.value }))}
                />
              </div>
            </div>
          </div>
          <div className="form-group mb-0">
            <label className="form-label">
              Parcelas <strong style={{ color: '#ea5455' }}>*</strong>
            </label>
            <select
              className="form-control"
              value={paymentCard.parcelas}
              onChange={(event) => setPaymentCard((currentCard) => ({ ...currentCard, parcelas: event.target.value }))}
            >
              <option value="">Selecione...</option>
              <option value="1x">{plan.priceLabel}</option>
            </select>
          </div>
        </Modal>
      )}

      {isCancelModalOpen && (
        <Modal
          title="Cancelar Assinatura"
          onClose={() => setIsCancelModalOpen(false)}
          footer={
            <>
              <button className="btn btn-flat-secondary" onClick={() => setIsCancelModalOpen(false)}>
                Manter assinatura
              </button>
              <button className="btn btn-danger" onClick={() => setIsCancelModalOpen(false)}>
                Confirmar cancelamento
              </button>
            </>
          }
        >
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <AlertTriangle color="#ea5455" size={52} />
            <h5 style={{ color: '#5e5873', fontWeight: 600, margin: '16px 0 12px' }}>
              Atenção: perda de todos os benefícios
            </h5>
            <p style={{ color: '#6e6b7b', fontSize: '14px', marginBottom: 0 }}>
              Ao cancelar sua assinatura você perderá acesso imediato a todas as consultas, ao Plantão Médico 24h e a
              todos os demais benefícios incluídos no seu plano.
            </p>
          </div>
        </Modal>
      )}

      {planChangeStep === 'warning' && (
        <Modal
          title="Atenção"
          onClose={closePlanModal}
          footer={
            <>
              <button className="btn btn-flat-secondary" onClick={closePlanModal}>
                Cancelar
              </button>
              <button className="btn btn-warning" onClick={() => setPlanChangeStep('checkout')}>
                Confirmar
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <div style={{ flexShrink: 0 }}>
              <AlertTriangle color="#ff9f43" size={36} />
            </div>
            <p style={{ color: '#5e5873', fontSize: '14px', lineHeight: 1.7, margin: 0 }}>
              Ao mudar para o Plano Individual seus dependentes perderão acesso aos atendimentos médicos, e caso seu
              Plano atual contemple o Clube de Benefícios, somente você – Titular – continuará com acesso. Seus atuais
              beneficiários dependentes não mais aparecerão em sua conta.
            </p>
          </div>
        </Modal>
      )}

      {planChangeStep === 'checkout' && (
        <Modal
          title={planChangeDirection === 'toFamiliar' ? 'Alterar para Plano Familiar' : 'Alterar para Plano Individual'}
          onClose={closePlanModal}
          footer={
            <>
              <button className="btn btn-flat-secondary" onClick={closePlanModal}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={handleCheckoutConfirm}>
                Confirmar alteração
              </button>
            </>
          }
        >
          <div
            style={{
              border: '1px solid #e0d9ff',
              borderRadius: '12px',
              padding: '14px 16px',
              background: '#f9f8ff',
              marginBottom: '16px',
            }}
          >
            <p style={{ fontWeight: 700, color: '#5e5873', margin: '0 0 4px', fontSize: '15px' }}>{targetPlan.name}</p>
            <p style={{ fontSize: '13px', color: '#6e6b7b', margin: '0 0 8px' }}>{targetPlan.description}</p>
            <strong style={{ color: '#7367f0', fontSize: '17px' }}>{targetPlan.price}</strong>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: '#f8f8f8',
              border: '1px solid #ebe9f1',
              borderRadius: '12px',
              padding: '12px 14px',
              fontSize: '13px',
              color: '#5e5873',
            }}
          >
            <MastercardIcon />
            <span>
              Cobrança no cartão: <strong>{SUBSCRIPTION_INFORMATION.cardMasked}</strong>
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6e6b7b', margin: '16px 0 0', lineHeight: 1.7 }}>
            Após a confirmação dos dados.
            <br />
            Depois de alterado, o novo plano entrará em vigor imediatamente e o valor correspondente será cobrado no
            próximo ciclo de faturamento.
          </p>
        </Modal>
      )}

      {planChangeStep === 'success' && (
        <Modal
          title="Plano alterado com sucesso!"
          onClose={handleSuccessClose}
          footer={
            <button className="btn btn-primary" onClick={handleSuccessClose}>
              Fechar
            </button>
          }
        >
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="52"
              height="52"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#28c76f"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ marginBottom: '16px' }}
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            {planChangeDirection === 'toFamiliar' ? (
              <p style={{ color: '#6e6b7b', fontSize: '14px', marginBottom: 0 }}>
                Seus dados de acesso permanecem os mesmos. O formulário para cadastrar seus dependentes está disponível
                abaixo do card de pagamento.
              </p>
            ) : (
              <p style={{ color: '#6e6b7b', fontSize: '14px', marginBottom: 0 }}>
                Plano alterado para Individual. Seus dados de acesso permanecem os mesmos.
              </p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
