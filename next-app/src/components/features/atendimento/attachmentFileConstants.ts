import type { AttachmentDocumentTypeOption } from './attachmentFile.interface';

export const ATTACHMENT_DOCUMENT_TYPES: AttachmentDocumentTypeOption[] = [
  { value: 'resultado_exame', label: 'Resultado de exame' },
  { value: 'laudo_medico', label: 'Laudo médico' },
  { value: 'foto_imagem', label: 'Foto/Imagem' },
  { value: 'outros', label: 'Outros' },
];

export const ACCEPTED_ATTACHMENT_EXTENSIONS: string[] = ['jpg', 'jpeg', 'png', 'pdf', 'mp4', 'mov'];

export const ACCEPTED_ATTACHMENT_FILE_TYPES = '.jpg,.jpeg,.png,.pdf,.mp4,.mov';

export const ACCEPTED_VIDEO_EXTENSIONS: string[] = ['mp4', 'mov'];

export const MAXIMUM_MEDIA_FILE_SIZE_IN_BYTES = 20 * 1024 * 1024;
export const MAXIMUM_VIDEO_FILE_SIZE_IN_BYTES = 50 * 1024 * 1024;

export const MAXIMUM_MEDIA_FILE_SIZE_LABEL = '20 MB';
export const MAXIMUM_VIDEO_FILE_SIZE_LABEL = '50 MB';
