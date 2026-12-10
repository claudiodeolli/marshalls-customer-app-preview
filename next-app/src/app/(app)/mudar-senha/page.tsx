'use client';

import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import PasswordField from '@/components/ui/PasswordField';

export default function MudarSenhaPage(): ReactElement {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [isCurrentPasswordVisible, setIsCurrentPasswordVisible] = useState(false);
  const [isNewPasswordVisible, setIsNewPasswordVisible] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setErrorMessage('');

    if (currentPassword.length === 0) {
      setErrorMessage('Informe sua senha atual.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }

    if (newPassword !== passwordConfirmation) {
      setErrorMessage('A confirmação não corresponde à nova senha.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setPasswordConfirmation('');
    }, 1200);
  }

  return (
    <div>
      <div style={{ marginBottom: '21px' }}>
        <p className="text-muted mb-0" style={{ fontSize: '14px' }}>
          Informe a senha atual e defina uma nova
          <br className="_br-mobile" /> para acessar sua conta.
        </p>
      </div>
      <div className="row">
        <div className="col-12 col-md-6 col-lg-5">
          <div className="card">
            <div className="card-header">
              <h4 className="card-title mb-0">Alterar senha</h4>
            </div>
            <div className="card-body">
              {isSuccess && (
                <div className="alert alert-success" style={{ fontSize: '14px' }}>
                  Senha alterada com sucesso!
                </div>
              )}
              {errorMessage.length > 0 && (
                <div className="alert alert-danger" style={{ fontSize: '14px' }}>
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <PasswordField
                  id="current-password"
                  label="Senha atual"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  show={isCurrentPasswordVisible}
                  onToggle={() => setIsCurrentPasswordVisible((previousValue) => !previousValue)}
                />
                <PasswordField
                  id="new-password"
                  label="Nova senha"
                  value={newPassword}
                  onChange={(value) => {
                    setNewPassword(value);
                    setIsSuccess(false);
                  }}
                  show={isNewPasswordVisible}
                  onToggle={() => setIsNewPasswordVisible((previousValue) => !previousValue)}
                  hint="Mínimo de 8 caracteres."
                />
                <PasswordField
                  id="confirm-password"
                  label="Confirmar nova senha"
                  value={passwordConfirmation}
                  onChange={setPasswordConfirmation}
                  show={isConfirmationVisible}
                  onToggle={() => setIsConfirmationVisible((previousValue) => !previousValue)}
                />

                <div className="d-flex justify-content-end mt-1">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isLoading}
                    style={{ height: '34px', padding: '0 28px' }}
                  >
                    {isLoading ? 'Salvando...' : 'Alterar senha'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
