'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import EmailInput from '@/components/features/meus-dados/EmailInput';
import LGPDSection from '@/components/features/meus-dados/LGPDSection';
import LockedBadge from '@/components/features/meus-dados/LockedBadge';
import PhoneInput from '@/components/features/meus-dados/PhoneInput';
import ProfilePhotoUpload from '@/components/features/meus-dados/ProfilePhotoUpload';
import SkeletonProfile from '@/components/features/meus-dados/SkeletonProfile';
import Snackbar from '@/components/features/meus-dados/Snackbar';
import ModalPortal from '@/components/ui/ModalPortal';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import { USER } from '@/data/user';
import { useAuth } from '@/lib/AuthContext';
import { fetchViaCEP } from '@/lib/viaCep';
import { useRouter } from 'next/navigation';
import type { SnackbarMessage, SnackbarType } from '@/components/features/meus-dados/Snackbar.interface';
import {
  PROFILE_BRAND_COLOR,
  PROFILE_GENDER_OPTIONS,
  PROFILE_PHOTO_STORAGE_KEY,
  PROFILE_REQUIRED_FIELDS_MESSAGE,
  PROFILE_SNACKBAR_DURATION_IN_MILLISECONDS,
} from './meus-dados.constants';
import type { ProfileFieldErrors, ProfileRequiredField } from './meus-dados.interface';

function applyCepMask(cepValue: string): string {
  const cepDigits = cepValue.replace(/\D/g, '').slice(0, 8);

  return cepDigits.length > 5 ? `${cepDigits.slice(0, 5)}-${cepDigits.slice(5)}` : cepDigits;
}

