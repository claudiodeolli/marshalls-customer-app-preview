'use client';

import { useState, useEffect, useCallback } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { getAppEntryDestination } from '@/app/appEntry';
import { API_BASE_URL } from '@/constants/environment.constants';
import { useAuth } from '@/lib/AuthContext';
import {
  CREDENTIALS_CALLBACK_URL,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_TEXT_COLOR,
  LOGIN_BODY_CLASS_NAMES,
  SIGN_IN_ERROR_PARAMETER,
  WEBAPP_DOMAIN,
} from './login.constants';
import type {
  AuthSessionResponse,
  CredentialsSignInResponse,
  CsrfTokenResponse,
  WebAppConfiguration,
  WebAppConfigurationResponse,
} from './login.interface';

function hexToRgba(hexColor: string, alpha: number): string {
  const normalizedHexColor = hexColor.length > 0 ? hexColor : DEFAULT_PRIMARY_COLOR;
  const hexDigits = normalizedHexColor.replace('#', '');
  const red = parseInt(hexDigits.substring(0, 2), 16);
  const green = parseInt(hexDigits.substring(2, 4), 16);
  const blue = parseInt(hexDigits.substring(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export default function LoginPage(): ReactElement {
  const router = useRouter();
  const { isAuthenticated, isLoading, login } = useAuth();

  const [configuration, setConfiguration] = useState<WebAppConfiguration | null>(null);
  const [isConfigurationLoading, setIsConfigurationLoading] = useState(true);
  const [registration, setRegistration] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const controller = new AbortController();
    sessionStorage.removeItem('config');

    fetch(`${API_BASE_URL}/api/webapp?domain=${WEBAPP_DOMAIN}`, { signal: controller.signal })
      .then((response) => response.json() as Promise<WebAppConfigurationResponse>)
      .then((responseBody) => {
        console.debug('[login] webapp config:', responseBody);

        if (responseBody.success === true && responseBody.data !== undefined && responseBody.data !== null) {
          sessionStorage.setItem('config', JSON.stringify(responseBody.data));
          setConfiguration(responseBody.data);
          return;
        }

        console.warn('[login] config sem dados válidos:', responseBody);
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return;

        console.warn('[login] webapp config fetch failed:', requestError);
      })
      .finally(() => setIsConfigurationLoading(false));

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const body = document.body;

    for (const bodyClassName of LOGIN_BODY_CLASS_NAMES) body.classList.remove(bodyClassName);

    body.classList.add('blank-page');

    return () => body.classList.remove('blank-page');
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) return;

    router.replace(getAppEntryDestination());
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setErrorMessage('');
      setIsSubmitting(true);

      try {
        const csrfResponse = await fetch(`${API_BASE_URL}/api/auth/csrf`, { credentials: 'include' });

        if (csrfResponse.status === 429) {
          setErrorMessage('Muitas tentativas. Aguarde alguns segundos e tente novamente.');
          return;
        }

        if (!csrfResponse.ok) throw new Error(`CSRF fetch failed: ${csrfResponse.status}`);

        const csrfPayload = (await csrfResponse.json()) as CsrfTokenResponse;

        if (configuration === null || configuration.clientId === undefined || configuration.clientId.length === 0) {
          setErrorMessage('Configuração não carregada. Recarregue a página e tente novamente.');
          return;
        }

        const signInRequestBody: Record<string, string> = {
          csrfToken: csrfPayload.csrfToken,
          registration,
          password,
          loginType: 'credentialsLogin',
          clientId: configuration.clientId,
          redirect: 'false',
          callbackUrl: CREDENTIALS_CALLBACK_URL,
          json: 'true',
        };

        const signInResponse = await fetch(`${API_BASE_URL}/api/auth/callback/credentials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(signInRequestBody).toString(),
          credentials: 'include',
        });

        const signInPayload = (await signInResponse.json()) as CredentialsSignInResponse;

        console.debug('[login] signIn response:', signInPayload);

        if (
          (signInPayload.error !== undefined && signInPayload.error.length > 0) ||
          signInPayload.url?.includes(SIGN_IN_ERROR_PARAMETER) === true
        ) {
          setErrorMessage('Credenciais inválidas. Por favor, verifique seu registro e senha.');
          return;
        }

        const sessionResponse = await fetch(`${API_BASE_URL}/api/auth/session`, { credentials: 'include' });
        const sessionPayload = (await sessionResponse.json()) as AuthSessionResponse;

        console.debug('[login] session:', sessionPayload);

        if (sessionPayload.user === undefined || sessionPayload.user === null) {
          setErrorMessage('Erro ao obter sessão. Tente novamente.');
          return;
        }

        login(sessionPayload.user);
        router.replace(getAppEntryDestination());
      } catch (loginError) {
        console.error('[login] erro:', loginError);
        setErrorMessage('Ocorreu um erro durante o login. Por favor, tente novamente.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [registration, password, configuration, login, router],
  );

  if (isLoading) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fff',
        }}
      >
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  const primaryColor = configuration?.primaryColor ?? DEFAULT_PRIMARY_COLOR;
  const buttonTextColor = configuration?.textColorSecondary ?? DEFAULT_SECONDARY_TEXT_COLOR;

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      <div
        className="d-none d-lg-flex"
        style={{
          flex: '0 0 60%',
          background: `linear-gradient(${hexToRgba(primaryColor, 0.5)}, ${hexToRgba(primaryColor, 0.98)}), url('/medica.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          textAlign: 'center',
          padding: '42px',
        }}
      >
        <h1
          style={{
            fontWeight: 'bold',
            marginBottom: '21px',
            fontSize: '49px',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
          }}
        >
          Bem-vindo
        </h1>
        <h2
          style={{
            marginBottom: '28px',
            maxWidth: '85%',
            fontSize: '22.4px',
            fontWeight: 300,
            lineHeight: 1.4,
            textShadow: '1px 1px 2px rgba(0,0,0,0.3)',
          }}
        >
          Sua saúde cuidada com tecnologia, humanização e excelência médica.
        </h2>
        <p
          style={{
            opacity: 0.95,
            maxWidth: '75%',
            fontSize: '15.4px',
            lineHeight: 1.6,
            textShadow: '1px 1px 2px rgba(0,0,0,0.2)',
            margin: 0,
          }}
        >
          Acesse sua conta e tenha controle total sobre seus agendamentos, consultas e histórico médico.
        </p>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fff',
          padding: '28px',
        }}
      >
        <div style={{ width: '100%', maxWidth: 400 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '35px' }}>
            {configuration?.logo !== undefined && configuration.logo.length > 0 ? (
              <img
                src={configuration.logo.replace(/^\uFEFF/, '').trim()}
                alt="Logomarca"
                style={{ width: 220, height: 'auto', maxHeight: 82, objectFit: 'contain', marginBottom: '14px' }}
              />
            ) : (
              <div
                style={{ width: 220, height: 82, backgroundColor: '#f5f5f5', borderRadius: 4, marginBottom: '14px' }}
              />
            )}
            <p
              style={{
                textAlign: 'center',
                fontSize: '13.3px',
                color: '#666',
                lineHeight: 1.5,
                margin: 0,
                padding: '0 28px',
              }}
            >
              Entre com suas credenciais para acessar sua conta
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {errorMessage.length > 0 && (
              <div
                className="alert alert-danger"
                role="alert"
                style={{ fontSize: '12.6px', borderRadius: 8, marginBottom: '14px' }}
              >
                {errorMessage}
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label htmlFor="registration-field">Registro</label>
              <input
                id="registration-field"
                type="text"
                className="form-control"
                name="registration"
                autoComplete="username"
                required
                value={registration}
                onChange={(event) => setRegistration(event.target.value)}
                disabled={isSubmitting}
                autoFocus
              />
            </div>

            <div className="form-group" style={{ marginBottom: '21px' }}>
              <label htmlFor="password-field">Senha</label>
              <input
                id="password-field"
                type="password"
                className="form-control"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              className="btn btn-block"
              disabled={isSubmitting || isConfigurationLoading}
              style={{
                marginTop: '7px',
                padding: '12.6px 0',
                fontSize: '15.4px',
                fontWeight: 600,
                color: buttonTextColor,
                backgroundColor: primaryColor,
                borderColor: primaryColor,
                borderRadius: 12,
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                transition: 'all 0.2s ease-in-out',
                opacity: isConfigurationLoading ? 0.7 : 1,
              }}
            >
              {isConfigurationLoading ? (
                <span style={{ fontSize: '12.6px', opacity: 0.9 }}>Carregando...</span>
              ) : isSubmitting ? (
                <span
                  className="spinner-border spinner-border-sm"
                  role="status"
                  style={{ width: 22, height: 22, borderWidth: 2 }}
                />
              ) : (
                'Entrar'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
