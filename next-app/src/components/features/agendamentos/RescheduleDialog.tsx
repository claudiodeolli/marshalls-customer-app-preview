import type { ReactElement } from 'react';
import { withEmphasis } from '@/components/ui/emphasis';
import MessageDialog from '@/components/ui/MessageDialog';
import { MODAL_TEXT } from '@/components/ui/modalScale';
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
    <MessageDialog
      title="Reagendar consulta?"
      titleId="reagendar-titulo"
      testId="reagendar-confirmacao"
      isAnimated={false}
      onOverlayClick={(event) => {
        if (event.target === event.currentTarget) onBack();
      }}
      actions={[
        { label: 'Voltar', variant: 'outline-secondary', onClick: onBack },
        { label: 'Reagendar consulta', variant: 'primary', onClick: onConfirm },
      ]}
    >
      {paragraphs.map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex} style={MODAL_TEXT}>
          {withEmphasis(paragraph)}
        </p>
      ))}
    </MessageDialog>
  );
}
