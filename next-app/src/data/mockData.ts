import {
  AVAILABILITY_DAYS_AHEAD,
  AVAILABLE_APPOINTMENT_TIMES,
  MILLISECONDS_PER_MINUTE,
  SATURDAY,
  SUNDAY,
} from '@/constants/mock-data.constants';
import type { Appointment } from '@/models/appointment.model';
import type { AppointmentDetail } from '@/models/appointment-detail.model';
import type { AvailabilitySlot } from '@/models/availability-slot.model';
import type { Company } from '@/models/company.model';
import type { DashboardUser } from '@/models/dashboard-user.model';
import type { DeclarationDetail, DeclarationItem } from '@/models/declaration.model';
import type { HistoryEntry } from '@/models/history-entry.model';
import type { Partner } from '@/models/partner.model';
import type { ProfitDistributionYear } from '@/models/profit-distribution.model';
import type { Referral } from '@/models/referral.model';
import type { RequestItem } from '@/models/request.model';
import type { SpecialtyOffer } from '@/models/specialty.model';
import type { TaxDetail, TaxItem } from '@/models/tax.model';
import type { TaxMonth } from '@/models/tax-month.model';

function createTaxMonth(
  month: number,
  year: number,
  revenue: number,
  entries: number,
  expenses: number,
  taxes: number,
  rbt12: number,
  rbt12p: number,
  range: number,
  limit: number,
  rate: number,
): TaxMonth {
  return {
    tax_period: `${String(month).padStart(2, '0')}-${year}`,
    revenue,
    entries,
    expenses,
    taxes,
    rbt12,
    rbt12p,
    range,
    limit,
    rate,
  };
}

export const months2024: TaxMonth[] = [
  createTaxMonth(1, 2024, 980000, 1180000, 220000, 58800, 10800000, 9200000, 1, 18000000, 6.0),
  createTaxMonth(2, 2024, 1050000, 1260000, 230000, 63000, 11200000, 9600000, 1, 18000000, 6.0),
  createTaxMonth(3, 2024, 1120000, 1340000, 245000, 67200, 11800000, 10100000, 1, 18000000, 6.0),
  createTaxMonth(4, 2024, 1200000, 1440000, 250000, 72000, 12500000, 10800000, 1, 18000000, 6.0),
  createTaxMonth(5, 2024, 1350000, 1620000, 260000, 81000, 13200000, 11500000, 1, 18000000, 6.0),
  createTaxMonth(6, 2024, 1280000, 1540000, 255000, 76800, 13600000, 11900000, 1, 18000000, 6.0),
  createTaxMonth(7, 2024, 1380000, 1660000, 270000, 82800, 14100000, 12400000, 1, 18000000, 6.0),
  createTaxMonth(8, 2024, 1450000, 1740000, 280000, 87000, 14700000, 12900000, 1, 18000000, 6.0),
  createTaxMonth(9, 2024, 1300000, 1560000, 265000, 78000, 15000000, 13200000, 1, 18000000, 6.0),
  createTaxMonth(10, 2024, 1600000, 1920000, 295000, 96000, 15800000, 13900000, 1, 18000000, 6.0),
  createTaxMonth(11, 2024, 1750000, 2100000, 310000, 105000, 16500000, 14500000, 1, 18000000, 6.0),
  createTaxMonth(12, 2024, 1900000, 2280000, 320000, 114000, 17200000, 15100000, 1, 18000000, 6.0),
];

export const months2025: TaxMonth[] = [
  createTaxMonth(1, 2025, 1420000, 1704000, 285000, 85200, 15800000, 13900000, 1, 18000000, 6.0),
  createTaxMonth(2, 2025, 1580000, 1896000, 300000, 94800, 16300000, 14300000, 1, 18000000, 6.0),
  createTaxMonth(3, 2025, 1650000, 1980000, 315000, 99000, 16900000, 14800000, 1, 18000000, 6.0),
  createTaxMonth(4, 2025, 1720000, 2064000, 325000, 103200, 17500000, 15400000, 1, 18000000, 6.0),
  createTaxMonth(5, 2025, 1850000, 2220000, 340000, 111000, 18100000, 15900000, 2, 36000000, 11.2),
  createTaxMonth(6, 2025, 1780000, 2136000, 330000, 106800, 18600000, 16400000, 2, 36000000, 11.2),
  createTaxMonth(7, 2025, 1920000, 2304000, 355000, 115200, 19200000, 16900000, 2, 36000000, 11.2),
  createTaxMonth(8, 2025, 2050000, 2460000, 370000, 123000, 19900000, 17500000, 2, 36000000, 11.2),
  createTaxMonth(9, 2025, 1980000, 2376000, 360000, 118800, 20400000, 17900000, 2, 36000000, 11.2),
  createTaxMonth(10, 2025, 2200000, 2640000, 390000, 132000, 21100000, 18500000, 2, 36000000, 11.2),
  createTaxMonth(11, 2025, 2350000, 2820000, 410000, 141000, 21900000, 19200000, 2, 36000000, 11.2),
  createTaxMonth(12, 2025, 2480000, 2976000, 425000, 148800, 22600000, 19800000, 2, 36000000, 11.2),
];

