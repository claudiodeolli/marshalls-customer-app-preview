'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import type { ReactElement } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/lib/AuthContext';
import { mockSpecialties, getMockAvailability, mockReferrals } from '@/data/mockData';
import BookingSuccessScreen from '@/components/features/schedule/BookingSuccessScreen';
import PaymentConfirmModal from '@/components/features/schedule/PaymentConfirmModal';
import PaymentSelectStep from '@/components/features/schedule/PaymentSelectStep';
import PaymentPixStep from '@/components/features/schedule/PaymentPixStep';
import PaymentCardStep from '@/components/features/schedule/PaymentCardStep';
import type { PaymentCardForm } from '@/components/features/schedule/PaymentCardStep.interface';
import PaymentSuccessStep from '@/components/features/schedule/PaymentSuccessStep';
import SlotChoiceModal from '@/components/features/schedule/SlotChoiceModal';
import ReferralModal from '@/components/features/schedule/ReferralModal';
import BookingRulesAlert from '@/components/features/schedule/BookingRulesAlert';
import SkeletonSpecialtyList from '@/components/features/schedule/SkeletonSpecialtyList';
import SkeletonSlots from '@/components/features/schedule/SkeletonSlots';
import { useHistoricoDeEtapas } from '@/hooks/useHistoricoDeEtapas';
import { registrarReagendamento } from '@/lib/reagendamentos';
import { esperarPrimeiraCarga } from '@/lib/loadingDelay';
import type { Appointment } from '@/models/appointment.model';
import type { AvailabilitySlot } from '@/models/availability-slot.model';
import type { HistoryEntry } from '@/models/history-entry.model';
import type { Referral } from '@/models/referral.model';
import type { SpecialtyOffer } from '@/models/specialty.model';
import { IS_MOCK } from '@/constants/environment.constants';
import {
  CALENDAR_APPOINTMENTS_ROUTE,
  CALENDAR_AVAILABILITY_DAYS_AHEAD,
  CALENDAR_BOOKING_FALLBACK_ERROR_MESSAGE,
  CALENDAR_DESKTOP_MIN_WIDTH_IN_PIXELS,
  CALENDAR_MOCK_BACK_NAVIGATION_DELAY_IN_MILLISECONDS,
  CALENDAR_MOCK_BOOKING_DELAY_IN_MILLISECONDS,
  CALENDAR_MOCK_HISTORY_STORAGE_KEY,
  CALENDAR_MOCK_SLOT_DELAY_IN_MILLISECONDS,
  CALENDAR_MONTH_LABELS,
  CALENDAR_PENDING_AVULSA_STORAGE_KEY,
  CALENDAR_SLOT_SCROLL_DELAY_IN_MILLISECONDS,
  CALENDAR_WEEK_DAY_LABELS,
  EXEMPT_SPECIALTY_NAMES,
  ORIGIN_NOTICE_LINES,
  ORIGIN_NOTICE_SPACING_IN_PIXELS,
} from './calendar.constants';
import type {
  CalendarPaymentStep,
  CalendarStageSnapshot,
  ConfirmedAppointment,
  UserSubscriptionPlan,
} from './calendar.interface';

