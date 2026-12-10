import type { AuthenticatedUser, AuthStatus, LoginUserData } from '@/models/auth.model';

export interface AuthContextValue {
  user: AuthenticatedUser | null;
  status: AuthStatus;
  login: (userData: LoginUserData) => void;
  logout: () => Promise<void>;
}