export default function MeusDadosPage(): ReactElement {
  const router = useRouter();
  const { user } = useAuth();
  const [isFromMobileNav, setIsFromMobileNav] = useState(false);
  const primeiraCarga = usePrimeiraCarga();

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [isRemoveConfirmationOpen, setIsRemoveConfirmationOpen] = useState(false);
  const [snack, setSnack] = useState<SnackbarMessage>({ show: false, type: 'success', msg: '' });
  const snackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [gender, setGender] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCountry, setPhoneCountry] = useState('BR');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [emergencyContactCountry, setEmergencyContactCountry] = useState('BR');

  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [cepError, setCepError] = useState('');
  const [profileFieldErrors, setProfileFieldErrors] = useState<ProfileFieldErrors>({});
  const [profileRequiredError, setProfileRequiredError] = useState('');

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    setIsFromMobileNav(searchParams.get('source') === 'mobile-nav');
  }, []);

  useEffect(() => {
    const savedPhoto = localStorage.getItem(PROFILE_PHOTO_STORAGE_KEY);

    if (savedPhoto !== null) setPhotoUrl(savedPhoto);
  }, []);

  async function handleCepChange(rawCep: string): Promise<void> {
    setCep(applyCepMask(rawCep));
    setCepError('');
    const cepDigits = rawCep.replace(/\D/g, '');

    if (cepDigits.length !== 8) return;

    const address = await fetchViaCEP(cepDigits);

    if (address === null) {
      setCepError('CEP não encontrado! Verifique e tente novamente.');
      return;
    }

    setStreet(address.logradouro);
    setNeighborhood(address.bairro);
    setCity(address.cidade);
    setState(address.estado);
  }

  function showSnack(snackType: SnackbarType, snackMessage: string): void {
    if (snackTimerRef.current !== null) clearTimeout(snackTimerRef.current);

    setSnack({ show: true, type: snackType, msg: snackMessage });
    snackTimerRef.current = setTimeout(
      () => setSnack((currentSnack) => ({ ...currentSnack, show: false })),
      PROFILE_SNACKBAR_DURATION_IN_MILLISECONDS,
    );
  }

  function handleFileSelect(file: File): void {
    setPhotoFile(file);
    setPhotoUrl(URL.createObjectURL(file));
  }

  function handleRemovePhoto(): void {
    setPhotoFile(null);
    setPhotoUrl('');
    localStorage.removeItem(PROFILE_PHOTO_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('profilePhotoUpdated', { detail: { url: '' } }));
    showSnack('success', 'Foto de perfil removida.');
  }

  function collectMissingFields(): ProfileFieldErrors {
    const requiredValues: Record<ProfileRequiredField, string> = {
      gender,
      email,
      phone,
      cep,
      rua: street,
      numero: number,
      bairro: neighborhood,
      cidade: city,
      estado: state,
    };
    const missingFields: ProfileFieldErrors = {};

    for (const [fieldName, fieldValue] of Object.entries(requiredValues)) {
      if (fieldValue.trim().length > 0) continue;

      missingFields[fieldName as ProfileRequiredField] = true;
    }

    return missingFields;
  }

  function handleSave(): void {
    const missingFields = collectMissingFields();

    if (Object.keys(missingFields).length > 0) {
      setProfileFieldErrors(missingFields);
      setProfileRequiredError(PROFILE_REQUIRED_FIELDS_MESSAGE);
      return;
    }

    setProfileFieldErrors({});
    setProfileRequiredError('');

    if (photoFile === null) {
      showSnack('success', 'Informações atualizadas com sucesso!');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        showSnack('error', 'Erro ao processar a imagem.');
        return;
      }

      try {
        localStorage.setItem(PROFILE_PHOTO_STORAGE_KEY, reader.result);
        window.dispatchEvent(new CustomEvent('profilePhotoUpdated', { detail: { url: reader.result } }));
        showSnack('success', 'Informações atualizadas com sucesso!');
      } catch {
        showSnack('error', 'Não foi possível salvar a foto. Tente uma imagem menor.');
      }
    };
    reader.onerror = () => showSnack('error', 'Erro ao processar a imagem.');
    reader.readAsDataURL(photoFile);
  }

  return (
    <div>
      <div className="mb-2">
        <p style={{ fontSize: '14px', color: '#6e6b7b', marginBottom: '8px' }}>
          Mantenha seus dados pessoais e contato de emergência sempre atualizados.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', color: '#6e6b7b' }}>
          <span>
            <strong style={{ color: '#ea5455' }}>*</strong> Campo obrigatório.
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#aaa"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Entre em contato com o suporte se precisar alterar.
          </span>
        </div>
      </div>

      {primeiraCarga ? (
        <SkeletonProfile />
      ) : (
        <>
          <div className="card mb-2">
            <div className="card-body">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' }}>
                <div style={{ flex: '1 1 300px' }}>
                  <h5 style={{ fontWeight: 600, color: '#5e5873', marginBottom: '12px' }}>Foto de perfil</h5>
                  <ProfilePhotoUpload
                    previewUrl={photoUrl}
                    onFileSelect={handleFileSelect}
                    onRemove={() => setIsRemoveConfirmationOpen(true)}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                  <div
                    style={{
                      background: '#f8f8f8',
                      border: '1px solid #e8e8e8',
                      borderRadius: '8px',
                      padding: '12px 16px',
                      minWidth: '160px',
                    }}
                  >
                    <small style={{ fontSize: '11px', color: '#aaa', display: 'block', marginBottom: '2px' }}>
                      Data de Cadastro
                    </small>
                    <span style={{ fontWeight: 600, color: '#5e5873' }}>01/01/2024</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-md-6 mb-2">
              <div className="card h-100">
                <div className="card-header">
                  <h4 className="card-title mb-0">Minhas informações pessoais</h4>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">
                      Nome completo <LockedBadge />
                    </label>
                    <input
                      className="form-control bg-light"
                      type="text"
                      value={USER.name ?? 'João da Silva'}
                      disabled
                      readOnly
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Data de nascimento <LockedBadge />
                    </label>
                    <input className="form-control bg-light" type="text" value="01/01/1990" disabled readOnly />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      CPF <LockedBadge />
                    </label>
                    <input className="form-control bg-light" type="text" value="000.000.000-00" disabled readOnly />
                  </div>

                  <div className={`form-group${profileFieldErrors.gender === true ? ' _field-invalid-group' : ''}`}>
                    <label className="form-label">
                      Gênero <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '6px' }}>
                      {PROFILE_GENDER_OPTIONS.map((genderOption) => (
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
                            name="gender"
                            value={genderOption}
                            checked={gender === genderOption}
                            onChange={() => setGender(genderOption)}
                          />
                          {genderOption}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      E-mail <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <EmailInput
                      className={`form-control${profileFieldErrors.email === true ? ' is-invalid' : ''}`}
                      value={email}
                      onChange={setEmail}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Telefone <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <div className={profileFieldErrors.phone === true ? '_field-invalid' : ''}>
                      <PhoneInput
                        countryCode={phoneCountry}
                        onCountryChange={setPhoneCountry}
                        value={phone}
                        onChange={setPhone}
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-6 mb-2">
              <div className="card h-100">
                <div className="card-header">
                  <h4 className="card-title mb-0">Meu endereço</h4>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">
                      CEP <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${cepError.length > 0 || profileFieldErrors.cep === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="00000-000"
                      inputMode="numeric"
                      value={cep}
                      onChange={(event) => handleCepChange(event.target.value)}
                    />
                    {cepError.length > 0 && <div className="invalid-feedback d-block">{cepError}</div>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Rua <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${profileFieldErrors.rua === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="Nome da rua"
                      value={street}
                      onChange={(event) => setStreet(event.target.value)}
                    />
                  </div>
                  <div className="row">
                    <div className="col-5">
                      <div className="form-group">
                        <label className="form-label">
                          Número <strong style={{ color: '#ea5455' }}>*</strong>
                        </label>
                        <input
                          className={`form-control${profileFieldErrors.numero === true ? ' is-invalid' : ''}`}
                          type="text"
                          placeholder="Nº"
                          inputMode="numeric"
                          value={number}
                          onChange={(event) => setNumber(event.target.value.replace(/\D/g, ''))}
                        />
                      </div>
                    </div>
                    <div className="col-7">
                      <div className="form-group">
                        <label className="form-label">Complemento</label>
                        <input
                          className="form-control"
                          type="text"
                          placeholder="Apto, sala..."
                          value={complement}
                          onChange={(event) => setComplement(event.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Bairro <strong style={{ color: '#ea5455' }}>*</strong>
                    </label>
                    <input
                      className={`form-control${profileFieldErrors.bairro === true ? ' is-invalid' : ''}`}
                      type="text"
                      placeholder="Nome do bairro"
                      value={neighborhood}
                      onChange={(event) => setNeighborhood(event.target.value)}
                    />
                  </div>
                  <div className="row">
                    <div className="col-8">
                      <div className="form-group">
                        <label className="form-label">
                          Cidade <strong style={{ color: '#ea5455' }}>*</strong>
                        </label>
                        <input
                          className={`form-control${profileFieldErrors.cidade === true ? ' is-invalid' : ''}`}
                          type="text"
                          placeholder="Sua cidade"
                          value={city}
                          onChange={(event) => setCity(event.target.value.replace(/[^a-zA-ZÀ-ÿ\s]/g, ''))}
                        />
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="form-group">
                        <label className="form-label">
                          Estado <strong style={{ color: '#ea5455' }}>*</strong>
                        </label>
                        <input
                          className={`form-control${profileFieldErrors.estado === true ? ' is-invalid' : ''}`}
                          type="text"
                          placeholder="UF"
                          value={state}
                          onChange={(event) => setState(event.target.value.replace(/[^a-zA-ZÀ-ÿ]/g, ''))}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="row mt-1">
            <div className="col-12">
              <div className="card">
                <div className="card-header">
                  <h4 className="card-title mb-0">
                    Contato de Emergência
                    <span style={{ fontSize: '12px', fontWeight: 400, color: '#aaa', marginLeft: '8px' }}>
                      (opcional)
                    </span>
                  </h4>
                </div>
                <div className="card-body">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="form-group">
                        <label className="form-label">Nome do contato</label>
                        <input
                          className="form-control"
                          type="text"
                          placeholder="Nome completo"
                          value={emergencyContactName}
                          onChange={(event) =>
                            setEmergencyContactName(event.target.value.replace(/[^a-zA-ZÀ-ÿ\s]/g, ''))
                          }
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="form-group">
                        <label className="form-label">Telefone do contato</label>
                        <PhoneInput
                          countryCode={emergencyContactCountry}
                          onCountryChange={setEmergencyContactCountry}
                          value={emergencyContactPhone}
                          onChange={setEmergencyContactPhone}
                          placeholder="(00) 00000-0000"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {profileRequiredError.length > 0 && (
            <div className="_dependent-required-alert" data-testid="profile-required-alert">
              {profileRequiredError}
            </div>
          )}
          <div className="row mt-1 mb-3">
            <div className="col-12" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" style={{ padding: '10px 28px' }} onClick={handleSave}>
                Atualizar Informações
              </button>
            </div>
          </div>
        </>
      )}

      <LGPDSection />

      {user?.isTitular === true && !isFromMobileNav && (
        <div className="card _encerrar-conta-section" style={{ border: `1px solid ${PROFILE_BRAND_COLOR}33` }}>
          <div className="card-body" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 600, color: '#5B5A78', fontSize: '17.99px' }}>Encerrar conta</p>
                <p style={{ margin: '12px 0 4px', fontSize: '14px', color: '#5B5A78' }}>
                  Solicite o encerramento da conta.
                </p>
                <p style={{ margin: 0, fontSize: '13px', color: '#5B5A78', lineHeight: 1.6 }}>
                  <button
                    onClick={() => router.push('/encerrar-conta')}
                    className="_encerrar-desc"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      color: '#5B5A78',
                      fontWeight: 600,
                      fontSize: '14px',
                      textAlign: 'justify',
                      lineHeight: 1.6,
                    }}
                  >
                    Antes da confirmação, você poderá revisar todas as informações importantes relacionadas a essa ação.
                  </button>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isRemoveConfirmationOpen && (
        <ModalPortal>
          <div
            style={{
              ...MODAL_OVERLAY,
              zIndex: 10000,
              background: 'rgba(34,41,47,0.55)',
              padding: '16px',
            }}
          >
            <div
              className="_modal-enter"
              style={{
                background: '#fff',
                borderRadius: '12px',
                width: '100%',
                maxWidth: 400,
                boxShadow: '0 12px 40px rgba(34,41,47,0.25)',
              }}
            >
              <div
                style={{
                  padding: '18px 24px 16px',
                  borderBottom: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <h5 style={{ margin: 0, fontWeight: 600, color: '#5e5873', fontSize: '16px' }}>
                  Remover foto de perfil
                </h5>
                <button
                  onClick={() => setIsRemoveConfirmationOpen(false)}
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
              <div style={{ padding: '20px 24px' }}>
                <p style={{ color: '#6e6b7b', fontSize: '14px', margin: 0 }}>
                  Tem certeza que deseja remover sua foto de perfil? A inicial do seu nome será exibida no lugar.
                </p>
              </div>
              <div style={{ padding: '0 24px 20px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button className="btn btn-flat-secondary" onClick={() => setIsRemoveConfirmationOpen(false)}>
                  Cancelar
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    setIsRemoveConfirmationOpen(false);
                    handleRemovePhoto();
                  }}
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      <Snackbar snack={snack} />
    </div>
  );
}
