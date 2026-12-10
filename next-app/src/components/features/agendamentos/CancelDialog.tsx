import type { ReactElement } from 'react';
import {
  MODAL_OVERLAY,
  MODAL_CARD,
  MODAL_BODY,
  MODAL_TITLE,
  MODAL_TEXT,
  MODAL_TEXT_MUTED,
  MODAL_ACTIONS,
  MODAL_BUTTON,
} from '@/components/ui/modalScale';
import { withEmphasis } from '@/components/ui/emphasis';
import { getMinutesUntilStart } from '@/lib/appointmentTime';
import ModalPortal from '@/components/ui/ModalPortal';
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
    <ModalPortal>
      <div style={{ ...MODAL_OVERLAY, zIndex: 9998 }}>
        <div className="card mb-0 _modal-enter _app-modal-card" style={MODAL_CARD}>
          <div className="card-body" style={MODAL_BODY}>
            <h5 className="_modal-title" style={MODAL_TITLE}>
              Cancelar consulta?
            </h5>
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
            <div style={MODAL_ACTIONS}>
              <button className="btn btn-outline-secondary" style={MODAL_BUTTON} onClick={onClose}>
                Voltar
              </button>
              <button className="btn btn-danger" style={MODAL_BUTTON} disabled={loading} onClick={onConfirm}>
                {loading ? 'Aguarde...' : 'Cancelar consulta'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
