'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import Link from 'next/link';
import { USER } from '@/data/user';
import { useAuth } from '@/lib/AuthContext';
import { generateMockAppointments, mockHistory, mockReferrals } from '@/data/mockData';
import { aplicarReagendamentos } from '@/lib/reagendamentos';
import type { Appointment } from '@/models/appointment.model';
import type { AuthenticatedUser } from '@/models/auth.model';
import type { HistoryEntry } from '@/models/history-entry.model';
import type { HistoryDocument } from '@/models/history-document.model';
import Icon from './icons';
import {
  HOME_BENEFICIARY_ID,
  HOME_COPIED_FEEDBACK_DURATION_IN_MILLISECONDS,
  HOME_DEFAULT_DOCUMENT_LABEL,
  HOME_DEFAULT_REFERRAL_LABEL,
  HOME_DEFAULT_SPECIALTY_LABEL,
  HOME_DOCUMENT_LABELS,
  HOME_EMERGENCY_ORIGIN_LABEL,
  HOME_MAXIMUM_RECENT_DOCUMENTS,
  HOME_MONTH_ABBREVIATIONS,
  HOME_PREVIEW_STORAGE_KEY,
  HOME_QUICK_ACCESS_ITEMS,
  HOME_SCHEDULED_ORIGIN_LABEL,
} from './home.constants';
import type {
  HomePageData,
  HomePageDataOverride,
  PendingReferralSummary,
  RecentDocumentSummary,
  UpcomingAppointmentSummary,
} from './home.interface';

function getDisplayName(user: AuthenticatedUser | null): string {
  if (user?.firstName !== undefined && user.firstName.length > 0) return user.firstName;
  if (user?.name !== undefined && user.name.length > 0) return user.name.split(' ')[0];

  return USER.firstName;
}

function createDateTimeKey(dateText: string | null | undefined, timeText = '00:00'): string {
  if (dateText === null || dateText === undefined || dateText.length === 0) return '';

  const [day, month, year] = dateText.split('/');

  if (day === undefined || month === undefined || year === undefined) return '';

  return `${year}-${month}-${day}T${timeText}`;
}

function getCurrentDateTimeInSaoPaulo(): string {
  const dateParts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const readPart = (partType: string): string =>
    dateParts.find((datePart) => datePart.type === partType)?.value ?? '00';

  return `${readPart('year')}-${readPart('month')}-${readPart('day')}T${readPart('hour')}:${readPart('minute')}`;
}

function formatShortDate(dateText: string | null | undefined): string {
  if (dateText === null || dateText === undefined || dateText.length === 0) return '';

  const [day, month] = dateText.split('/');
  const monthName = HOME_MONTH_ABBREVIATIONS[Number(month) - 1];

  return monthName === undefined ? dateText : `${day} ${monthName}.`;
}

function formatShortTime(timeText: string | null | undefined): string {
  if (timeText === null || timeText === undefined || timeText.length === 0) return '';

  const [hour, minute] = timeText.split(':');

  return minute === '00' ? `${hour}h` : `${hour}h${minute}`;
}

function readStoredHistory(): HistoryEntry[] {
  try {
    const storedHistory: unknown = JSON.parse(localStorage.getItem('MOCK_HISTORY') ?? '[]');

    if (!Array.isArray(storedHistory)) return [];

    return storedHistory as HistoryEntry[];
  } catch {
    return [];
  }
}

function collectDocumentSummary(
  historyEntry: HistoryEntry,
  document: HistoryDocument,
  documentIndex: number,
): RecentDocumentSummary {
  return {
    chave: `${historyEntry.uuid}-${document.type}-${documentIndex}`,
    nome: HOME_DOCUMENT_LABELS[document.type] ?? HOME_DEFAULT_DOCUMENT_LABEL,
    origem: historyEntry.type === 'emergency' ? HOME_EMERGENCY_ORIGIN_LABEL : HOME_SCHEDULED_ORIGIN_LABEL,
    data: formatShortDate((historyEntry.appointmentBegin ?? '').split(' ')[0]),
    url: document.url,
  };
}

function collectRecentDocuments(historyEntries: HistoryEntry[]): RecentDocumentSummary[] {
  const orderedHistoryEntries = [...historyEntries].sort((firstEntry, secondEntry) => {
    const firstKey = createDateTimeKey((firstEntry.appointmentBegin ?? '').split(' ')[0]);
    const secondKey = createDateTimeKey((secondEntry.appointmentBegin ?? '').split(' ')[0]);

    return secondKey.localeCompare(firstKey);
  });

  const recentDocuments: RecentDocumentSummary[] = [];

  for (const historyEntry of orderedHistoryEntries) {
    for (const document of historyEntry.documents ?? []) {
      recentDocuments.push(collectDocumentSummary(historyEntry, document, recentDocuments.length));
    }
  }

  return recentDocuments.slice(0, HOME_MAXIMUM_RECENT_DOCUMENTS);
}