function buildCalendar(year: number, month: number): Array<number | null> {
  const firstWeekDay = new Date(year, month, 1).getDay();
  const numberOfDays = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [];

  for (let dayIndex = 0; dayIndex < firstWeekDay; dayIndex += 1) cells.push(null);
  for (let dayNumber = 1; dayNumber <= numberOfDays; dayNumber += 1) cells.push(dayNumber);
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

function createDateStringFromParts(year: number, month: number, day: number): string {
  return `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;
}

function readMonthAndYearFromDateText(dateText: string): { monthIndex: number; year: number } {
  const [, monthText, yearText] = dateText.split('/');

  return { monthIndex: Number(monthText) - 1, year: Number(yearText) };
}

function padNumber(value: number): string {
  return String(value).padStart(2, '0');
}

function readResponseErrorMessage(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  if (!('response' in error)) return null;

  const errorResponse = error.response;

  if (typeof errorResponse !== 'object' || errorResponse === null) return null;
  if (!('data' in errorResponse)) return null;

  const errorData = errorResponse.data;

  if (typeof errorData !== 'object' || errorData === null) return null;
  if (!('message' in errorData)) return null;

  return typeof errorData.message === 'string' ? errorData.message : null;
}

function getBookingErrorMessage(error: unknown): string {
  return readResponseErrorMessage(error) ?? CALENDAR_BOOKING_FALLBACK_ERROR_MESSAGE;
}

function readUserSubscriptionPlans(authenticatedUser: unknown): UserSubscriptionPlan[] {
  if (typeof authenticatedUser !== 'object' || authenticatedUser === null) return [];
  if (!('plans' in authenticatedUser)) return [];

  const plans = authenticatedUser.plans;

  if (!Array.isArray(plans)) return [];

  return plans.filter((plan): plan is UserSubscriptionPlan => typeof plan === 'object' && plan !== null);
}

function readStoredHistoryRecords(): HistoryEntry[] {
  try {
    const storedHistory: unknown = JSON.parse(localStorage.getItem(CALENDAR_MOCK_HISTORY_STORAGE_KEY) ?? '[]');

    if (!Array.isArray(storedHistory)) return [];

    return storedHistory as HistoryEntry[];
  } catch {
    return [];
  }
}

function ScheduleContent(): ReactElement {
  const router = useRouter();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const urlReferral = searchParams.get('referral') ?? '';
  const urlAvulsaSpec = searchParams.get('avulsaSpec') ?? '';
  const rescheduleFromUuid = searchParams.get('reagendarDe') ?? '';

  const [referralId, setReferralId] = useState(urlReferral);
  const [opensAtCalendar] = useState(urlReferral.length > 0 || urlAvulsaSpec.length > 0);

  const [isLoadingSpecialties, setIsLoadingSpecialties] = useState(true);
  const [specialties, setSpecialties] = useState<SpecialtyOffer[]>([]);
  const [specialtySearch, setSpecialtySearch] = useState('');

  const [isSpecialtyLocked, setIsSpecialtyLocked] = useState(false);
  const [lockedSpecialtyUuid, setLockedSpecialtyUuid] = useState<string | null>(null);

  const [selectedSpecialty, setSelectedSpecialty] = useState<SpecialtyOffer | null>(null);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);
  const [availabilities, setAvailabilities] = useState<AvailabilitySlot[]>([]);
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set());

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);

  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState<ConfirmedAppointment | null>(null);

  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [isLoadingReferrals, setIsLoadingReferrals] = useState(false);
  const [pendingSpecialty, setPendingSpecialty] = useState<SpecialtyOffer | null>(null);

  const [showPrices, setShowPrices] = useState(false);

  const [paymentStep, setPaymentStep] = useState<CalendarPaymentStep | null>(null);
  const [avulsaSpecialty, setAvulsaSpecialty] = useState<SpecialtyOffer | null>(null);
  const [cardForm, setCardForm] = useState<PaymentCardForm>({ number: '', name: '', expiry: '', cvv: '' });
  const [showPaymentConfirm, setShowPaymentConfirm] = useState(false);
  const [showSlotChoiceModal, setShowSlotChoiceModal] = useState(false);
  const [showPaymentRules, setShowPaymentRules] = useState(false);
  const [avulsaBooked, setAvulsaBooked] = useState(false);
  const [avulsaConfirmed, setAvulsaConfirmed] = useState(false);
  const [breadcrumbTarget, setBreadcrumbTarget] = useState('');
  const [calendarNeedsBottomSpace, setCalendarNeedsBottomSpace] = useState<boolean | null>(null);

  const slotsRef = useRef<HTMLDivElement | null>(null);
  const calendarStepRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const calendarStep = calendarStepRef.current;

    if (calendarStep === null) {
      setCalendarNeedsBottomSpace(null);
      return undefined;
    }

    let animationFrame = 0;

    const measure = (): void => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(() => {
        const scrollPosition = window.scrollY;
        const previousPadding = calendarStep.style.paddingBottom;
        const appContent = document.querySelector<HTMLElement>('.app-content');

        if (appContent === null) return;

        const previousAppPadding = appContent.style.getPropertyValue('padding-bottom');
        const previousAppPriority = appContent.style.getPropertyPriority('padding-bottom');
        const previousTransition = appContent.style.getPropertyValue('transition-duration');
        const previousTransitionPriority = appContent.style.getPropertyPriority('transition-duration');
        const isDesktopLayout = window.innerWidth >= CALENDAR_DESKTOP_MIN_WIDTH_IN_PIXELS;
        const mobileStructuralPadding = isDesktopLayout
          ? 0
          : parseFloat(getComputedStyle(appContent).paddingBottom) || 0;

        calendarStep.style.paddingBottom = '0px';

        if (isDesktopLayout) {
          appContent.style.setProperty('transition-duration', '0s', 'important');
          appContent.style.setProperty('padding-bottom', '0px', 'important');
        }

        const contentHeight = document.documentElement.scrollHeight - (isDesktopLayout ? 0 : mobileStructuralPadding);
        const needsBottomSpace = contentHeight > document.documentElement.clientHeight;

        calendarStep.style.paddingBottom = previousPadding;

        if (isDesktopLayout) {
          if (previousAppPadding.length > 0) {
            appContent.style.setProperty('padding-bottom', previousAppPadding, previousAppPriority);
          } else {
            appContent.style.removeProperty('padding-bottom');
          }

          void getComputedStyle(appContent).paddingBottom;

          if (previousTransition.length > 0) {
            appContent.style.setProperty('transition-duration', previousTransition, previousTransitionPriority);
          } else {
            appContent.style.removeProperty('transition-duration');
          }
        }

        if (window.innerWidth >= CALENDAR_DESKTOP_MIN_WIDTH_IN_PIXELS && !needsBottomSpace) {
          appContent.classList.add('_issue-68-calendar-static');
        } else {
          appContent.classList.remove('_issue-68-calendar-static');
        }

        void document.documentElement.scrollHeight;

        if (window.scrollY !== scrollPosition) window.scrollTo(window.scrollX, scrollPosition);

        setCalendarNeedsBottomSpace(needsBottomSpace);
      });
    };

    const contentWrapper = document.querySelector('.content-wrapper');
    const resizeObserver = new ResizeObserver(measure);

    resizeObserver.observe(calendarStep);

    if (contentWrapper !== null) resizeObserver.observe(contentWrapper);

    window.addEventListener('resize', measure);
    measure();

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', measure);

      const scrollPosition = window.scrollY;
      document.querySelector('.app-content')?.classList.remove('_issue-68-calendar-static');
      void document.documentElement.scrollHeight;

      if (window.scrollY !== scrollPosition) window.scrollTo(window.scrollX, scrollPosition);
    };
  }, [paymentStep, selectedDate, selectedSpecialty, isLoadingAvailability, slots.length]);

  useEffect(() => {
    if (paymentStep !== 'select') return undefined;

    window.scrollTo(0, 0);
    const animationFrame = requestAnimationFrame(() => window.scrollTo(0, 0));

    return () => cancelAnimationFrame(animationFrame);
  }, [paymentStep]);

  useEffect(() => {
    function handleBreadcrumbNavigation(event: Event): void {
      if (!(event instanceof CustomEvent)) return;
      if (typeof event.detail !== 'string') return;

      setBreadcrumbTarget(event.detail);
    }

    window.addEventListener('avulsa-breadcrumb-navigate', handleBreadcrumbNavigation);

    return () => window.removeEventListener('avulsa-breadcrumb-navigate', handleBreadcrumbNavigation);
  }, []);

  useEffect(() => {
    async function loadSpecialties(): Promise<void> {
      try {
        if (IS_MOCK) {
          await esperarPrimeiraCarga();
          setSpecialties(mockSpecialties);
          return;
        }

        const response = await api.get('/api/schedule/specialties');
        const responseData: unknown = response.data;
        setSpecialties(Array.isArray(responseData) ? (responseData as SpecialtyOffer[]) : []);
      } catch {
        setSpecialties([]);
      } finally {
        setIsLoadingSpecialties(false);
      }
    }

    loadSpecialties();
  }, []);

  const showMonthOfFirstAvailability = useCallback((availabilityData: AvailabilitySlot[]): void => {
    const firstAvailability = availabilityData[0];

    if (firstAvailability === undefined) return;

    const firstAvailabilityDate = readMonthAndYearFromDateText(firstAvailability.date);

    if (Number.isNaN(firstAvailabilityDate.monthIndex) || Number.isNaN(firstAvailabilityDate.year)) return;

    setViewMonth(firstAvailabilityDate.monthIndex);
    setViewYear(firstAvailabilityDate.year);
  }, []);

  const fetchAvailability = useCallback(
    async (specialty: SpecialtyOffer): Promise<void> => {
      setIsLoadingAvailability(true);
      setAvailabilities([]);
      setAvailableDates(new Set());

      try {
        let availabilityData: AvailabilitySlot[];

        if (IS_MOCK) {
          availabilityData = getMockAvailability(specialty.uuid);
        } else {
          const now = new Date();
          const endDate = new Date(now);
          endDate.setDate(endDate.getDate() + CALENDAR_AVAILABILITY_DAYS_AHEAD);

          const response = await api.post('/api/schedule/specialty-availability', {
            specialtyUuid: specialty.uuid,
            dateInitial: createDateStringFromParts(now.getFullYear(), now.getMonth(), now.getDate()),
            dateFinal: createDateStringFromParts(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()),
          });
          const responseData: unknown = response.data;
          availabilityData = Array.isArray(responseData) ? (responseData as AvailabilitySlot[]) : [];
        }

        setAvailabilities(availabilityData);
        setAvailableDates(new Set(availabilityData.map((availability) => availability.date)));
        showMonthOfFirstAvailability(availabilityData);
      } catch {
        setAvailabilities([]);
        setAvailableDates(new Set());
      } finally {
        setIsLoadingAvailability(false);
      }
    },
    [showMonthOfFirstAvailability],
  );

  const doSelectSpecialty = useCallback(
    (specialty: SpecialtyOffer): void => {
      window.scrollTo(0, 0);
      setSelectedSpecialty(specialty);
      setSelectedDate(null);
      setSlots([]);
      setSelectedSlot(null);
      fetchAvailability(specialty);
    },
    [fetchAvailability],
  );

  useEffect(() => {
    if (urlReferral.length === 0) return;
    if (isLoadingSpecialties) return;
    if (specialties.length === 0) return;

    async function selectReferralSpecialty(): Promise<void> {
      try {
        let referral: Referral | null;

        if (IS_MOCK) {
          referral = mockReferrals.find((mockReferral) => mockReferral.uuid === urlReferral) ?? null;
        } else {
          const response = await api.get('/api/referrals');
          const responseData: unknown = response.data;
          referral = Array.isArray(responseData)
            ? ((responseData as Referral[]).find((candidateReferral) => candidateReferral.uuid === urlReferral) ?? null)
            : null;
        }

        if (referral === null) return;

        const referralSpecialty = referral.specialty ?? null;

        if (referralSpecialty === null) return;

        const matchedSpecialty = specialties.find(
          (specialty) =>
            (specialty.uuid.length > 0 && specialty.uuid === referralSpecialty.uuid) ||
            specialty.name === referralSpecialty.name,
        );

        if (matchedSpecialty === undefined) return;

        setIsSpecialtyLocked(true);
        setLockedSpecialtyUuid(matchedSpecialty.uuid);
        doSelectSpecialty(matchedSpecialty);
      } catch {
        return;
      }
    }

    selectReferralSpecialty();
  }, [urlReferral, isLoadingSpecialties, specialties, doSelectSpecialty]);

  useEffect(() => {
    if (urlAvulsaSpec.length === 0) return;
    if (isLoadingSpecialties) return;
    if (specialties.length === 0) return;

    const matchedSpecialty = specialties.find((specialty) => specialty.uuid === urlAvulsaSpec);

    if (matchedSpecialty === undefined) return;

    setShowPrices(false);
    setAvulsaConfirmed(true);
    setAvulsaSpecialty(matchedSpecialty);
    setIsSpecialtyLocked(true);
    setLockedSpecialtyUuid(matchedSpecialty.uuid);
    doSelectSpecialty(matchedSpecialty);
  }, [urlAvulsaSpec, isLoadingSpecialties, specialties, doSelectSpecialty]);

  async function fetchReferrals(): Promise<void> {
    setIsLoadingReferrals(true);

    try {
      if (IS_MOCK) {
        await esperarPrimeiraCarga();
        setReferrals(mockReferrals);
        return;
      }

      const response = await api.get('/api/referrals');
      const responseData: unknown = response.data;
      setReferrals(Array.isArray(responseData) ? (responseData as Referral[]) : []);
    } catch {
      setReferrals([]);
    } finally {
      setIsLoadingReferrals(false);
    }
  }

  function handleSpecialtyClick(specialty: SpecialtyOffer): void {
    if (isLoadingAvailability || isSpecialtyLocked) return;

    if (showPrices) {
      setAvulsaSpecialty(specialty);
      setShowSlotChoiceModal(true);
      return;
    }

    let requiresReferral: boolean;

    if (IS_MOCK) {
      requiresReferral = specialty.referral === true;
    } else {
      const userPlans = readUserSubscriptionPlans(user);
      const hasSubscription = userPlans.some((plan) => plan.paymentType === 'S');
      const hasAvulsa = userPlans.some((plan) => plan.paymentType === 'A');
      requiresReferral = hasSubscription && !EXEMPT_SPECIALTY_NAMES.includes(specialty.name) && !hasAvulsa;
    }

    if (requiresReferral && referralId.length === 0) {
      setPendingSpecialty(specialty);
      setIsReferralModalOpen(true);
      fetchReferrals();
      return;
    }

    doSelectSpecialty(specialty);
  }

  function handleReferralItemClick(referral: Referral): void {
    setReferralId(referral.uuid);
  }

  function handleReferralModalClose(): void {
    setIsReferralModalOpen(false);
    setReferralId('');
    setPendingSpecialty(null);
  }

  function handleAvulsa(): void {
    setIsReferralModalOpen(false);
    setReferralId('');
    setPendingSpecialty(null);
    setSelectedSpecialty(null);
    setSelectedDate(null);
    setSlots([]);
    setSelectedSlot(null);
    setAvailabilities([]);
    setAvailableDates(new Set());
    setShowPrices(true);
    setAvulsaBooked(false);
    setAvulsaConfirmed(false);
    setShowSlotChoiceModal(false);
    setPaymentStep(null);
    setAvulsaBreadcrumbStep('adquirir');
  }

  const setAvulsaBreadcrumbStep = useCallback((step: string, previousStep?: string): void => {
    if (typeof window === 'undefined') return;

    const currentSearchParams = new URLSearchParams(window.location.search);
    currentSearchParams.set('avulsaEtapa', step);

    if (step === 'confirmacao' && previousStep !== undefined) {
      currentSearchParams.set('avulsaRetorno', previousStep);
    } else {
      currentSearchParams.delete('avulsaRetorno');
    }

    window.history.replaceState(null, '', `${window.location.pathname}?${currentSearchParams.toString()}`);
    window.dispatchEvent(new Event('avulsa-breadcrumb-change'));
  }, []);

  const setReferralBreadcrumbStep = useCallback((step: string, id?: string): void => {
    if (typeof window === 'undefined') return;

    const currentSearchParams = new URLSearchParams(window.location.search);

    if (id !== undefined && id.length > 0) currentSearchParams.set('referral', id);

    currentSearchParams.set('referralEtapa', step);
    window.history.replaceState(null, '', `${window.location.pathname}?${currentSearchParams.toString()}`);
    window.dispatchEvent(new Event('avulsa-breadcrumb-change'));
  }, []);

  const currentStage = isConfirmed
    ? 'confirmado'
    : paymentStep !== null
      ? `pagamento-${paymentStep}`
      : selectedSpecialty !== null
        ? 'calendario'
        : showPrices
          ? 'precos'
          : 'especialidades';

  const stageSnapshot: CalendarStageSnapshot = {
    referralId,
    specialtyLocked: isSpecialtyLocked,
    lockedSpecialtyUuid,
    selectedSpecialty,
    showPrices,
    paymentStep,
    selectedDate,
    selectedSlot,
  };

  const restoreStage = useCallback((snapshot: CalendarStageSnapshot): void => {
    setReferralId(snapshot.referralId);
    setIsSpecialtyLocked(snapshot.specialtyLocked);
    setLockedSpecialtyUuid(snapshot.lockedSpecialtyUuid);
    setSelectedSpecialty(snapshot.selectedSpecialty);
    setShowPrices(snapshot.showPrices);
    setPaymentStep(snapshot.paymentStep);
    setSelectedDate(snapshot.selectedDate);
    setSelectedSlot(snapshot.selectedSlot);
  }, []);

  // With the specialty already in the address, the list shown while it loads is
  // not a step the person went through: going back must leave this screen.
  const historyStage = opensAtCalendar && currentStage === 'especialidades' ? 'calendario' : currentStage;

  useHistoricoDeEtapas(historyStage, stageSnapshot, restoreStage);

  useEffect(() => {
    const currentSearchParams = new URLSearchParams(window.location.search);

    if (referralId.length > 0) {
      if (isConfirmed && currentSearchParams.get('referralEtapa') !== 'confirmacao') {
        setReferralBreadcrumbStep('confirmacao', referralId);
      }

      return;
    }

    if (rescheduleFromUuid.length > 0 && !isConfirmed) return;
    if (urlAvulsaSpec.length > 0 && !isConfirmed) return;
    if (!currentSearchParams.has('avulsaEtapa')) return;

    const breadcrumbStep =
      currentStage === 'confirmado' || currentStage === 'pagamento-success'
        ? 'confirmacao'
        : currentStage === 'precos'
          ? 'adquirir'
          : currentStage.startsWith('pagamento-')
            ? 'pagamento'
            : 'agendar';

    if (currentSearchParams.get('avulsaEtapa') === breadcrumbStep) return;

    setAvulsaBreadcrumbStep(breadcrumbStep);
  }, [
    isConfirmed,
    currentStage,
    referralId,
    rescheduleFromUuid,
    setAvulsaBreadcrumbStep,
    setReferralBreadcrumbStep,
    urlAvulsaSpec,
  ]);

  useEffect(() => {
    if (breadcrumbTarget.length === 0) return;

    const hasReachedTarget =
      breadcrumbTarget === 'pagamento'
        ? currentStage.startsWith('pagamento-') && currentStage !== 'pagamento-success'
        : currentStage === (breadcrumbTarget === 'adquirir' ? 'precos' : 'calendario');

    if (hasReachedTarget) {
      setBreadcrumbTarget('');
      return;
    }

    function restorePreviousStage(): void {
      if (breadcrumbTarget !== 'pagamento') setIsConfirmed(false);
    }

    window.addEventListener('popstate', restorePreviousStage, { once: true });
    window.history.back();

    return () => window.removeEventListener('popstate', restorePreviousStage);
  }, [breadcrumbTarget, currentStage]);

  function handleReferralConfirm(): void {
    if (referralId.length === 0) return;

    const referral = referrals.find((candidateReferral) => candidateReferral.uuid === referralId);

    if (referral === undefined) return;

    const referralSpecialty = referral.specialty ?? null;

    if (referralSpecialty === null) return;

    const matchedSpecialty =
      specialties.find((specialty) => specialty.uuid.length > 0 && specialty.uuid === referralSpecialty.uuid) ??
      specialties.find((specialty) => specialty.name === referralSpecialty.name);

    if (matchedSpecialty === undefined) return;

    setIsSpecialtyLocked(true);
    setLockedSpecialtyUuid(matchedSpecialty.uuid);
    setIsReferralModalOpen(false);
    doSelectSpecialty(matchedSpecialty);
  }

  function handleRealizarPagamento(): void {
    setAvulsaBooked(selectedSlot !== null);
    setAvulsaBreadcrumbStep('pagamento');
    setPaymentStep('select');
  }

  function handleAgendarAgora(): void {
    if (avulsaSpecialty === null) return;

    setAvulsaBreadcrumbStep('agendar');
    setAvulsaConfirmed(true);
    setPaymentStep(null);
    setShowPrices(false);
    setIsSpecialtyLocked(true);
    setLockedSpecialtyUuid(avulsaSpecialty.uuid);
    doSelectSpecialty(avulsaSpecialty);
  }

  function handleAgendarDepois(): void {
    localStorage.setItem(
      CALENDAR_PENDING_AVULSA_STORAGE_KEY,
      JSON.stringify({
        uuid: avulsaSpecialty?.uuid,
        name: avulsaSpecialty?.name,
        price: avulsaSpecialty?.price,
      }),
    );
    router.push(CALENDAR_APPOINTMENTS_ROUTE);
  }

  function handlePagamentoConcluido(): void {
    setAvulsaBreadcrumbStep('confirmacao');
    setPaymentStep('success');
  }

  function handleDayClick(day: number | null): void {
    if (day === null) return;
    if (!isAvailable(day)) return;

    const dateString = createDateStringFromParts(viewYear, viewMonth, day);
    setSelectedDate(dateString);
    setSelectedSlot(null);
    setIsLoadingSlots(true);

    setTimeout(() => {
      setSlots(availabilities.filter((availability) => availability.date === dateString));
      setIsLoadingSlots(false);
      setTimeout(
        () => slotsRef.current?.scrollIntoView({ behavior: 'smooth' }),
        CALENDAR_SLOT_SCROLL_DELAY_IN_MILLISECONDS,
      );
    }, CALENDAR_MOCK_SLOT_DELAY_IN_MILLISECONDS);
  }

  async function handleBook(): Promise<void> {
    if (selectedSlot === null || isBooking) return;
    if (selectedSpecialty === null) return;

    const confirmedSlot = { ...selectedSlot };
    setConfirmedAppointment({
      date: selectedDate ?? confirmedSlot.date,
      time: confirmedSlot.from,
      slot: confirmedSlot,
    });
    setIsBooking(true);
    setBookingError('');

    try {
      if (IS_MOCK) {
        await new Promise((resolve) => setTimeout(resolve, CALENDAR_MOCK_BOOKING_DELAY_IN_MILLISECONDS));

        const now = new Date();
        const nowText = `${padNumber(now.getDate())}/${padNumber(now.getMonth() + 1)}/${now.getFullYear()} ${padNumber(now.getHours())}:${padNumber(now.getMinutes())}:${padNumber(now.getSeconds())}`;
        const purchasedAtText = `${padNumber(now.getDate())}/${padNumber(now.getMonth() + 1)}/${now.getFullYear()}, às ${padNumber(now.getHours())}:${padNumber(now.getMinutes())}:${padNumber(now.getSeconds())}`;
        const referral =
          (referralId.length > 0 ? mockReferrals.find((item) => item.uuid === referralId) : null) ?? null;
        const historyRecord: HistoryEntry = {
          uuid: `ls-hist-${now.getTime()}`,
          type: 'scheduled',
          status: 'SCHEDULED',
          appointmentBegin: `${selectedSlot.date} ${selectedSlot.from}`,
          appointmentEnd: null,
          professional: { name: 'A confirmar', specialties: [{ name: selectedSpecialty.name }] },
          beneficiaryMedicalReferral:
            referral === null
              ? null
              : {
                  referredByDoctor: referral.referredByDoctor,
                  createdAt: nowText,
                  updatedAt: nowText,
                },
          purchasedAt: avulsaConfirmed ? purchasedAtText : null,
          documents: [],
          evaluation: null,
          createdAt: nowText,
          updatedAt: nowText,
        };
        const storedHistory = readStoredHistoryRecords();

        try {
          localStorage.setItem(CALENDAR_MOCK_HISTORY_STORAGE_KEY, JSON.stringify([...storedHistory, historyRecord]));
        } catch {
          setBookingError(CALENDAR_BOOKING_FALLBACK_ERROR_MESSAGE);
        }

        if (rescheduleFromUuid.length > 0) {
          const rescheduledAppointment: Appointment = {
            uuid: `apt-reagendado-${now.getTime()}`,
            status: 'SCHEDULED',
            professional: { name: 'A confirmar', specialties: [{ name: selectedSpecialty.name }] },
            specialty: { name: selectedSpecialty.name },
            detail: { date: selectedSlot.date, from: selectedSlot.from },
            beneficiaryMedicalReferral:
              referral === null
                ? null
                : { uuid: referral.uuid, createdAt: referral.createdAt, referredByDoctor: referral.referredByDoctor },
            cancel: true,
          };

          registrarReagendamento(rescheduleFromUuid, rescheduledAppointment);
        }

        if (referralId.length > 0) {
          setReferralBreadcrumbStep('confirmacao', referralId);
        } else if (avulsaConfirmed) {
          setAvulsaBreadcrumbStep('confirmacao', 'agendar');
        }

        setIsConfirmed(true);
        return;
      }

      await api.post('/api/schedule/appointments', {
        specialtyUuid: selectedSpecialty.uuid,
        availabilityUuid: selectedSlot.uuid,
        beneficiaryMedicalReferralUuid: referralId.length > 0 ? referralId : null,
        rdpayTransactionUuid: null,
        approveAdditionalPayment: true,
      });

      if (referralId.length > 0) {
        setReferralBreadcrumbStep('confirmacao', referralId);
      } else if (avulsaConfirmed) {
        setAvulsaBreadcrumbStep('confirmacao', 'agendar');
      }

      setIsConfirmed(true);
      setTimeout(() => router.back(), CALENDAR_MOCK_BACK_NAVIGATION_DELAY_IN_MILLISECONDS);
    } catch (bookingFailure) {
      setBookingError(getBookingErrorMessage(bookingFailure));
    } finally {
      setIsBooking(false);
    }
  }

  function prevMonth(): void {
    if (viewMonth === 0) {
      setViewYear((currentYear) => currentYear - 1);
      setViewMonth(11);
    } else {
      setViewMonth((currentMonth) => currentMonth - 1);
    }

    setSelectedDate(null);
    setSlots([]);
    setSelectedSlot(null);
  }

  function nextMonth(): void {
    if (viewMonth === 11) {
      setViewYear((currentYear) => currentYear + 1);
      setViewMonth(0);
    } else {
      setViewMonth((currentMonth) => currentMonth + 1);
    }

    setSelectedDate(null);
    setSlots([]);
    setSelectedSlot(null);
  }

  function isPast(day: number | null): boolean {
    if (day === null) return false;

    const dayDate = new Date(viewYear, viewMonth, day);
    dayDate.setHours(0, 0, 0, 0);

    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    return dayDate < currentDate;
  }

  function isToday(day: number | null): boolean {
    if (day === null) return false;

    return day === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();
  }

  function isAvailable(day: number | null): boolean {
    if (day === null) return false;
    if (isPast(day)) return false;

    return availableDates.has(createDateStringFromParts(viewYear, viewMonth, day));
  }

  function isSelected(day: number | null): boolean {
    if (day === null || selectedDate === null) return false;

    return selectedDate === createDateStringFromParts(viewYear, viewMonth, day);
  }

  const filteredSpecialties = ((): SpecialtyOffer[] => {
    if (isSpecialtyLocked && lockedSpecialtyUuid !== null) {
      return specialties.filter((specialty) => specialty.uuid === lockedSpecialtyUuid);
    }

    if (specialtySearch.length === 0) return specialties;

    return specialties.filter((specialty) => specialty.name.toLowerCase().includes(specialtySearch.toLowerCase()));
  })();

  const filteredSlots = slots;

  const pendingReferrals =
    IS_MOCK && pendingSpecialty !== null
      ? referrals.filter(
          (referral) => referral.status === 'PENDING' && referral.specialty?.name === pendingSpecialty.name,
        )
      : referrals.filter((referral) => referral.status === 'PENDING');

  const calendarCells = buildCalendar(viewYear, viewMonth);

  if (isLoadingSpecialties || (urlAvulsaSpec.length > 0 && selectedSpecialty === null)) {
    return <SkeletonSpecialtyList />;
  }

  if (isConfirmed) {
    return (
      <BookingSuccessScreen
        selectedSpecialty={selectedSpecialty}
        selectedDate={confirmedAppointment?.date ?? selectedDate}
        selectedSlot={confirmedAppointment?.slot ?? selectedSlot}
        confirmedTime={confirmedAppointment?.time}
        onViewAppointments={() => {
          localStorage.removeItem(CALENDAR_PENDING_AVULSA_STORAGE_KEY);
          router.push(CALENDAR_APPOINTMENTS_ROUTE);
        }}
      />
    );
  }

  const paymentMethodLabel =
    paymentStep === 'pix' ? 'PIX' : paymentStep === 'card-new' ? 'Cartão de crédito' : 'Visa •••• 4242';

  const confirmModal = showPaymentConfirm ? (
    <PaymentConfirmModal
      avulsaSpecialty={avulsaSpecialty}
      paymentMethodLabel={paymentMethodLabel}
      onClose={() => setShowPaymentConfirm(false)}
      onConfirm={() => {
        setShowPaymentConfirm(false);
        handlePagamentoConcluido();
      }}
    />
  ) : null;

  if (paymentStep === 'select') {
    return (
      <PaymentSelectStep
        avulsaSpecialty={avulsaSpecialty}
        title="Escolha a forma de pagamento"
        onSelectPix={() => setPaymentStep('pix')}
        onSelectSaved={() => setShowPaymentConfirm(true)}
        onSelectNew={() => setPaymentStep('card-new')}
        onBack={() => setPaymentStep(null)}
        onCancel={() => {
          setPaymentStep(null);
          setShowPrices(false);
        }}
        confirmModal={confirmModal}
      />
    );
  }

  if (paymentStep === 'pix') {
    return (
      <PaymentPixStep
        avulsaSpecialty={avulsaSpecialty}
        onConfirmPayment={handlePagamentoConcluido}
        onBack={() => setPaymentStep('select')}
      />
    );
  }

  if (paymentStep === 'card-new') {
    return (
      <PaymentCardStep
        cardForm={cardForm}
        setCardForm={setCardForm}
        onConfirmPayment={() => setShowPaymentConfirm(true)}
        onBack={() => setPaymentStep('select')}
        confirmModal={confirmModal}
      />
    );
  }

  if (paymentStep === 'success') {
    return (
      <PaymentSuccessStep
        avulsaSpecialty={avulsaSpecialty}
        avulsaBooked={avulsaBooked}
        selectedDate={selectedDate}
        selectedSlot={selectedSlot}
        onViewAppointment={() => router.push(CALENDAR_APPOINTMENTS_ROUTE)}
        onAgendarAgora={handleAgendarAgora}
        onAgendarDepois={handleAgendarDepois}
      />
    );
  }

  return (
    <div
      ref={calendarStepRef}
      className={`_schedule-calendar-step${calendarNeedsBottomSpace === true ? ' _schedule-calendar-step--scrollable' : ''}${calendarNeedsBottomSpace === false ? ' _schedule-calendar-step--static' : ''}`}
    >
      {!isSpecialtyLocked && (
        <div style={{ marginBottom: 20 }}>
          <div className="input-group">
            <input
              type="text"
              className="form-control _search-input"
              placeholder="Buscar especialidade"
              value={specialtySearch}
              onChange={(event) => setSpecialtySearch(event.target.value)}
            />
            <div className="input-group-append">
              <span className="input-group-text" style={{ background: '#f8f8f8', borderRadius: '0 11px 11px 0' }}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#6e6b7b"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h6 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: '#5e5873' }}>
          {selectedSpecialty === null
            ? 'Nossas especialidades'
            : referralId.length > 0
              ? 'Especialidade do Encaminhamento'
              : 'Consulta Avulsa'}
        </h6>
      </div>

      {selectedSpecialty !== null && !isSpecialtyLocked ? (
        <div className="card" style={{ marginBottom: ORIGIN_NOTICE_SPACING_IN_PIXELS }}>
          <div className="card-body p-0">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 16px',
                borderLeft: '3px solid #4daab6',
                background: '#f2f8fc',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600, color: '#5e5873', fontSize: 15 }}>{selectedSpecialty.name}</span>
                {isLoadingAvailability && (
                  <div
                    className="spinner-border spinner-border-sm"
                    style={{ width: 16, height: 16, borderWidth: 2, color: '#4daab6' }}
                  />
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {showPrices && (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#28c76f',
                      background: '#e6f9ee',
                      borderRadius: 10,
                      padding: '2px 10px',
                      flexShrink: 0,
                    }}
                  >
                    R$ {selectedSpecialty.price.toFixed(2).replace('.', ',')}
                  </span>
                )}
                <button
                  onClick={() => setSelectedSpecialty(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#aaa',
                    fontSize: 12,
                    padding: 0,
                    flexShrink: 0,
                  }}
                  title="Trocar especialidade"
                >
                  Trocar
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: ORIGIN_NOTICE_SPACING_IN_PIXELS }}>
          <div className="card-body p-0">
            {filteredSpecialties.length === 0 ? (
              <div style={{ padding: '21px', textAlign: 'center', color: '#6e6b7b', fontSize: 14 }}>
                Nenhuma especialidade encontrada para &ldquo;{specialtySearch}&rdquo;
              </div>
            ) : (
              filteredSpecialties.map((specialty, specialtyIndex) => {
                const isActive =
                  selectedSpecialty?.uuid === specialty.uuid || selectedSpecialty?.name === specialty.name;
                const isLast = specialtyIndex === filteredSpecialties.length - 1;
                const isClickable = !isLoadingAvailability && !isSpecialtyLocked;

                return (
                  <div
                    key={specialty.uuid.length > 0 ? specialty.uuid : specialty.name}
                    onClick={() => handleSpecialtyClick(specialty)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '14px 16px',
                      borderBottom: isLast ? 'none' : '1px solid #ebe9f1',
                      cursor: isClickable ? 'pointer' : 'default',
                      background: isActive ? '#f2f8fc' : 'transparent',
                      borderLeft: isActive ? '3px solid #4daab6' : '3px solid transparent',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={(event) => {
                      if (isActive || !isClickable) return;

                      event.currentTarget.style.background = '#f8f8f8';
                    }}
                    onMouseLeave={(event) => {
                      if (isActive) return;

                      event.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: isActive ? 600 : 400, color: '#5e5873', fontSize: 15 }}>
                        {specialty.name}
                      </span>
                      {isLoadingAvailability && isActive && (
                        <div
                          className="spinner-border spinner-border-sm"
                          style={{ width: 16, height: 16, borderWidth: 2, color: '#4daab6' }}
                        />
                      )}
                    </div>
                    {showPrices && (
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: '#28c76f',
                          background: '#e6f9ee',
                          borderRadius: 10,
                          padding: '2px 10px',
                          flexShrink: 0,
                        }}
                      >
                        R$ {specialty.price.toFixed(2).replace('.', ',')}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {selectedSpecialty !== null && !isLoadingAvailability && (
        <div
          data-testid="aviso-origem"
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
            background: referralId.length > 0 ? '#f0f9ff' : '#f6f4ff',
            border: `1px solid ${referralId.length > 0 ? '#b3e0ea' : '#d0c8f8'}`,
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: ORIGIN_NOTICE_SPACING_IN_PIXELS,
            fontSize: 13,
            color: '#5e5873',
            lineHeight: 1.6,
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke={referralId.length > 0 ? '#4daab6' : '#7367f0'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0, marginTop: 2 }}
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <div>
            {(referralId.length > 0 ? ORIGIN_NOTICE_LINES.encaminhamento : ORIGIN_NOTICE_LINES.avulsa).map(
              (noticeLine, lineIndex) => (
                <div key={noticeLine} data-testid="aviso-linha">
                  {referralId.length === 0 && lineIndex === 1 ? (
                    <>
                      Selecione a data e o horário desejados.
                      <br className="_avulsa-aviso-break-mobile" /> O pagamento será realizado na próxima etapa.
                    </>
                  ) : (
                    noticeLine
                  )}
                </div>
              ),
            )}
          </div>
        </div>
      )}

      {selectedSpecialty !== null && !isLoadingAvailability && (
        <BookingRulesAlert origin={referralId.length > 0 ? 'referral' : 'avulsa'} />
      )}

      {selectedSpecialty !== null && !isLoadingAvailability && (
        <div>
          <div className="card mb-2" data-testid="calendario">
            <div className="card-header" style={{ padding: '14px 20px 0' }}>
              <h6 className="mb-0" data-testid="titulo-calendario" style={{ fontWeight: 700 }}>
                Escolha uma data para sua consulta
              </h6>
            </div>
            <div
              className="card-header d-flex align-items-center justify-content-between"
              style={{ padding: '14px 20px' }}
            >
              <button className="btn btn-flat-secondary btn-sm p-50" onClick={prevMonth}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h6 className="mb-0" style={{ fontWeight: 700 }}>
                {CALENDAR_MONTH_LABELS[viewMonth]} {viewYear}
              </h6>
              <button className="btn btn-flat-secondary btn-sm p-50" onClick={nextMonth}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
            <div className="card-body" style={{ padding: '0 16px 16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 4 }}>
                {CALENDAR_WEEK_DAY_LABELS.map((weekDayLabel) => (
                  <div
                    key={weekDayLabel}
                    style={{
                      textAlign: 'center',
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#b9b9c3',
                      padding: '6px 0',
                      letterSpacing: '0.5px',
                    }}
                  >
                    {weekDayLabel}
                  </div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                {calendarCells.map((day, dayIndex) => {
                  const pastDay = isPast(day);
                  const availableDay = isAvailable(day);
                  const selectedDay = isSelected(day);
                  const todayCell = isToday(day);

                  return (
                    <div
                      key={dayIndex}
                      data-testid={availableDay ? 'dia-disponivel' : undefined}
                      onClick={() => handleDayClick(day)}
                      style={{
                        textAlign: 'center',
                        padding: '6px 4px 4px',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: selectedDay ? 700 : 400,
                        cursor: availableDay ? 'pointer' : 'default',
                        background: selectedDay ? '#4daab6' : todayCell ? '#e8f0ff' : 'transparent',
                        color: selectedDay
                          ? '#fff'
                          : pastDay
                            ? '#d0d0d0'
                            : todayCell
                              ? 'var(--primary, #0052ff)'
                              : '#5e5873',
                        border: selectedDay
                          ? 'none'
                          : todayCell
                            ? '1px solid var(--primary, #0052ff)'
                            : '1px solid transparent',
                        opacity: day !== null && !availableDay && !pastDay ? 0.35 : 1,
                        userSelect: 'none',
                        transition: 'background 0.12s',
                        lineHeight: 1.4,
                      }}
                      onMouseEnter={(event) => {
                        if (!availableDay || selectedDay) return;

                        event.currentTarget.style.background = '#e0f4f7';
                      }}
                      onMouseLeave={(event) => {
                        if (selectedDay) return;

                        event.currentTarget.style.background = todayCell ? '#e8f0ff' : 'transparent';
                      }}
                    >
                      {day ?? ''}
                      {availableDay ? (
                        <div
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: selectedDay ? '#fff' : '#4daab6',
                            margin: '2px auto 0',
                          }}
                        />
                      ) : (
                        <div style={{ height: 7 }} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {selectedDate !== null && (
            <div ref={slotsRef} className="card mb-2" data-testid="horarios">
              <div className="card-header" style={{ padding: '14px 20px' }}>
                <h6 className="mb-0" style={{ fontWeight: 700 }}>
                  Horários disponíveis — {selectedDate}
                </h6>
              </div>
              <div className="card-body">
                {isLoadingSlots ? (
                  <SkeletonSlots />
                ) : (
                  <>
                    {filteredSlots.length === 0 ? (
                      <p className="text-muted small mb-0">Não há horários disponíveis para esta data.</p>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {filteredSlots.map((slot) => (
                          <button
                            key={slot.uuid.length > 0 ? slot.uuid : slot.from}
                            onClick={() => setSelectedSlot(slot)}
                            className={
                              selectedSlot?.from === slot.from
                                ? 'btn btn-primary btn-sm'
                                : 'btn btn-outline-secondary btn-sm'
                            }
                            style={{ borderRadius: 24, minWidth: 72, fontWeight: 600 }}
                          >
                            {slot.from}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {bookingError.length > 0 && (
            <div className="alert alert-danger mb-1" style={{ fontSize: 13 }}>
              {bookingError}
            </div>
          )}
          {showPrices ? (
            <button
              onClick={handleRealizarPagamento}
              disabled={selectedSlot === null}
              style={{
                width: '100%',
                marginTop: 8,
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 24,
                border: 'none',
                cursor: selectedSlot !== null ? 'pointer' : 'not-allowed',
                background: selectedSlot !== null ? 'linear-gradient(90deg, #4daab6 0%, #461bef 100%)' : '#d0d0d0',
                color: '#fff',
                fontWeight: 700,
                fontSize: 15,
                letterSpacing: 1,
                opacity: selectedSlot !== null ? 1 : 0.7,
              }}
            >
              Ir para o pagamento
            </button>
          ) : (
            <button
              onClick={handleBook}
              disabled={selectedSlot === null || isBooking}
              style={{
                width: '100%',
                marginTop: 8,
                padding: '12px',
                borderRadius: 24,
                background:
                  selectedSlot !== null && !isBooking ? 'linear-gradient(90deg, #4daab6 0%, #461bef 100%)' : '#ccc',
                color: '#fff',
                fontWeight: 700,
                fontSize: 15,
                letterSpacing: 1,
                border: 'none',
                cursor: selectedSlot !== null && !isBooking ? 'pointer' : 'default',
                transition: 'opacity 0.2s',
                opacity: selectedSlot !== null && !isBooking ? 1 : 0.7,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {isBooking ? (
                <>
                  <div
                    className="spinner-border spinner-border-sm"
                    style={{ width: 18, height: 18, borderWidth: 2, color: '#fff' }}
                  />
                  AGENDANDO...
                </>
              ) : (
                'AGENDAR'
              )}
            </button>
          )}
        </div>
      )}

      <button className="btn btn-flat-secondary btn-sm mt-1" onClick={() => router.back()}>
        ← Voltar
      </button>

      <SlotChoiceModal
        show={showSlotChoiceModal}
        onClose={() => setShowSlotChoiceModal(false)}
        onAgendarAgora={() => {
          setShowSlotChoiceModal(false);
          setAvulsaBreadcrumbStep('agendar');

          if (avulsaSpecialty === null) return;

          doSelectSpecialty(avulsaSpecialty);
        }}
        onAgendarDepois={() => {
          setShowSlotChoiceModal(false);
          setAvulsaBooked(false);
          setShowPaymentRules(false);
          setAvulsaBreadcrumbStep('pagamento');
          setPaymentStep('select');
        }}
      />

      {showPaymentRules && (
        <BookingRulesAlert
          origin="avulsa"
          requireAcknowledgement
          onAcknowledge={() => {
            setShowPaymentRules(false);
            setAvulsaBooked(false);
            setAvulsaBreadcrumbStep('pagamento');
            setPaymentStep('select');
          }}
        />
      )}

      <ReferralModal
        open={isReferralModalOpen}
        loadingReferrals={isLoadingReferrals}
        pendingReferrals={pendingReferrals}
        referralId={referralId}
        onClose={handleReferralModalClose}
        onAvulsa={handleAvulsa}
        onSelectReferral={handleReferralItemClick}
        onConfirm={handleReferralConfirm}
      />
    </div>
  );
}

export default function ScheduleCalendarPage(): ReactElement {
  return (
    <Suspense fallback={<SkeletonSpecialtyList />}>
      <ScheduleContent />
    </Suspense>
  );
}
