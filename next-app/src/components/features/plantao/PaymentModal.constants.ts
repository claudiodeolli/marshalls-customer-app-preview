import type { CSSProperties } from 'react';

export const BRAZILIAN_STATE_OPTIONS: Array<[string, string]> = [
  ['AC', 'Acre'],
  ['AL', 'Alagoas'],
  ['AP', 'Amapá'],
  ['AM', 'Amazonas'],
  ['BA', 'Bahia'],
  ['CE', 'Ceará'],
  ['DF', 'Distrito Federal'],
  ['ES', 'Espírito Santo'],
  ['GO', 'Goiás'],
  ['MA', 'Maranhão'],
  ['MT', 'Mato Grosso'],
  ['MS', 'Mato Grosso do Sul'],
  ['MG', 'Minas Gerais'],
  ['PA', 'Pará'],
  ['PB', 'Paraíba'],
  ['PR', 'Paraná'],
  ['PE', 'Pernambuco'],
  ['PI', 'Piauí'],
  ['RJ', 'Rio de Janeiro'],
  ['RN', 'Rio Grande do Norte'],
  ['RS', 'Rio Grande do Sul'],
  ['RO', 'Rondônia'],
  ['RR', 'Roraima'],
  ['SC', 'Santa Catarina'],
  ['SP', 'São Paulo'],
  ['SE', 'Sergipe'],
  ['TO', 'Tocantins'],
];

export const PAYMENT_SECTION_STYLE: CSSProperties = {
  marginBottom: '24px',
  padding: '24px',
  backgroundColor: '#f8f9fa',
  borderRadius: '12px',
};

export const PAYMENT_SECTION_TITLE_STYLE: CSSProperties = {
  fontSize: '18px',
  fontWeight: 600,
  color: '#2c3e50',
  marginBottom: '20px',
  paddingBottom: '8px',
  borderBottom: '2px solid #e9ecef',
};

export const INVALID_CPF_MESSAGE = 'CPF inválido! Verifique e tente novamente.';

export const PAYMENT_SIMULATION_DELAY_IN_MILLISECONDS = 1500;

export const MOCK_PAYMENT_TRANSACTION_UUID = 'mock-txn-001';
