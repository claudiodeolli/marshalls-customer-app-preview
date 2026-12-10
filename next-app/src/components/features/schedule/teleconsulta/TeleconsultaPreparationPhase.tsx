import type { ReactElement } from 'react';
import TeleconsultaAppointmentBanner from './TeleconsultaAppointmentBanner';
import TeleconsultaBackLink from './TeleconsultaBackLink';
import TeleconsultaIcon from './TeleconsultaIcon';
import TeleconsultaPhaseNote from './TeleconsultaPhaseNote';
import { TELECONSULTA_PAGE_TEXTS, TELECONSULTA_PREPARATION_TEXTS } from './teleconsultaConstants';
import type { TeleconsultaPreparationPhaseProps } from './teleconsulta.interface';
import { getCountdownMinuteUnit } from './teleconsultaPhases';

export default function TeleconsultaPreparationPhase({
  appointment,
  minutesUntilStart,
}: TeleconsultaPreparationPhaseProps): ReactElement | null {
  if (appointment === null) {
    return null;
  }

  return (
    <div className="_teleconsulta-phase" data-testid="teleconsulta-phase-one">
      <TeleconsultaAppointmentBanner appointment={appointment} />

      <div className="_teleconsulta-preparation">
        <TeleconsultaIcon name="clipboard" size={38} testId="teleconsulta-clipboard-icon" />
        <div className="_teleconsulta-preparation-content">
          <p className="_teleconsulta-preparation-heading">{TELECONSULTA_PREPARATION_TEXTS.heading}</p>

          <ul className="_teleconsulta-preparation-list">
            <li className="_teleconsulta-preparation-item" data-testid="teleconsulta-preparation-item">
              <span className="_teleconsulta-preparation-bullet" aria-hidden="true" />
              <TeleconsultaIcon name="pen" size={34} testId="teleconsulta-pen-icon" />
              <p className="_teleconsulta-preparation-text">{TELECONSULTA_PREPARATION_TEXTS.penItem}</p>
            </li>
            <li className="_teleconsulta-preparation-item" data-testid="teleconsulta-preparation-item">
              <span className="_teleconsulta-preparation-bullet" aria-hidden="true" />
              <TeleconsultaIcon name="identityDocument" size={34} testId="teleconsulta-document-icon" />
              <p className="_teleconsulta-preparation-text">{TELECONSULTA_PREPARATION_TEXTS.documentItem}</p>
            </li>
          </ul>
        </div>
      </div>

      <p className="_teleconsulta-countdown" data-testid="teleconsulta-countdown">
        {TELECONSULTA_PREPARATION_TEXTS.countdownIntro}{' '}
        <strong>
          {minutesUntilStart} {getCountdownMinuteUnit(minutesUntilStart)}
        </strong>
      </p>

      <button
        type="button"
        className="_teleconsulta-start-button _teleconsulta-start-button--locked"
        data-testid="teleconsulta-start-button"
        disabled
      >
        {TELECONSULTA_PAGE_TEXTS.startButton}
      </button>

      <TeleconsultaBackLink />
      <TeleconsultaPhaseNote isEntryPhase={false} />
    </div>
  );
}
