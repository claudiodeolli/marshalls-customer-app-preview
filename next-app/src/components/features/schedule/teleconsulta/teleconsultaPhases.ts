import {
  TELECONSULTA_ACCESS_WINDOW_IN_MINUTES,
  TELECONSULTA_ENTRY_WINDOW_IN_MINUTES,
  TELECONSULTA_PHASES,
  TELECONSULTA_PREPARATION_TEXTS,
} from './teleconsultaConstants';
import type { TeleconsultaPhase } from './teleconsulta.interface';

export function getTeleconsultaPhase(minutesUntilStart: number): TeleconsultaPhase | null {
  if (minutesUntilStart > TELECONSULTA_ACCESS_WINDOW_IN_MINUTES) {
    return null;
  }

  if (minutesUntilStart <= TELECONSULTA_ENTRY_WINDOW_IN_MINUTES) {
    return TELECONSULTA_PHASES.ENTRY;
  }

  return TELECONSULTA_PHASES.PREPARATION;
}

export function getCountdownMinuteUnit(minutesUntilStart: number): string {
  if (minutesUntilStart === 1) {
    return TELECONSULTA_PREPARATION_TEXTS.countdownMinuteSingular;
  }

  return TELECONSULTA_PREPARATION_TEXTS.countdownMinutePlural;
}
