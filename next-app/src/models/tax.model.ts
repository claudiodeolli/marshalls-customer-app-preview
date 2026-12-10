export type TaxPaymentStatus = 'paid' | 'pending';

export interface TaxItem {
  id: number;
  period: string;
  type: string;
  due: string;
  amount: string;
  status: TaxPaymentStatus;
}

export interface TaxDetail {
  period: string;
  type: string;
  due: string;
  amount: string;
  status: TaxPaymentStatus;
  revenue: string;
  rate: string;
  faixa: string;
}
