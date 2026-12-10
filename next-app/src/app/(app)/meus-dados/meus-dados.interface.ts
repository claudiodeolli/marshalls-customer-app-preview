export type ProfileRequiredField =
  'gender' | 'email' | 'phone' | 'cep' | 'rua' | 'numero' | 'bairro' | 'cidade' | 'estado';

export type ProfileFieldErrors = Partial<Record<ProfileRequiredField, boolean>>;
