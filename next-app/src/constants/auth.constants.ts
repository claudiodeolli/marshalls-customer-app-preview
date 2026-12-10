import type { AuthenticatedUser } from '@/models/auth.model';

export const AUTH_STORAGE_KEYS = ['USER_TOKEN', 'USER_UUID', 'BENEFICIARY_UUID', 'CLIENT_ID', 'APP_USER'] as const;

export const MOCK_AUTHENTICATED_USER: AuthenticatedUser = {
  name: 'João da Silva',
  firstName: 'João',
  uuid: 'mock-uuid-001',
  beneficiaryUuid: 'mock-beneficiary-001',
  userToken: 'mock-token-demo',
  clientId: 'mock-client-id',
  isTitular: true,
};
