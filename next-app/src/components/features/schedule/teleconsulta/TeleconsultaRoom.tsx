'use client';

import { useRouter } from 'next/navigation';
import type { ReactElement } from 'react';
import TeleconsultaIcon from './TeleconsultaIcon';
import { TELECONSULTA_ROOM_TEXTS, TELECONSULTA_ROUTE } from './teleconsultaConstants';
import type { TeleconsultaRoomProps } from './teleconsulta.interface';

export default function TeleconsultaRoom({ appointment }: TeleconsultaRoomProps): ReactElement | null {
  const router = useRouter();

  if (appointment === null) {
    return null;
  }

  const professionalName = appointment.professional?.name ?? '';
  const specialtyName = appointment.specialty?.name ?? '';

  function exitRoom(): void {
    router.push(TELECONSULTA_ROUTE);
  }

  return (
    <div className="_teleconsulta-room" data-testid="teleconsulta-room">
      <TeleconsultaIcon name="camera" size={64} testId="teleconsulta-camera-icon" />
      <p className="_teleconsulta-room-title">{TELECONSULTA_ROOM_TEXTS.title}</p>
      <p className="_teleconsulta-room-subtitle">
        Dr(a). {professionalName} — {specialtyName}
      </p>
      <p className="_teleconsulta-room-waiting">{TELECONSULTA_ROOM_TEXTS.waitingForDoctor}</p>
      <div className="_teleconsulta-room-status">
        <span className="_teleconsulta-room-status-dot" aria-hidden="true" />
        <span>{TELECONSULTA_ROOM_TEXTS.connected}</span>
      </div>
      <button type="button" className="_teleconsulta-room-exit" onClick={exitRoom}>
        {TELECONSULTA_ROOM_TEXTS.exit}
      </button>
    </div>
  );
}
