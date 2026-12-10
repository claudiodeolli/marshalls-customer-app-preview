import type { ReactElement } from 'react';
import { withEmphasis } from '@/components/ui/emphasis';
import ModalPortal from '@/components/ui/ModalPortal';
import {
  MODAL_OVERLAY,
  MODAL_CARD,
  MODAL_BODY,
  MODAL_TITLE,
  MODAL_TEXT,
  MODAL_ACTIONS,
  MODAL_BUTTON,
} from '@/components/ui/modalScale';
import { RESCHEDULE_CONTENT_BY_ORIGIN } from './RescheduleDialog.constants';
import type { RescheduleDialogProps, RescheduleOrigin, RescheduleParagraphValues } from './RescheduleDialog.interface';

function buildRescheduleParagraphs({ specialtyName, doctorName, rule }: RescheduleParagraphValues): string[] {
  return [
    `Você está prestes a reagendar a consulta de **${specialtyName}** com o(a) Dr(a). **${doctorName}**.`,
    `O reagendamento é permitido até **${rule}**.`,
    'Ao continuar, você poderá **escolher uma nova data e horário para esta consulta**.',
    '**Deseja continuar com o reagendamento?**',
  ];
}

export default function RescheduleDialog({
  appointment,
  onBack,
  onConfirm,
}: RescheduleDialogProps): ReactElement | null {
  if (appointment === null) return null;

  const origin: RescheduleOrigin = appointment.beneficiaryMedicalReferral ? 'referral' : 'avulsa';
  const paragraphs = buildRescheduleParagraphs({
    specialtyName: appointment.specialty?.name ?? appointment.professional?.specialties?.[0]?.name ?? 'consulta',
    doctorName: appointment.professional?.name ?? 'profissional',
    rule: RESCHEDULE_CONTENT_BY_ORIGIN[origin].rule,
  });

  return (
    <ModalPortal>
      <div
        style={MODAL_OVERLAY}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reagendar-titulo"
        onClick={(event) => {
          if (event.target === event.currentTarget) onBack();
        }}
      >
        <div className="card mb-0 _app-modal-card" data-testid="reagendar-confirmacao" style={MODAL_CARD}>
          <div style={MODAL_BODY}>
            <h5 id="reagendar-titulo" className="_modal-title" style={MODAL_TITLE}>
              Reagendar consulta?
            </h5>
            {paragraphs.map((paragraph, paragraphIndex) => (
              <p key={paragraphIndex} style={MODAL_TEXT}>
                {withEmphasis(paragraph)}
              </p>
            ))}
            <div style={MODAL_ACTIONS}>
              <button type="button" className="btn btn-outline-secondary" style={MODAL_BUTTON} onClick={onBack}>
                Voltar
              </button>
              <button type="button" className="btn btn-primary" style={MODAL_BUTTON} onClick={onConfirm}>
                Reagendar consulta
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
