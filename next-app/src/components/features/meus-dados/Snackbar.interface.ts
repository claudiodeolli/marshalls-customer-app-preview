export type SnackbarType = 'success' | 'error';

export interface SnackbarMessage {
  show: boolean;
  type: SnackbarType;
  msg: string;
}

export interface SnackbarProps {
  snack: SnackbarMessage;
}
