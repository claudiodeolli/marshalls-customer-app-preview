import type { AnamneseValues, AttendanceFlowOption, MedicationValues } from './attendanceFlow.interface';

export const ATTENDANCE_FLOW_STEPS = {
  ANAMNESE: 1,
  MEDICATION: 2,
  ATTACHMENT: 3,
};

export const ATTENDANCE_FLOW_STEP_NUMBERS: number[] = [1, 2, 3];

export const EMPTY_ANAMNESE: AnamneseValues = { symptoms: [], otherSymptomDescription: '' };

export const EMPTY_MEDICATION: MedicationValues = { choice: '', description: '' };

export const ATTENDANCE_FLOW_TEXTS = {
  headerTitle: 'Iniciando Consulta Agendada',
  closeLabel: 'Fechar',
  back: 'Voltar',
  advance: 'Avançar',
  confirm: 'Confirmar',
};

export const ANAMNESE_TEXTS = {
  title: 'O que você está sentindo?',
  subtitle: 'Selecione uma ou mais opções',
  descriptionTitle: 'Descreva o que está sentindo',
  reviewTitle: 'Estou sentindo',
};

export const SYMPTOM_OPTIONS: AttendanceFlowOption[] = [
  { value: 'headache', label: 'Dor de cabeça' },
  { value: 'fever', label: 'Febre' },
  { value: 'soreThroat', label: 'Dor de garganta' },
  { value: 'cough', label: 'Tosse' },
  { value: 'runnyNose', label: 'Nariz entupido, coriza ou espirros' },
  { value: 'stomachPain', label: 'Dor ou desconforto na barriga' },
  { value: 'nausea', label: 'Enjoo ou vômitos' },
  { value: 'diarrhea', label: 'Diarreia' },
  { value: 'backPain', label: 'Dor nas costas' },
  { value: 'musclePain', label: 'Dores musculares ou nas articulações' },
  { value: 'urinaryPain', label: 'Dor ou ardência ao urinar' },
  { value: 'skinIrritation', label: 'Coceira, manchas ou irritação na pele' },
  { value: 'eyeIrritation', label: 'Irritação ou vermelhidão nos olhos' },
  { value: 'otherSymptom', label: 'Outro sintoma' },
];

export const OTHER_SYMPTOM_VALUE = 'otherSymptom';

export const SYMPTOM_SHORTCUT_OPTIONS: AttendanceFlowOption[] = [
  { value: 'noSymptoms', label: 'Não tenho sintomas, busco orientação' },
  { value: 'preferToInform', label: 'Prefiro informar durante a consulta' },
];

export const MEDICATION_TEXTS = {
  title: 'Você está tomando algum medicamento?',
  descriptionTitle: 'Escreva o nome e a quantidade, se lembrar',
  reviewTitle: 'Medicamento',
  noMedication: 'Não estou tomando nenhum medicamento',
  preferToInform: 'Prefiro informar durante a consulta',
};

export const MEDICATION_OPTIONS: AttendanceFlowOption[] = [
  { value: 'yes', label: 'Sim' },
  { value: 'no', label: 'Não' },
  { value: 'preferToInform', label: 'Prefiro informar durante a consulta' },
];

export const MEDICATION_VALUES = {
  YES: 'yes',
  NO: 'no',
  PREFER_TO_INFORM: 'preferToInform',
};

export const ATTACHMENT_TEXTS = {
  title: 'Anexar documentos?',
  description: 'Deseja anexar algum arquivo para ser avaliado pelo médico durante o atendimento?',
  chooseFiles: 'Escolher arquivos',
  enterWithoutFile: 'Entrar sem anexar',
  formTitle: 'Informações do Arquivo',
  attachedTitle: 'Documento anexado',
  enterNow: 'Entrar Agora',
  deleteFile: 'Excluir anexo',
};

export const DELETE_ATTACHMENT_TEXTS = {
  title: 'Excluir arquivo?',
  description: 'Tem certeza de que deseja excluir este arquivo? Essa ação não pode ser desfeita.',
  cancel: 'Cancelar',
  confirm: 'Excluir',
};
