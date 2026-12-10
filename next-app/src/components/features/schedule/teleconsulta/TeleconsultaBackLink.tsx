'use client';

import { useRouter } from 'next/navigation';
import type { ReactElement } from 'react';
import { TELECONSULTA_PAGE_TEXTS, TELECONSULTA_ROUTE } from './teleconsultaConstants';

export default function TeleconsultaBackLink(): ReactElement {
  const router = useRouter();

  function goBackToAppointments(): void {
    router.push(TELECONSULTA_ROUTE);
  }

  return (
    <button type="button" className="_teleconsulta-back-link" onClick={goBackToAppointments}>
      <span aria-hidden="true">←</span>
      {TELECONSULTA_PAGE_TEXTS.backLink}
    </button>
  );
}
