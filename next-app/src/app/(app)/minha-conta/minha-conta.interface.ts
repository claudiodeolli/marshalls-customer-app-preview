export type SubscriptionPlanType = 'individual' | 'familiar';

export type PlanChangeDirection = 'toFamiliar' | 'toIndividual';

export type PlanChangeStep = 'warning' | 'checkout' | 'success';

export type SubscriptionTab = 'historico' | 'gerenciar';

export interface PlanInformation {
  label: string;
  name: string;
  description: string;
  price: string;
  priceLabel: string;
}

export interface SubscriptionInformation {
  titular: string;
  cpf: string;
  contract: string;
  since: string;
  nextPayment: string;
  cardMasked: string;
}

export interface SubscriptionPayment {
  contrato: string;
  assinatura: string;
  dataGeracao: string;
  descricao: string;
  valor: string;
  situacao: string;
  notaFiscal: string;
}

export interface SinglePurchasePayment {
  purchaseCode: string;
  consultation: string;
  purchaseDate: string;
  description: string;
  amount: string;
  status: string;
  invoiceUrl: string;
}

export interface PaymentCardForm {
  titular: string;
  numero: string;
  vencimento: string;
  cvv: string;
  parcelas: string;
}

export type DependentField =
  | 'nome'
  | 'dataNasc'
  | 'cpf'
  | 'parentesco'
  | 'genero'
  | 'email'
  | 'telefone'
  | 'cep'
  | 'rua'
  | 'numero'
  | 'bairro'
  | 'cidade'
  | 'estado';

export interface DependentFormValues {
  nome: string;
  dataNasc: string;
  cpf: string;
  parentesco: string;
  genero: string;
  email: string;
  telefone: string;
  phoneCountry: string;
  cep: string;
  rua: string;
  numero: string;
  compl: string;
  bairro: string;
  cidade: string;
  estado: string;
}

export type DependentFieldErrors = Partial<Record<DependentField, boolean>>;
