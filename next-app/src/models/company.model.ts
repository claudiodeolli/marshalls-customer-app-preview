export interface CompanyTax {
  id: number;
  status: 'paid' | 'pending';
  tax_period: string;
  due_at: string;
  file_link: string | null;
}

export interface Company {
  id: number;
  name: string;
  tax_regime: string;
  cnpj: string;
  opened_at: string;
  tax_period_start: string;
  taxes: CompanyTax[];
}