const profitBaseAmounts = [
  410000, 480000, 500000, 520000, 550000, 530000, 560000, 590000, 570000, 620000, 660000, 680000,
];

export const profitDistribution: Record<string, ProfitDistributionYear> = {
  '2024': {
    total: 5670000,
    directors: [{ director_id: 1, name: 'MARSHALLS CORPORATE AND DIGITAL BUSINESS', total: 5670000 }],
    months: profitBaseAmounts.map((amount, monthIndex) => ({
      period: String(monthIndex + 1).padStart(2, '0'),
      directors: [{ director_id: 1, amount }],
    })),
  },
  '2025': {
    total: 6670000,
    directors: [{ director_id: 1, name: 'MARSHALLS CORPORATE AND DIGITAL BUSINESS', total: 6670000 }],
    months: profitBaseAmounts.map((amount, monthIndex) => ({
      period: String(monthIndex + 1).padStart(2, '0'),
      directors: [{ director_id: 1, amount: Math.round(amount * 1.176) }],
    })),
  },
};

export const mockCompany: Company = {
  id: 1,
  name: 'MARSHALLS CORPORATE AND DIGITAL BUSINESS',
  tax_regime: 'simples_nacional',
  cnpj: '00.000.000/0001-00',
  opened_at: '2020-01-01',
  tax_period_start: '01-2020',
  taxes: [
    {
      id: 1,
      status: 'paid',
      tax_period: '03-2025',
      due_at: '2025-04-20',
      file_link: 'https://example.com/file1.pdf',
    },
    {
      id: 2,
      status: 'paid',
      tax_period: '04-2025',
      due_at: '2025-05-20',
      file_link: 'https://example.com/file2.pdf',
    },
    { id: 3, status: 'pending', tax_period: '05-2025', due_at: '2025-06-20', file_link: null },
  ],
};

export const mockUser: DashboardUser = {
  id: 1,
  name: 'João Demo',
  email: 'demo@marshalls.com',
  role: 1,
  companies: [{ id: 1, name: 'MARSHALLS CORPORATE AND DIGITAL BUSINESS', opened_at: '2020-01-01' }],
};

