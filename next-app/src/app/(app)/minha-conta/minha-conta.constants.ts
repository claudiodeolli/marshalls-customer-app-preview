import type { HistoryEntry } from '@/models/history-entry.model';
import { mockHistory } from '@/data/mockData';
import type {
  DependentField,
  DependentFormValues,
  PaymentCardForm,
  PlanInformation,
  SinglePurchasePayment,
  SubscriptionInformation,
  SubscriptionPayment,
  SubscriptionPlanType,
} from './minha-conta.interface';

function createSinglePurchasePayments(): SinglePurchasePayment[] {
  const historyEntries: HistoryEntry[] = mockHistory;
  const singlePurchasePayments: SinglePurchasePayment[] = [];

  for (const record of historyEntries) {
    if (record.purchaseDetails === undefined || record.purchaseDetails === null) continue;
    if (record.purchasedAt === undefined || record.purchasedAt === null) continue;
    if (record.beneficiaryMedicalReferral !== null) continue;

    singlePurchasePayments.push({
      purchaseCode: record.purchaseDetails.purchaseCode,
      consultation: 'MarshallsMed Avulsa',
      purchaseDate: record.purchasedAt.split(',')[0],
      description: 'Consulta especialista',
      amount: record.purchaseDetails.amount,
      status: record.purchaseDetails.status,
      invoiceUrl: record.purchaseDetails.invoiceUrl,
    });
  }

  return singlePurchasePayments;
}

export const SUBSCRIPTION_HEADERS: string[] = [
  'Assinatura',
  'Plano',
  'Data de Geração',
  'Descrição',
  'Valor',
  'Situação',
  'Nota Fiscal',
];

export const SINGLE_PURCHASE_HEADERS: string[] = [
  'Compra Avulsa',
  'Consulta',
  'Data da compra',
  'Descrição',
  'Valor',
  'Situação',
  'Nota Fiscal',
];

export const SUBSCRIPTION_INFORMATION: SubscriptionInformation = {
  titular: 'João Oliveira da Silva',
  cpf: '074.832.915-60',
  contract: '0001234',
  since: 'Agosto de 2025',
  nextPayment: '9 de julho de 2026',
  cardMasked: '•••• •••• •••• 3511',
};

export const PLAN_INFORMATION: Record<SubscriptionPlanType, PlanInformation> = {
  individual: {
    label: 'Plano de assinatura Individual',
    name: 'MarshallsMed Individual',
    description: 'Consultas Ilimitadas + [Plantão 24h]',
    price: 'R$ 57,90/mês',
    priceLabel: '1x de R$ 57,90/mês',
  },
  familiar: {
    label: 'Plano de assinatura Familiar',
    name: 'MarshallsMed Familiar',
    description: 'Consultas Ilimitadas + [Plantão 24h] + até 3 Dependentes',
    price: 'R$ 89,90/mês',
    priceLabel: '1x de R$ 89,90/mês',
  },
};

export const MOCK_PAYMENTS: SubscriptionPayment[] = [
  {
    contrato: '0001234',
    assinatura: 'MarshallsMed Individual',
    dataGeracao: '09/06/2026',
    descricao: 'Mensalidade julho/2026',
    valor: 'R$ 57,90',
    situacao: 'Pago',
    notaFiscal: '#',
  },
  {
    contrato: '0001234',
    assinatura: 'MarshallsMed Individual',
    dataGeracao: '09/05/2026',
    descricao: 'Mensalidade junho/2026',
    valor: 'R$ 57,90',
    situacao: 'Pago',
    notaFiscal: '#',
  },
];

export const SINGLE_PURCHASE_PAYMENTS: SinglePurchasePayment[] = createSinglePurchasePayments();

export const PARENTESCO_OPTIONS: string[] = [
  'Cônjuge',
  'Filho (a)',
  'Pai',
  'Mãe',
  'Irmão (a)',
  'Avô',
  'Avó',
  'Neto (a)',
];

export const GENDER_OPTIONS: string[] = ['Masculino', 'Feminino', 'Não-binário'];

export const REQUIRED_DEPENDENT_FIELDS: DependentField[] = [
  'nome',
  'dataNasc',
  'cpf',
  'parentesco',
  'genero',
  'email',
  'telefone',
  'cep',
  'rua',
  'numero',
  'bairro',
  'cidade',
  'estado',
];

export const GENDERED_PARENTESCO: Record<string, Record<string, string>> = {
  'Filho (a)': { Masculino: 'Filho', Feminino: 'Filha', 'Não-binário': 'Filho (a)' },
  'Irmão (a)': { Masculino: 'Irmão', Feminino: 'Irmã', 'Não-binário': 'Irmão (a)' },
  'Neto (a)': { Masculino: 'Neto', Feminino: 'Neta', 'Não-binário': 'Neto (a)' },
};

export const EMPTY_DEPENDENT: DependentFormValues = {
  nome: '',
  dataNasc: '',
  cpf: '',
  parentesco: '',
  genero: '',
  email: '',
  telefone: '',
  phoneCountry: 'BR',
  cep: '',
  rua: '',
  numero: '',
  compl: '',
  bairro: '',
  cidade: '',
  estado: '',
};

export const EMPTY_PAYMENT_CARD: PaymentCardForm = {
  titular: '',
  numero: '',
  vencimento: '',
  cvv: '',
  parcelas: '',
};

export const BIRTH_DATE_MESSAGES = {
  incomplete: 'Informe a data completa.',
  invalidMonth: 'Verifique o mês.',
  invalidYear: 'Verifique o ano.',
  invalidOrFuture: 'Data de nascimento inválida ou futura.',
};

export const DEPENDENT_REQUIRED_FIELDS_MESSAGE: string = 'Preencha os campos obrigatórios para continuar.';

export const INVALID_CPF_MESSAGE: string = 'CPF inválido! Verifique e tente novamente.';

export const CEP_NOT_FOUND_MESSAGE: string = 'CEP não encontrado! Verifique e tente novamente.';

export const DEPENDENT_MAXIMUM_COUNT: number = 3;
