import {
  ACCEPTED_ATTACHMENT_EXTENSIONS,
  ACCEPTED_VIDEO_EXTENSIONS,
  ATTACHMENT_DOCUMENT_TYPES,
  MAXIMUM_MEDIA_FILE_SIZE_IN_BYTES,
  MAXIMUM_MEDIA_FILE_SIZE_LABEL,
  MAXIMUM_VIDEO_FILE_SIZE_IN_BYTES,
  MAXIMUM_VIDEO_FILE_SIZE_LABEL,
} from './attachmentFileConstants';

export function getFileExtension(fileName: string): string {
  const fileExtension = fileName.split('.').pop();
  return fileExtension === undefined ? '' : fileExtension.toLowerCase();
}

export function isVideoFile(fileName: string): boolean {
  return ACCEPTED_VIDEO_EXTENSIONS.includes(getFileExtension(fileName));
}

export function validateAttachmentFile(file: File): string | null {
  const fileExtension = getFileExtension(file.name);

  if (!ACCEPTED_ATTACHMENT_EXTENSIONS.includes(fileExtension)) {
    return `Formato ".${fileExtension}" não é aceito.`;
  }

  const maximumSizeInBytes = isVideoFile(file.name)
    ? MAXIMUM_VIDEO_FILE_SIZE_IN_BYTES
    : MAXIMUM_MEDIA_FILE_SIZE_IN_BYTES;
  const maximumSizeLabel = isVideoFile(file.name) ? MAXIMUM_VIDEO_FILE_SIZE_LABEL : MAXIMUM_MEDIA_FILE_SIZE_LABEL;

  if (file.size > maximumSizeInBytes) {
    return `Arquivo excede o limite de ${maximumSizeLabel}.`;
  }

  return null;
}

export function formatFileSize(sizeInBytes: number): string {
  if (sizeInBytes < 1024 * 1024) {
    return `${(sizeInBytes / 1024).toFixed(0)} KB`;
  }

  return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getAttachmentDocumentTypeLabel(typeValue: string): string {
  const documentType = ATTACHMENT_DOCUMENT_TYPES.find((type) => type.value === typeValue);
  return documentType?.label ?? typeValue;
}

function padNumber(number: number): string {
  return String(number).padStart(2, '0');
}

export function formatCurrentDate(): string {
  const today = new Date();
  return `${padNumber(today.getDate())}/${padNumber(today.getMonth() + 1)}/${today.getFullYear()}`;
}

export function formatCurrentDateTime(): string {
  const today = new Date();
  const hours = padNumber(today.getHours());
  const minutes = padNumber(today.getMinutes());
  const seconds = padNumber(today.getSeconds());
  return `${formatCurrentDate()} às ${hours}:${minutes}:${seconds}`;
}