function findNextScheduledAppointment(appointments: Appointment[]): UpcomingAppointmentSummary | null {
  const currentDateTime = getCurrentDateTimeInSaoPaulo();
  const nextAppointment = appointments
    .filter((appointment) => appointment.status === 'SCHEDULED')
    .map((appointment) => ({
      appointment,
      dateTimeKey: createDateTimeKey(appointment.detail?.date, appointment.detail?.from),
    }))
    .filter(
      (appointmentWithKey) =>
        appointmentWithKey.dateTimeKey.length > 0 && appointmentWithKey.dateTimeKey >= currentDateTime,
    )
    .sort((firstAppointment, secondAppointment) =>
      firstAppointment.dateTimeKey.localeCompare(secondAppointment.dateTimeKey),
    )[0]?.appointment;

  if (nextAppointment === undefined) return null;

  return {
    especialidade:
      nextAppointment.specialty?.name ??
      nextAppointment.professional?.specialties?.[0]?.name ??
      HOME_DEFAULT_SPECIALTY_LABEL,
    profissional: nextAppointment.professional?.name ?? '',
    data: formatShortDate(nextAppointment.detail?.date),
    hora: formatShortTime(nextAppointment.detail?.from),
  };
}

function readPreviewOverride(): HomePageDataOverride | null {
  try {
    const storedOverride: unknown = JSON.parse(localStorage.getItem(HOME_PREVIEW_STORAGE_KEY) ?? 'null');

    if (typeof storedOverride !== 'object' || storedOverride === null) return null;

    return storedOverride as HomePageDataOverride;
  } catch {
    return null;
  }
}

function loadHomePageData(): HomePageData | null {
  if (typeof window === 'undefined') return null;

  const previewOverride = readPreviewOverride();
  const appointments = previewOverride?.appointments ?? aplicarReagendamentos(generateMockAppointments());
  const referrals = previewOverride?.referrals ?? mockReferrals;
  const historyEntries = previewOverride?.history ?? [...readStoredHistory(), ...mockHistory];
  const nextReferral = referrals.find((referral) => referral.status === 'PENDING');
  const pendingReferral: PendingReferralSummary | null =
    nextReferral === undefined
      ? null
      : {
          uuid: nextReferral.uuid,
          especialidade: nextReferral.specialty?.name ?? HOME_DEFAULT_REFERRAL_LABEL,
        };

  return {
    proxima: findNextScheduledAppointment(appointments),
    encaminhamento: pendingReferral,
    documentos: collectRecentDocuments(historyEntries),
  };
}

