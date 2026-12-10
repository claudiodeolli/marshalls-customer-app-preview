import type { ReactElement } from 'react';
import TeleconsultaIcon from './TeleconsultaIcon';
import type { TeleconsultaAppointmentBannerProps } from './teleconsulta.interface';

export default function TeleconsultaAppointmentBanner({
  appointment,
}: TeleconsultaAppointmentBannerProps): ReactElement {
  const professionalName = appointment.professional?.name ?? '';
  const specialtyName = appointment.specialty?.name ?? '';
  const appointmentDate = appointment.detail?.date ?? '';
  const appointmentTime = appointment.detail?.from ?? '';

  return (
    <div className="_teleconsulta-appointment-banner" data-testid="teleconsulta-appointment-banner">
      <span>
        Consulta com <strong>Dr(a). {professionalName}</strong>
      </span>
      <span className="_teleconsulta-appointment-separator" aria-hidden="true">
        •
      </span>
      <strong>{specialtyName}</strong>
      <span className="_teleconsulta-appointment-separator" aria-hidden="true">
        •
      </span>
      <span className="_teleconsulta-appointment-date">
        <TeleconsultaIcon name="calendar" size={18} testId="teleconsulta-calendar-icon" />
        <span>
          {appointmentDate} às {appointmentTime}
        </span>
      </span>
    </div>
  );
}
