export interface ProfilePhotoUploadProps {
  previewUrl?: string;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
}
