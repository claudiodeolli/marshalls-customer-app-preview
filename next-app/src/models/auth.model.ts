export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthenticatedUser {
  name?: string;
  firstName?: string;
  uuid?: string;
  beneficiaryUuid?: string;
  userToken?: string;
  clientId?: string;
  isTitular?: boolean;
}

export interface LoginUserData extends AuthenticatedUser {
  token?: string;
  accessToken?: string;
  id?: string;
  sub?: string;
}