export function formatBRL(centavos: number): string {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const taxItems: TaxItem[] = [
  { id: 1, period: '01/2025', type: 'DAS', due: '20/02/2025', amount: 'R$ 852,00', status: 'paid' },
  { id: 2, period: '02/2025', type: 'DAS', due: '20/03/2025', amount: 'R$ 948,00', status: 'paid' },
  { id: 3, period: '03/2025', type: 'DAS', due: '20/04/2025', amount: 'R$ 990,00', status: 'paid' },
  { id: 4, period: '04/2025', type: 'DAS', due: '20/05/2025', amount: 'R$ 1.032,00', status: 'paid' },
  { id: 5, period: '05/2025', type: 'DAS', due: '20/06/2025', amount: 'R$ 1.110,00', status: 'pending' },
];

export const taxDetail: Record<string, TaxDetail> = {
  '1': {
    period: '01/2025',
    type: 'DAS',
    due: '20/02/2025',
    amount: 'R$ 852,00',
    status: 'paid',
    revenue: 'R$ 14.200,00',
    rate: '6,0%',
    faixa: '1ª Faixa',
  },
  '2': {
    period: '02/2025',
    type: 'DAS',
    due: '20/03/2025',
    amount: 'R$ 948,00',
    status: 'paid',
    revenue: 'R$ 15.800,00',
    rate: '6,0%',
    faixa: '1ª Faixa',
  },
  '3': {
    period: '03/2025',
    type: 'DAS',
    due: '20/04/2025',
    amount: 'R$ 990,00',
    status: 'paid',
    revenue: 'R$ 16.500,00',
    rate: '6,0%',
    faixa: '1ª Faixa',
  },
  '4': {
    period: '04/2025',
    type: 'DAS',
    due: '20/05/2025',
    amount: 'R$ 1.032,00',
    status: 'paid',
    revenue: 'R$ 17.200,00',
    rate: '6,0%',
    faixa: '1ª Faixa',
  },
  '5': {
    period: '05/2025',
    type: 'DAS',
    due: '20/06/2025',
    amount: 'R$ 1.110,00',
    status: 'pending',
    revenue: 'R$ 18.500,00',
    rate: '6,0%',
    faixa: '1ª Faixa',
  },
};

export const declItems: DeclarationItem[] = [
  { id: 1, period: '01/2025', type: 'DASN-Simei', due: '31/01/2025', sent: '15/01/2025', status: 'sent' },
  { id: 2, period: '01/2025', type: 'DEFIS', due: '31/03/2025', sent: '10/03/2025', status: 'sent' },
  { id: 3, period: '12/2024', type: 'DeSTDA', due: '20/01/2025', sent: '18/01/2025', status: 'sent' },
  { id: 4, period: '01/2025', type: 'DeSTDA', due: '20/02/2025', sent: '19/02/2025', status: 'sent' },
  { id: 5, period: '02/2025', type: 'DeSTDA', due: '20/03/2025', sent: null, status: 'pending' },
];

export const declDetail: Record<string, DeclarationDetail> = {
  '1': {
    period: '01/2025',
    type: 'DASN-Simei',
    due: '31/01/2025',
    sent: '15/01/2025',
    status: 'sent',
    protocol: 'DASN-2025-001234',
    obs: 'Declaração anual enviada com sucesso.',
  },
  '2': {
    period: '01/2025',
    type: 'DEFIS',
    due: '31/03/2025',
    sent: '10/03/2025',
    status: 'sent',
    protocol: 'DEFIS-2025-005678',
    obs: 'Declaração de informações socioeconômicas e fiscais.',
  },
  '3': {
    period: '12/2024',
    type: 'DeSTDA',
    due: '20/01/2025',
    sent: '18/01/2025',
    status: 'sent',
    protocol: 'DESTDA-2025-009012',
    obs: 'Declaração de substituição tributária.',
  },
  '4': {
    period: '01/2025',
    type: 'DeSTDA',
    due: '20/02/2025',
    sent: '19/02/2025',
    status: 'sent',
    protocol: 'DESTDA-2025-003456',
    obs: 'Declaração de substituição tributária.',
  },
  '5': {
    period: '02/2025',
    type: 'DeSTDA',
    due: '20/03/2025',
    sent: null,
    status: 'pending',
    protocol: null,
    obs: 'Aguardando envio pelo contador.',
  },
};

export const partners: Partner[] = [
  {
    name: 'Notasy',
    desc: 'Emissão de notas fiscais integrada ao seu faturamento',
    icon: 'File',
    variant: 'light-primary',
    url: 'https://notasy.com.br',
  },
  {
    name: 'Conta Simples',
    desc: 'Conta bancária PJ com múltiplos cartões de crédito',
    icon: 'CreditCard',
    variant: 'light-success',
    url: 'https://lp.contasimples.com/contasy',
  },
  {
    name: 'Appmax',
    desc: 'Gateway de pagamentos com 98% de taxa de aprovação',
    icon: 'TrendingUp',
    variant: 'light-warning',
    url: 'https://appmax.com.br',
  },
  {
    name: 'Jusbrasil',
    desc: 'Consulta jurídica e acompanhamento de processos',
    icon: 'Book',
    variant: 'light-info',
    url: 'https://jusbrasil.com.br',
  },
];

export const mockReferrals: Referral[] = [
  {
    uuid: 'ref-001',
    status: 'PENDING',
    beneficiary: { name: 'João da Silva' },
    specialty: { uuid: 'spec-001', name: 'Cardiologia' },
    createdAt: '01/06/2026 10:00:00',
    updatedAt: '01/06/2026 10:00:00',
    urlPath: null,
    referredByDoctor: { name: 'André Faria' },
  },
  {
    uuid: 'ref-002',
    status: 'PENDING',
    beneficiary: { name: 'João da Silva' },
    specialty: { uuid: 'spec-004', name: 'Neurologia' },
    createdAt: '03/06/2026 14:30:00',
    updatedAt: '03/06/2026 14:30:00',
    urlPath: null,
    referredByDoctor: { name: 'Carlos Mendes' },
  },
  {
    uuid: 'ref-003',
    status: 'SCHEDULED',
    beneficiary: { name: 'João da Silva' },
    specialty: { uuid: 'spec-003', name: 'Ortopedia' },
    createdAt: '20/05/2026 09:00:00',
    updatedAt: '25/05/2026 11:00:00',
    urlPath: 'https://example.com/docs/encaminhamento-003.pdf',
    referredByDoctor: { name: 'Paulo Salave' },
  },
  {
    uuid: 'ref-004',
    status: 'FINISHED',
    beneficiary: { name: 'João da Silva' },
    specialty: { uuid: 'spec-004', name: 'Neurologia' },
    createdAt: '05/05/2026 08:00:00',
    updatedAt: '20/05/2026 10:45:00',
    urlPath: 'https://example.com/docs/encaminhamento-004.pdf',
  },
  {
    uuid: 'ref-005',
    status: 'UNFINISHED',
    beneficiary: { name: 'João da Silva' },
    specialty: { uuid: 'spec-005', name: 'Dermatologia' },
    createdAt: '10/05/2026 13:00:00',
    updatedAt: '15/05/2026 09:30:00',
    urlPath: null,
  },
];

export const mockHistory: HistoryEntry[] = [
  {
    uuid: 'hist-010',
    type: 'scheduled',
    status: 'FINISHED',
    appointmentBegin: '15/07/2026 10:00',
    appointmentEnd: '15/07/2026 10:45',
    professional: { name: 'Ana Lima', specialties: [{ name: 'Clínica Geral' }] },
    beneficiaryMedicalReferral: null,
    purchasedAt: '12/07/2026, às 09:30:00',
    purchaseDetails: {
      purchaseCode: '9d89d8',
      invoiceUrl: '/docs/nota-fiscal-demo.pdf',
      paymentMethod: 'card',
      amount: 'R$ 95,00',
      card: { brand: 'Visa', last4: '4242', installments: '1x de R$ 95,00' },
      status: 'Pago',
    },
    documents: [
      { type: 'notes', url: 'https://example.com/docs/atestado-hist010.pdf' },
      { type: 'medicines', url: 'https://example.com/docs/receita-hist010.pdf' },
      { type: 'exam', url: 'https://example.com/docs/exame-hist010.pdf' },
      { type: 'referral', url: 'https://example.com/docs/encaminhamento-hist010.pdf' },
      { type: 'report', url: 'https://example.com/docs/laudo-hist010.pdf' },
      { type: 'medical_report', url: 'https://example.com/docs/relatorio-hist010.pdf' },
    ],
    evaluation: null,
  },
  {
    uuid: 'hist-011',
    type: 'scheduled',
    status: 'PENDING',
    appointmentBegin: null,
    appointmentEnd: null,
    professional: { name: 'Paulo Salave', specialties: [{ name: 'Neurologia' }] },
    beneficiaryMedicalReferral: {
      referredByDoctor: { name: 'Ana Lima' },
      createdAt: '05/05/2026 08:00:00',
      updatedAt: '07/05/2026 10:20:00',
    },
    documents: [],
    evaluation: null,
  },
  {
    uuid: 'hist-012',
    type: 'scheduled',
    status: 'PENDING',
    appointmentBegin: null,
    appointmentEnd: null,
    professional: { name: 'Marcos Teixeira', specialties: [{ name: 'Cardiologia' }] },
    beneficiaryMedicalReferral: null,
    purchasedAt: '20/08/2026, às 10:12:00',
    purchaseDetails: {
      purchaseCode: 'a7f2c1',
      invoiceUrl: '/docs/nota-fiscal-demo.pdf',
      paymentMethod: 'pix',
      amount: 'R$ 95,00',
      status: 'Pago',
    },
    documents: [],
    evaluation: null,
  },
  {
    uuid: 'hist-002',
    type: 'scheduled',
    status: 'FINISHED',
    appointmentBegin: '20/05/2026 10:00',
    appointmentEnd: '20/05/2026 10:48',
    professional: { name: 'Paulo Salave', specialties: [{ name: 'Neurologia' }] },
    beneficiaryMedicalReferral: {
      urlPath: 'https://example.com/docs/encaminhamento-004.pdf',
      referredByDoctor: { name: 'Carlos Mendes' },
      createdAt: '05/05/2026 08:00:00',
      updatedAt: '20/05/2026 10:45:00',
    },
    documents: [
      { type: 'report', url: 'https://example.com/docs/laudo-hist002.pdf' },
      { type: 'exam', url: 'https://example.com/docs/exame-hist002.pdf' },
    ],
    evaluation: null,
  },
  {
    uuid: 'hist-003',
    type: 'scheduled',
    status: 'UNFINISHED',
    appointmentBegin: '15/05/2026 08:30',
    appointmentEnd: null,
    professional: { name: 'Fernanda Rocha', specialties: [{ name: 'Dermatologia' }] },
    beneficiaryMedicalReferral: null,
    createdAt: '15/05/2026 08:30:00',
    updatedAt: '15/05/2026 09:00:00',
    purchasedAt: '14/05/2026, às 17:20:05',
    purchaseDetails: {
      purchaseCode: 'b3e740',
      invoiceUrl: '/docs/nota-fiscal-demo.pdf',
      paymentMethod: 'card',
      amount: 'R$ 95,00',
      card: { brand: 'Mastercard', last4: '3511', installments: '1x de R$ 95,00' },
      status: 'Pago',
    },
    documents: [],
  },
  {
    uuid: 'hist-006',
    type: 'scheduled',
    status: 'UNFINISHED',
    appointmentBegin: '10/05/2026 14:00',
    appointmentEnd: null,
    professional: { name: 'Fernanda Rocha', specialties: [{ name: 'Ortopedia' }] },
    beneficiaryMedicalReferral: {
      urlPath: 'https://example.com/docs/encaminhamento-006.pdf',
      referredByDoctor: { name: 'André Faria' },
    },
    createdAt: '10/05/2026 14:00:00',
    updatedAt: '10/05/2026 14:00:00',
    documents: [],
  },
  {
    uuid: 'hist-007',
    type: 'scheduled',
    status: 'SCHEDULED',
    appointmentBegin: '30/07/2026 10:00',
    appointmentEnd: null,
    professional: { name: 'Carlos Alves', specialties: [{ name: 'Psiquiatria' }] },
    beneficiaryMedicalReferral: {
      urlPath: 'https://example.com/docs/encaminhamento-007.pdf',
      referredByDoctor: { name: 'André Faria' },
    },
    createdAt: '20/07/2026 09:00:00',
    updatedAt: '22/07/2026 11:00:00',
    documents: [],
  },
  {
    uuid: 'hist-008',
    type: 'scheduled',
    status: 'SCHEDULED',
    appointmentBegin: '05/08/2026 15:00',
    appointmentEnd: null,
    professional: { name: 'Carla Borges', specialties: [{ name: 'Psicologia' }] },
    beneficiaryMedicalReferral: null,
    purchasedAt: '25/07/2026, às 10:00:00',
    purchaseDetails: {
      purchaseCode: 'c51a09',
      invoiceUrl: '/docs/nota-fiscal-demo.pdf',
      paymentMethod: 'card',
      amount: 'R$ 70,00',
      card: { brand: 'Mastercard', last4: '3511', installments: '1x de R$ 70,00' },
      status: 'Pago',
    },
    createdAt: '25/07/2026 10:00:00',
    updatedAt: '25/07/2026 10:00:00',
    documents: [],
  },
  {
    uuid: 'hist-009',
    type: 'scheduled',
    status: 'CANCELED',
    appointmentBegin: '08/05/2026 09:00',
    appointmentEnd: null,
    professional: { name: 'Roberto Silva', specialties: [{ name: 'Ortopedia' }] },
    beneficiaryMedicalReferral: {
      urlPath: 'https://example.com/docs/encaminhamento-009.pdf',
      referredByDoctor: { name: 'André Faria' },
      createdAt: '10/06/2026 09:00:00',
      updatedAt: '10/06/2026 09:00:00',
    },
    documents: [],
  },
  {
    uuid: 'hist-004',
    type: 'scheduled',
    status: 'CANCELED',
    appointmentBegin: '12/05/2026 11:00',
    appointmentEnd: null,
    professional: { name: 'Carlos Mendes', specialties: [{ name: 'Cardiologia' }] },
    beneficiaryMedicalReferral: null,
    purchasedAt: '10/05/2026, às 09:15:30',
    purchaseDetails: {
      purchaseCode: 'd92b64',
      invoiceUrl: '/docs/nota-fiscal-demo.pdf',
      paymentMethod: 'pix',
      amount: 'R$ 95,00',
      status: 'Pago',
    },
    documents: [],
  },
  {
    uuid: 'hist-005',
    type: 'emergency',
    status: 'FINISHED',
    appointmentBegin: '30/04/2026 21:30',
    appointmentEnd: '30/04/2026 21:55',
    professional: { name: 'André Faria', specialties: [{ name: 'Clínica Geral' }] },
    beneficiaryMedicalReferral: null,
    documents: [{ type: 'medicines', url: 'https://example.com/docs/receita-hist005.pdf' }],
    evaluation: { rating: 5, comment: 'Atendimento excelente!' },
  },
];

export const mockAppointments: Appointment[] = [
  {
    uuid: 'apt-001',
    status: 'SCHEDULED',
    professional: { name: 'Roberto Silva', specialties: [{ name: 'Ortopedia' }] },
    specialty: { name: 'Ortopedia' },
    detail: { date: '28/06/2026', from: '10:00' },
    beneficiaryMedicalReferral: { createdAt: '20/05/2026' },
    cancel: true,
  },
  {
    uuid: 'apt-002',
    status: 'SCHEDULED',
    professional: { name: 'Carla Borges', specialties: [{ name: 'Psicologia' }] },
    specialty: { name: 'Psicologia' },
    detail: { date: '05/07/2026', from: '15:00' },
    beneficiaryMedicalReferral: null,
    createdAt: '25/06/2026',
    cancel: false,
  },
  {
    uuid: 'apt-003',
    status: 'FINISHED',
    professional: { name: 'Paulo Salave', specialties: [{ name: 'Neurologia' }] },
    specialty: { name: 'Neurologia' },
    detail: { date: '20/05/2026', from: '10:00' },
    beneficiaryMedicalReferral: { createdAt: '05/05/2026' },
    cancel: false,
  },
  {
    uuid: 'apt-004',
    status: 'UNFINISHED',
    professional: { name: 'Fernanda Rocha', specialties: [{ name: 'Dermatologia' }] },
    specialty: { name: 'Dermatologia' },
    detail: { date: '15/05/2026', from: '09:00' },
    beneficiaryMedicalReferral: { createdAt: '10/05/2026' },
    cancel: false,
  },
  {
    uuid: 'apt-005',
    status: 'CANCELED',
    professional: { name: 'Carlos Mendes', specialties: [{ name: 'Cardiologia' }] },
    specialty: { name: 'Cardiologia' },
    detail: { date: '12/05/2026', from: '11:00' },
    beneficiaryMedicalReferral: null,
    cancel: false,
  },
];

export const mockSpecialties: SpecialtyOffer[] = [
  { uuid: 'spec-001', name: 'Cardiologia', price: 95, referral: true },
  { uuid: 'spec-002', name: 'Nutrição', price: 70, referral: true },
  { uuid: 'spec-003', name: 'Ortopedia', price: 95, referral: true },
  { uuid: 'spec-004', name: 'Neurologia', price: 95, referral: true },
  { uuid: 'spec-005', name: 'Dermatologia', price: 95, referral: true },
  { uuid: 'spec-006', name: 'Psicologia', price: 70, referral: true },
  { uuid: 'spec-007', name: 'Clínica Geral', price: 95, referral: true },
  { uuid: 'spec-008', name: 'Endocrinologia', price: 95, referral: true },
  { uuid: 'spec-009', name: 'Geriatria', price: 95, referral: true },
  { uuid: 'spec-010', name: 'Ginecologia', price: 95, referral: true },
  { uuid: 'spec-011', name: 'Pediatria', price: 95, referral: true },
  { uuid: 'spec-012', name: 'Psiquiatria', price: 95, referral: true },
  { uuid: 'spec-013', name: 'Otorrino', price: 95, referral: true },
  { uuid: 'spec-014', name: 'Urologia', price: 95, referral: true },
];

function appendAvailabilitySlotsForDate(
  slots: AvailabilitySlot[],
  specialtyUuid: string,
  dateText: string,
  dateKey: string,
): void {
  for (const time of AVAILABLE_APPOINTMENT_TIMES) {
    slots.push({
      uuid: `avail-${specialtyUuid}-${dateKey}-${time.replace(':', '')}`,
      date: dateText,
      from: time,
    });
  }
}

export function getMockAvailability(specialtyUuid: string): AvailabilitySlot[] {
  const slots: AvailabilitySlot[] = [];
  const baseDate = new Date();
  baseDate.setHours(0, 0, 0, 0);

  for (let dayOffset = 1; dayOffset <= AVAILABILITY_DAYS_AHEAD; dayOffset += 1) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() + dayOffset);

    const dayOfWeek = date.getDay();

    if (dayOfWeek === SUNDAY || dayOfWeek === SATURDAY) continue;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    appendAvailabilitySlotsForDate(slots, specialtyUuid, `${day}/${month}/${year}`, `${day}${month}${year}`);
  }

  return slots;
}