export default function HomePage(): ReactElement {
  const { user } = useAuth();
  const [homePageData, setHomePageData] = useState<HomePageData | null>(null);
  const [isBeneficiaryIdCopied, setIsBeneficiaryIdCopied] = useState(false);
  const copiedFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const displayName = getDisplayName(user);
  const displayInitial = displayName.length > 0 ? displayName[0].toUpperCase() : '?';

  useEffect(() => {
    setHomePageData(loadHomePageData());
  }, []);

  useEffect(
    () => () => {
      if (copiedFeedbackTimerRef.current === null) return;

      clearTimeout(copiedFeedbackTimerRef.current);
    },
    [],
  );

  function selectMenuToggle(): void {
    document.querySelector<HTMLButtonElement>('.header-navbar .menu-toggle')?.click();
  }

  async function copyBeneficiaryId(): Promise<void> {
    let hasCopied = false;

    try {
      await navigator.clipboard.writeText(HOME_BENEFICIARY_ID);
      hasCopied = true;
    } catch {
      hasCopied = false;
    }

    if (!hasCopied) {
      const temporaryField = document.createElement('textarea');
      temporaryField.value = HOME_BENEFICIARY_ID;
      temporaryField.setAttribute('readonly', '');
      temporaryField.style.position = 'fixed';
      temporaryField.style.opacity = '0';
      document.body.appendChild(temporaryField);
      temporaryField.select();

      try {
        hasCopied = document.execCommand('copy');
      } catch {
        hasCopied = false;
      }

      document.body.removeChild(temporaryField);
    }

    if (!hasCopied) return;

    setIsBeneficiaryIdCopied(true);

    if (copiedFeedbackTimerRef.current !== null) clearTimeout(copiedFeedbackTimerRef.current);

    copiedFeedbackTimerRef.current = setTimeout(
      () => setIsBeneficiaryIdCopied(false),
      HOME_COPIED_FEEDBACK_DURATION_IN_MILLISECONDS,
    );
  }

  return (
    <div className="_home-page">
      <header className="_home-hero">
        <div className="_home-hero__topo">
          <button type="button" className="_home-menu" aria-label="Abrir menu" onClick={selectMenuToggle}>
            <Icon name="menu" size={26} />
          </button>
          <Link href="/meus-dados" className="_home-avatar" aria-label={`Perfil de ${displayName}`}>
            {displayInitial}
          </Link>
        </div>

        <h1 className="_home-ola">Olá, {displayName}!</h1>

        <div className="_home-id">
          <Icon name="user" size={17} />
          <span>Seu ID é:</span>
          <strong>{HOME_BENEFICIARY_ID}</strong>
          <button type="button" className="_home-copiar" onClick={copyBeneficiaryId}>
            <Icon name="copy" size={15} />
            <span aria-live="polite">{isBeneficiaryIdCopied ? 'Copiado!' : 'Copiar'}</span>
          </button>
        </div>

        <p className="_home-sub">Acompanhe seus próximos cuidados.</p>
      </header>

      <div className="_home-corpo">
        <section className="_home-secao _home-secao--consulta">
          <h2 className="_home-titulo">Sua próxima consulta</h2>

          {homePageData !== null && homePageData.proxima !== null ? (
            <div className="_home-card _home-consulta">
              <span className="_home-icone">
                <Icon name="calendar" size={24} />
              </span>
              <span className="_home-divisor" aria-hidden="true" />
              <div className="_home-consulta__info">
                <div className="_home-consulta__topo">
                  <strong className="_home-especialidade">{homePageData.proxima.especialidade}</strong>
                  <span className="_home-badge">
                    <Icon name="check" size={12} />
                    Agendada
                  </span>
                </div>
                {homePageData.proxima.profissional.length > 0 && (
                  <span className="_home-profissional">Dr(a). {homePageData.proxima.profissional}</span>
                )}
                <span className="_home-quando">
                  {homePageData.proxima.data} • {homePageData.proxima.hora}
                </span>
              </div>
              <Link href="/agendamentos" className="_home-ver">
                Ver agendamento <Icon name="arrow" size={14} />
              </Link>
            </div>
          ) : homePageData !== null ? (
            <Link href="/agendamentos" className="_home-card _home-reservado">
              <span className="_home-icone">
                <Icon name="calendar" size={24} />
              </span>
              <span className="_home-divisor" aria-hidden="true" />
              <span className="_home-reservado__texto">Agendamentos</span>
            </Link>
          ) : null}
        </section>

        <section className="_home-secao _home-secao--encaminhamento">
          <h2 className="_home-titulo">Encaminhamentos pendentes</h2>

          {homePageData !== null && homePageData.encaminhamento !== null ? (
            <div className="_home-card _home-encaminhamento">
              <span className="_home-icone">
                <Icon name="heart" size={24} />
              </span>
              <span className="_home-divisor" aria-hidden="true" />
              <span className="_home-encaminhamento__nome">{homePageData.encaminhamento.especialidade}</span>
              <Link href={`/schedule/calendar?referral=${homePageData.encaminhamento.uuid}`} className="_home-agendar">
                Agendar
              </Link>
            </div>
          ) : homePageData !== null ? (
            <Link href="/encaminhamentos" className="_home-card _home-reservado">
              <span className="_home-icone">
                <Icon name="clipboard" size={24} />
              </span>
              <span className="_home-divisor" aria-hidden="true" />
              <span className="_home-reservado__texto">Encaminhamentos</span>
            </Link>
          ) : null}
        </section>

        {homePageData !== null && homePageData.documentos.length > 0 && (
          <section className="_home-secao _home-secao--documentos">
            <h2 className="_home-titulo">Documentos recentes</h2>
            <div className="_home-docs">
              {homePageData.documentos.map((document) => (
                <a
                  key={document.chave}
                  href={document.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="_home-doc"
                >
                  <span className="_home-doc__icone">
                    <Icon name="document" size={20} />
                  </span>
                  <span className="_home-doc__info">
                    <span className="_home-doc__nome">{document.nome}</span>
                    <span className="_home-doc__origem">
                      {document.origem} • {document.data}
                    </span>
                  </span>
                  <span className="_home-doc__seta">
                    <Icon name="chevron" size={18} />
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="_home-secao _home-secao--acessos">
          <h2 className="_home-titulo">Acessos rápidos</h2>
          <div className="_home-acessos">
            {HOME_QUICK_ACCESS_ITEMS.map((quickAccessItem) => (
              <Link key={quickAccessItem.href} href={quickAccessItem.href} className="_home-acesso">
                <span className="_home-acesso__icone">
                  <Icon name={quickAccessItem.iconName} size={22} />
                </span>
                <span className="_home-acesso__label">{quickAccessItem.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
