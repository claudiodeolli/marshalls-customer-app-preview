export type DeclarationStatus = 'sent' | 'pending';

export interface DeclarationItem {
  id: number;
  period: string;
  type: string;
  due: string;
  sent: string | null;
  status: DeclarationStatus;
}

export interface DeclarationDetail {
  period: string;
  type: string;
  due: string;
  sent: string | null;
  status: DeclarationStatus;
  protocol: string | null;
  obs: string;
}