function createAppointmentDetailFromOffset(minutesFromNow: number): AppointmentDetail {
  const date = new Date(Date.now() + minutesFromNow * MILLISECONDS_PER_MINUTE);
  const dateTimeParts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  function getPart(partType: Intl.DateTimeFormatPartTypes): string {
    return dateTimeParts.find((part) => part.type === partType)?.value ?? '00';
  }

  return {
    date: `${getPart('day')}/${getPart('month')}/${getPart('year')}`,
    from: `${getPart('hour')}:${getPart('minute')}`,
  };
}

function createStageDetail(minutes: number): AppointmentDetail {
  return { ...createAppointmentDetailFromOffset(minutes), demoMinutes: minutes };
}

export function generateMockAppointments(): Appointment[] {
  const todayDate = createAppointmentDetailFromOffset(0).date;

  return [
    {
      uuid: 'apt-referral-12dias',
      status: 'SCHEDULED',
      professional: { name: 'Renata Alves', specialties: [{ name: 'Ortopedia' }] },
      specialty: { name: 'Ortopedia' },
      detail: createStageDetail(17280),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-48h',
      status: 'SCHEDULED',
      professional: { name: 'Bruno Tavares', specialties: [{ name: 'Neurologia' }] },
      specialty: { name: 'Neurologia' },
      detail: createStageDetail(2880),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-47h59',
      status: 'SCHEDULED',
      professional: { name: 'Sofia Marques', specialties: [{ name: 'Clinica Geral' }] },
      specialty: { name: 'Clinica Geral' },
      detail: createStageDetail(2879),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-24h',
      status: 'SCHEDULED',
      professional: { name: 'Otavio Lins', specialties: [{ name: 'Dermatologia' }] },
      specialty: { name: 'Dermatologia' },
      detail: createStageDetail(1440),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-23h',
      status: 'SCHEDULED',
      professional: { name: 'Clara Bento', specialties: [{ name: 'Psicologia' }] },
      specialty: { name: 'Psicologia' },
      detail: createStageDetail(1380),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-59min',
      status: 'SCHEDULED',
      professional: { name: 'Ivan Moreira', specialties: [{ name: 'Cardiologia' }] },
      specialty: { name: 'Cardiologia' },
      detail: createStageDetail(59),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-15min',
      status: 'SCHEDULED',
      professional: { name: 'Lucia Ramos', specialties: [{ name: 'Ortopedia' }] },
      specialty: { name: 'Ortopedia' },
      detail: createStageDetail(15),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-referral-5min',
      status: 'SCHEDULED',
      professional: { name: 'Marina Costa', specialties: [{ name: 'Ortopedia' }] },
      specialty: { name: 'Ortopedia' },
      detail: createStageDetail(5),
      beneficiaryMedicalReferral: { createdAt: '20/05/2026', uuid: 'ref-003' },
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-12dias',
      status: 'SCHEDULED',
      professional: { name: 'Gustavo Pinto', specialties: [{ name: 'Cardiologia' }] },
      specialty: { name: 'Cardiologia' },
      detail: createStageDetail(17280),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-48h',
      status: 'SCHEDULED',
      professional: { name: 'Helena Duarte', specialties: [{ name: 'Dermatologia' }] },
      specialty: { name: 'Dermatologia' },
      detail: createStageDetail(2880),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-47h59',
      status: 'SCHEDULED',
      professional: { name: 'Rafael Antunes', specialties: [{ name: 'Clinica Geral' }] },
      specialty: { name: 'Clinica Geral' },
      detail: createStageDetail(2879),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-24h',
      status: 'SCHEDULED',
      professional: { name: 'Camila Ferraz', specialties: [{ name: 'Nutricao' }] },
      specialty: { name: 'Nutricao' },
      detail: createStageDetail(1440),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-23h',
      status: 'SCHEDULED',
      professional: { name: 'Diego Moraes', specialties: [{ name: 'Psicologia' }] },
      specialty: { name: 'Psicologia' },
      detail: createStageDetail(1380),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-59min',
      status: 'SCHEDULED',
      professional: { name: 'Beatriz Nunes', specialties: [{ name: 'Neurologia' }] },
      specialty: { name: 'Neurologia' },
      detail: createStageDetail(59),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-15min',
      status: 'SCHEDULED',
      professional: { name: 'Tiago Menezes', specialties: [{ name: 'Ortopedia' }] },
      specialty: { name: 'Ortopedia' },
      detail: createStageDetail(15),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-avulsa-5min',
      status: 'SCHEDULED',
      professional: { name: 'Henrique Lopes', specialties: [{ name: 'Ortopedia' }] },
      specialty: { name: 'Ortopedia' },
      detail: createStageDetail(5),
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: true,
    },
    {
      uuid: 'apt-pending-referral',
      status: 'PENDING',
      professional: { name: 'Paulo Salave', specialties: [{ name: 'Neurologia' }] },
      specialty: { name: 'Neurologia', uuid: 'spec-004' },
      detail: { date: '', from: '' },
      beneficiaryMedicalReferral: { createdAt: '05/05/2026', uuid: 'ref-004' },
      cancel: false,
    },
    {
      uuid: 'apt-pending-avulsa',
      status: 'PENDING',
      professional: { name: 'Marcos Teixeira', specialties: [{ name: 'Cardiologia' }] },
      specialty: { name: 'Cardiologia', uuid: 'spec-001' },
      detail: { date: '', from: '' },
      beneficiaryMedicalReferral: null,
      createdAt: todayDate,
      cancel: false,
    },
    {
      uuid: 'apt-canceled-referral',
      status: 'CANCELED',
      professional: { name: 'Roberto Silva', specialties: [{ name: 'Ortopedia' }] },
      specialty: { name: 'Ortopedia' },
      detail: { date: '12/05/2026', from: '14:00' },
      beneficiaryMedicalReferral: { createdAt: '01/05/2026' },
      cancel: false,
    },
    {
      uuid: 'apt-005',
      status: 'CANCELED',
      professional: { name: 'Carlos Mendes', specialties: [{ name: 'Cardiologia' }] },
      specialty: { name: 'Cardiologia' },
      detail: { date: '12/05/2026', from: '11:00' },
      beneficiaryMedicalReferral: null,
      cancel: false,
    },
    {
      uuid: 'apt-004',
      status: 'UNFINISHED',
      professional: { name: 'Fernanda Rocha', specialties: [{ name: 'Dermatologia' }] },
      specialty: { name: 'Dermatologia' },
      detail: { date: '15/05/2026', from: '09:00' },
      beneficiaryMedicalReferral: { createdAt: '10/05/2026' },
      cancel: false,
    },
    {
      uuid: 'apt-unfinished-avulsa',
      status: 'UNFINISHED',
      professional: { name: 'Carla Borges', specialties: [{ name: 'Psicologia' }] },
      specialty: { name: 'Psicologia' },
      detail: { date: '14/05/2026', from: '16:00' },
      beneficiaryMedicalReferral: null,
      cancel: false,
    },
  ];
}

export const requerimentos: RequestItem[] = [
  {
    title: 'Requerimento de Abertura',
    protocol: '#2025-001',
    date: '12/05/2026',
    status: 'Em andamento',
    variant: 'warning',
    icon: 'FileText',
  },
  {
    title: 'Alteração Contratual',
    protocol: '#2025-002',
    date: '10/04/2026',
    status: 'Concluído',
    variant: 'success',
    icon: 'CheckCircle',
  },
  {
    title: 'Cancelamento de Registro',
    protocol: '#2025-003',
    date: '08/03/2026',
    status: 'Pendente',
    variant: 'danger',
    icon: 'AlertCircle',
  },
  {
    title: 'Atualização Cadastral',
    protocol: '#2025-004',
    date: '01/03/2026',
    status: 'Em andamento',
    variant: 'warning',
    icon: 'Edit',
  },
  {
    title: 'Certidão de Regularidade',
    protocol: '#2025-005',
    date: '15/02/2026',
    status: 'Concluído',
    variant: 'success',
    icon: 'CheckCircle',
  },
];
