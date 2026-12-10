import type { ReactElement } from 'react';
import { TELECONSULTA_ENTRY_TEXTS, TELECONSULTA_PREPARATION_TEXTS } from './teleconsultaConstants';
import type { TeleconsultaPhaseNoteProps } from './teleconsulta.interface';

function ClockIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function PersonIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2" />
    </svg>
  );
}

export default function TeleconsultaPhaseNote({ isEntryPhase }: TeleconsultaPhaseNoteProps): ReactElement {
  const phaseTexts = isEntryPhase ? TELECONSULTA_ENTRY_TEXTS : TELECONSULTA_PREPARATION_TEXTS;
  const badgeModifier = isEntryPhase ? ' _teleconsulta-phase-badge--entry' : ' _teleconsulta-phase-badge--preparation';

  return (
    <div className="_teleconsulta-phase-note" data-testid="teleconsulta-phase-note">
      <span
        className={`_teleconsulta-phase-badge${badgeModifier}`}
        data-testid="teleconsulta-phase-icon"
        data-phase-icon={isEntryPhase ? 'person' : 'clock'}
      >
        {isEntryPhase ? <PersonIcon /> : <ClockIcon />}
      </span>
      <div>
        <p className="_teleconsulta-phase-note-title">{phaseTexts.phaseTitle}</p>
        <p className="_teleconsulta-phase-note-text">{phaseTexts.phaseDescription}</p>
      </div>
    </div>
  );
}
