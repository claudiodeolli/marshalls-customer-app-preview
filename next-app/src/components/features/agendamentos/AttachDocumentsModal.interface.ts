export interface AttachDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  onContinue: (files: File[]) => void;
}
