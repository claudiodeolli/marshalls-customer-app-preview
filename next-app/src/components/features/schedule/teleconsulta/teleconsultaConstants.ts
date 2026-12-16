import type { TeleconsultaIconName, TeleconsultaPhases } from './teleconsulta.interface';

export const TELECONSULTA_PHASES: TeleconsultaPhases = {
  PREPARATION: 'preparation',
  ENTRY: 'entry',
};

export const TELECONSULTA_ACCESS_WINDOW_IN_MINUTES = 15;
export const TELECONSULTA_ENTRY_WINDOW_IN_MINUTES = 5;
export const TELECONSULTA_ROUTE = '/agendamentos';

export const TELECONSULTA_ICON_PATHS: Record<TeleconsultaIconName, string> = {
  camera: '/icons/atendimento/video-camera-blue.png',
  calendar: '/icons/atendimento/calendar-blue.png',
  clipboard: '/icons/atendimento/clipboard-blue.png',
  pen: '/icons/atendimento/pen-blue.png',
  identityDocument: '/icons/atendimento/identity-document-blue.png',
  doctor: '/icons/atendimento/doctor-green.png',
};

export const TELECONSULTA_PAGE_TEXTS = {
  title: 'Atendimento médico',
  subtitle: 'Inicie seu atendimento médico online de forma segura',
  startButton: 'INICIAR ATENDIMENTO',
  backLink: 'Voltar aos agendamentos',
};

export const TELECONSULTA_PREPARATION_TEXTS = {
  heading: 'Aproveite esse tempinho para se preparar:',
  penItem: 'Se desejar, deixe papel e caneta por perto para fazer anotações durante o atendimento.',
  documentItem:
    'Tenha em mãos um documento de identificação, seus exames ou laudos médicos, se houver, e a relação dos medicamentos em uso.',
  countdownIntro: 'Sua consulta começa em',
  countdownMinuteSingular: 'minuto',
  countdownMinutePlural: 'minutos',
  phaseTitle: 'FASE 1 – ANTES DO HORÁRIO DA CONSULTA',
  phaseDescription: 'Durante a contagem regressiva, informamos o tempo restante e o botão permanece desabilitado.',
};

export const TELECONSULTA_ENTRY_TEXTS = {
  doctorAvailableSuffix: 'já está aguardando você',
  doctorReady: 'Estamos prontos para iniciar sua consulta',
  instructionDesktop: 'Clique no botão abaixo para iniciar seu atendimento',
  instructionMobile: 'Toque no botão abaixo para iniciar',
  phaseTitle: 'FASE 2 – NO HORÁRIO DA CONSULTA',
  phaseDescription:
    'No horário agendado, informamos que o médico está aguardando e o botão é habilitado para iniciar o atendimento.',
};

export const TELECONSULTA_MEDIA_TEXTS = {
  requestingAccess: 'Acessando sua câmera e microfone...',
  accessBlocked:
    'O acesso à câmera e/ou ao microfone está bloqueado. Verifique as permissões no seu navegador e tente novamente.',
};

export const TELECONSULTA_ROOM_TEXTS = {
  title: 'Sala de Teleconsulta',
  waitingForDoctor: 'Aguardando o médico entrar na sala...',
  connected: 'Conectado',
  exit: 'Encerrar atendimento',
};
