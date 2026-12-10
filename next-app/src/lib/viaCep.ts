import type { ViaCepAddress } from '@/models/via-cep-address.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export async function fetchViaCEP(cep: string): Promise<ViaCepAddress | null> {
  const digits = cep.replace(/\D/g, '');

  if (digits.length !== 8) return null;

  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);

    if (!response.ok) return null;

    const responseBody: unknown = await response.json();

    if (!isRecord(responseBody)) return null;
    if (responseBody.erro === true || responseBody.erro === 'true') return null;

    return {
      logradouro: readText(responseBody.logradouro),
      bairro: readText(responseBody.bairro),
      cidade: readText(responseBody.localidade),
      estado: readText(responseBody.uf),
    };
  } catch {
    return null;
  }
}
