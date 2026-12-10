import type { LoginUserData } from '@/models/auth.model';

export interface WebAppConfiguration {
  clientId?: string;
  primaryColor?: string;
  textColorSecondary?: string;
  logo?: string;
}

export interface WebAppConfigurationResponse {
  success?: boolean;
  data?: WebAppConfiguration | null;
}

export interface CsrfTokenResponse {
  csrfToken: string;
}

export interface CredentialsSignInResponse {
  error?: string;
  url?: string;
}

export interface AuthSessionResponse {
  user?: LoginUserData | null;
}
