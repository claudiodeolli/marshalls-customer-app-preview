import type { BreadcrumbItem, RouteConfigEntry, RouteSearchParams } from '@/models/route-config.model';

export const routeConfig: Record<string, RouteConfigEntry> = {
  '/plantao': {
    pageTitle: 'Plantão 24h',
    breadcrumb: [{ text: 'Pronto Atendimento médico', active: true }],
  },
  '/encaminhamentos': {
    pageTitle: 'Encaminhamentos',
    breadcrumb: [{ text: 'Meus encaminhamentos', active: true }],
  },
  '/schedule/calendar': {
    pageTitle: 'Agendar Consulta',
    breadcrumb: [
      { text: 'Encaminhamentos', href: '/encaminhamentos', active: false },
      { text: 'Agendar', active: true },
    ],
  },
  '/schedule/appointment': {
    pageTitle: 'Teleconsulta',
    pageTitleImage: '/icons/atendimento/video-camera-blue.png',
    breadcrumbImage: '/icons/atendimento/calendar-blue.png',
    breadcrumb: [
      { text: 'Agendamentos', href: '/agendamentos', active: false },
      { text: 'Atendimento', active: true },
    ],
  },
  '/historico': {
    pageTitle: 'Histórico',
    breadcrumb: [{ text: 'Meu histórico de atendimentos', active: true }],
  },
  '/agendamentos': {
    pageTitle: 'Agendamentos',
    breadcrumb: [{ text: 'Meus agendamentos', active: true }],
  },
  '/meus-dados': {
    pageTitle: 'Meus dados',
    breadcrumb: [{ text: 'Informações pessoais', active: true }],
  },
  '/meus-arquivos': {
    pageTitle: 'Enviar arquivos',
    breadcrumb: [{ text: 'Anexar documentos', active: true }],
  },
  '/encerrar-conta': {
    pageTitle: 'Encerrar Conta',
    breadcrumb: [
      { text: 'Meus dados', href: '/meus-dados' },
      { text: 'Encerrar conta', active: true },
    ],
  },
  '/meu-clube': {
    pageTitle: 'Meu Clube',
    breadcrumb: [{ text: 'Benefícios exclusivos', active: true }],
  },
  '/minha-conta': {
    pageTitle: 'Minha assinatura',
    breadcrumb: [{ text: 'Tipo de plano', active: true }],
  },
  '/canais-de-contato': {
    pageTitle: 'Canais de contato',
    breadcrumb: [{ text: 'Falar com o suporte', active: true }],
  },
  '/mudar-senha': {
    pageTitle: 'Mudar minha senha',
    breadcrumb: [{ text: 'Alterar senha', active: true }],
  },
  '/certificado-digital': {
    pageTitle: 'Certificado digital de pessoa física (e-CPF)',
    breadcrumb: [{ text: 'Certificado digital', active: true }],
  },
  '/nfse-emitidas': {
    pageTitle: 'NFS-e Emitidas',
    breadcrumb: [{ text: 'Notas fiscais emitidas', active: true }],
  },
  '/requerimentos': {
    pageTitle: 'Requerimentos',
    breadcrumb: [{ text: 'Requerimentos', active: true }],
  },
};

function readSearchParamsText(searchParams: RouteSearchParams | undefined): string {
  if (searchParams === undefined || searchParams === null) return '';

  return searchParams.toString();
}

export function getRouteConfig(pathname: string, searchParams?: RouteSearchParams): RouteConfigEntry {
  const normalizedPathname = pathname === '/' ? '/' : pathname.replace(/\/$/, '');

  if (normalizedPathname === '/schedule/calendar') {
    const params = new URLSearchParams(readSearchParamsText(searchParams));

    if (params.has('referral')) {
      if (params.get('referralEtapa') === 'confirmacao') {
        return {
          pageTitle: 'Agendar Consulta',
          breadcrumb: [
            { text: 'Encaminhamentos', href: '/encaminhamentos', active: false },
            { text: 'Confirmação', active: true },
          ],
        };
      }

      return routeConfig[normalizedPathname];
    }

    const avulsaStepParam = params.get('avulsaEtapa');
    const avulsaStep =
      avulsaStepParam === null || avulsaStepParam === ''
        ? params.has('avulsaSpec')
          ? 'agendar'
          : ''
        : avulsaStepParam;

    const avulsaBreadcrumbs: Record<string, BreadcrumbItem[]> = {
      adquirir: [
        { text: 'Consultas Avulsas', active: false },
        { text: 'Adquirir', active: true },
      ],
      agendar: [
        {
          text: 'Consulta Avulsa',
          href: params.has('avulsaSpec') ? '/agendamentos' : '/schedule/calendar?avulsaEtapa=adquirir',
          active: false,
        },
        { text: 'Agendar', active: true },
      ],
      pagamento: [
        { text: 'Consulta Avulsa', href: '/schedule/calendar?avulsaEtapa=agendar', active: false },
        { text: 'Pagamento', active: true },
      ],
      confirmacao: [
        {
          text: 'Consulta Avulsa',
          href: `/schedule/calendar?avulsaEtapa=${params.get('avulsaRetorno') === 'agendar' ? 'agendar' : 'pagamento'}`,
          active: false,
        },
        { text: 'Confirmação', active: true },
      ],
    };

    const avulsaBreadcrumb = avulsaBreadcrumbs[avulsaStep];

    if (avulsaBreadcrumb !== undefined) {
      return {
        pageTitle: 'Agendar Consulta',
        breadcrumb: avulsaBreadcrumb,
        breadcrumbIcon: 'calendar',
      };
    }
  }

  const configuredRoute = routeConfig[normalizedPathname];

  if (configuredRoute !== undefined) return configuredRoute;

  if (normalizedPathname.startsWith('/impostos/') && normalizedPathname.endsWith('/declaracao')) {
    return {
      pageTitle: 'Histórico',
      breadcrumb: [
        { text: 'Histórico', href: '/historico', active: false },
        { text: 'Declaração de atividades', active: true },
      ],
    };
  }

  if (normalizedPathname.startsWith('/impostos/')) {
    return {
      pageTitle: 'Histórico',
      breadcrumb: [
        { text: 'Histórico', href: '/historico', active: false },
        { text: 'Detalhes', active: true },
      ],
    };
  }

  return { pageTitle: 'Marshalls', breadcrumb: [] };
}
