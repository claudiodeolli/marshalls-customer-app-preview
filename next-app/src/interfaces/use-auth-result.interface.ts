import type { AuthenticatedUser, AuthStatus, LoginUserData } from '@/models/auth.model';

export interface AuthSession {
  user: AuthenticatedUser;
}

export interface UseAuthResult {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
  login: (userData: LoginUserData) => void;
  status: AuthStatus;
  session: AuthSession | null;
}
