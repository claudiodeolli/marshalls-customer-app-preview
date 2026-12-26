import type { ReactElement } from 'react';
import MessageDialog from '@/components/ui/MessageDialog';
import { MODAL_TEXT, MODAL_TEXT_MUTED } from '@/components/ui/modalScale';
import { withEmphasis } from '@/components/ui/emphasis';
import { getMinutesUntilStart } from '@/lib/appointmentTime';
import type { Appointment } from '@/models/appointment.model';
import {
  MINIMUM_MINUTES_TO_KEEP_REFERRAL,
  PAID_CONSULTATION_CANCELLATION_WITHOUT_ENOUGH_NOTICE_WARNINGS,
  PAID_CONSULTATION_CANCELLATION_WITH_ENOUGH_NOTICE_WARNINGS,
  REFERRAL_CANCELLATION_WITHOUT_ENOUGH_NOTICE_WARNINGS,
  REFERRAL_CANCELLATION_WITH_ENOUGH_NOTICE_WARNINGS,
} from './CancelDialog.constants';
import type { CancelDialogProps, CancelWarning } from './CancelDialog.interface';

// Within the 48h deadline the modal asks "Deseja continuar...?"; past it the
// client's copy ends with the consequence paragraph and no question.
function withConfirmationQuestion(paragraphs: string[]): CancelWarning {
  return { paragraphs, asksForConfirmation: true };
}

function withoutConfirmationQuestion(paragraphs: string[]): CancelWarning {
  return { paragraphs, asksForConfirmation: false };
}

function getReferralWarning(appointment: Appointment): CancelWarning {
  const minutesUntilStart = getMinutesUntilStart(appointment);
  const isMoreThanFortyEightHoursAhead = minutesUntilStart >= MINIMUM_MINUTES_TO_KEEP_REFERRAL;

  if (isMoreThanFortyEightHoursAhead) {
    return withConfirmationQuestion(REFERRAL_CANCELLATION_WITH_ENOUGH_NOTICE_WARNINGS);
  }

  return withoutConfirmationQuestion(REFERRAL_CANCELLATION_WITHOUT_ENOUGH_NOTICE_WARNINGS);
}

function getCancelWarning(appointment: Appointment): CancelWarning {
  const isReferralAppointment = Boolean(appointment.beneficiaryMedicalReferral);

  if (isReferralAppointment) {
    return getReferralWarning(appointment);
  }

  const minutesUntilStart = getMinutesUntilStart(appointment);
  const isLessThanFortyEightHoursAhead = minutesUntilStart >= 0 && minutesUntilStart < MINIMUM_MINUTES_TO_KEEP_REFERRAL;

  if (isLessThanFortyEightHoursAhead) {
    return withoutConfirmationQuestion(PAID_CONSULTATION_CANCELLATION_WITHOUT_ENOUGH_NOTICE_WARNINGS);
  }

  return withConfirmationQuestion(PAID_CONSULTATION_CANCELLATION_WITH_ENOUGH_NOTICE_WARNINGS);
}

export default function CancelDialog({
  open,
  appointment,
  loading,
  onClose,
  onConfirm,
}: CancelDialogProps): ReactElement | null {
  if (!open || appointment === null) return null;

  const specialtyName = appointment.professional?.specialties?.[0]?.name || '';
  const doctorName = appointment.professional?.name || '';
  const warning = getCancelWarning(appointment);
  const lastParagraphIndex = warning.paragraphs.length - 1;

  return (
    <MessageDialog
      title="Cancelar consulta?"
      titleId="cancelar-titulo"
      layer={9998}
      actions={[
        { label: 'Voltar', variant: 'outline-secondary', onClick: onClose },
        {
          label: loading ? 'Aguarde...' : 'Cancelar consulta',
          variant: 'danger',
          onClick: onConfirm,
          isDisabled: loading,
        },
      ]}
    >
      <p style={{ ...MODAL_TEXT, marginBottom: '10.5px' }}>
        Você está prestes a cancelar o agendamento de <strong>{specialtyName}</strong> com o(a) Dr(a).{' '}
        <strong>{doctorName}</strong>.
      </p>
      {warning.paragraphs.map((paragraph, paragraphIndex) => (
        <p
          key={paragraphIndex}
          style={{
            ...MODAL_TEXT_MUTED,
            marginBottom: !warning.asksForConfirmation && paragraphIndex === lastParagraphIndex ? 0 : '14px',
          }}
        >
          {withEmphasis(paragraph)}
        </p>
      ))}
      {warning.asksForConfirmation && (
        <p style={{ ...MODAL_TEXT, fontWeight: 700, margin: 0 }}>Deseja continuar com o cancelamento?</p>
      )}
    </MessageDialog>
  );
}
