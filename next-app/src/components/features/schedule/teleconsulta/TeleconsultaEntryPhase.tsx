import type { ReactElement } from 'react';
import TeleconsultaBackLink from './TeleconsultaBackLink';
import TeleconsultaIcon from './TeleconsultaIcon';
import TeleconsultaPhaseNote from './TeleconsultaPhaseNote';
import { TELECONSULTA_ENTRY_TEXTS, TELECONSULTA_PAGE_TEXTS } from './teleconsultaConstants';
import type { TeleconsultaEntryPhaseProps } from './teleconsulta.interface';

export default function TeleconsultaEntryPhase({
  appointment,
  onStart,
}: TeleconsultaEntryPhaseProps): ReactElement | null {
  if (appointment === null) {
    return null;
  }

  const professionalName = appointment.professional?.name ?? '';

  return (
    <div className="_teleconsulta-phase" data-testid="teleconsulta-phase-two">
      <div className="_teleconsulta-doctor-banner" data-testid="teleconsulta-doctor-banner">
        <TeleconsultaIcon name="doctor" size={42} testId="teleconsulta-doctor-icon" />
        <div>
          <p className="_teleconsulta-doctor-title">
            Dr(a). {professionalName} {TELECONSULTA_ENTRY_TEXTS.doctorAvailableSuffix}
          </p>
          <p className="_teleconsulta-doctor-status">
            <span className="_teleconsulta-doctor-status-dot" aria-hidden="true" />
            {TELECONSULTA_ENTRY_TEXTS.doctorReady}
          </p>
        </div>
      </div>

      <p className="_teleconsulta-instruction" data-testid="teleconsulta-instruction">
        <span className="_teleconsulta-instruction-desktop">{TELECONSULTA_ENTRY_TEXTS.instructionDesktop}</span>
        <span className="_teleconsulta-instruction-mobile">{TELECONSULTA_ENTRY_TEXTS.instructionMobile}</span>
      </p>

      <button
        type="button"
        className="_teleconsulta-start-button _teleconsulta-start-button--ready"
        data-testid="teleconsulta-start-button"
        onClick={onStart}
      >
        {TELECONSULTA_PAGE_TEXTS.startButton}
      </button>

      <TeleconsultaBackLink />
      <TeleconsultaPhaseNote isEntryPhase />
    </div>
  );
}
