'use client';

import { useEffect } from 'react';

const SCROLLABLE_CLASS_NAME = 'tela-rolavel';
const BOTTOM_RESERVATION_VARIABLE = '--reserva-barra-inferior';
const MOBILE_MEDIA_QUERY = '(max-width: 767.98px)';
const OMISSION_TOLERANCE_IN_PIXELS = 2;
const INTERACTIVE_ELEMENTS_SELECTOR = 'button, a, input, select, textarea, img, svg, video';

function hasOwnText(element: Element): boolean {
  return [...element.childNodes].some(
    (childNode) => childNode.nodeType === Node.TEXT_NODE && (childNode.textContent ?? '').trim().length > 0,
  );
}

function isVisible(element: Element): boolean {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
}

function findLowestElementBottom(contentBody: Element): number {
  let lowestBottom = 0;

  for (const element of contentBody.querySelectorAll('*')) {
    if (!element.matches(INTERACTIVE_ELEMENTS_SELECTOR) && !hasOwnText(element)) continue;
    if (!isVisible(element)) continue;

    lowestBottom = Math.max(lowestBottom, element.getBoundingClientRect().bottom + window.scrollY);
  }

  return lowestBottom;
}

function measureSmallViewportHeight(viewportProbe: HTMLElement): number {
  const probeHeight = viewportProbe.getBoundingClientRect().height;

  if (probeHeight > 0) return probeHeight;

  return window.innerHeight;
}

function createViewportProbe(): HTMLDivElement {
  const viewportProbe = document.createElement('div');

  viewportProbe.setAttribute('aria-hidden', 'true');
  viewportProbe.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(viewportProbe);

  return viewportProbe;
}

function applyReducedBottomSpace(htmlElement: HTMLElement): void {
  htmlElement.classList.remove(SCROLLABLE_CLASS_NAME);
  htmlElement.style.removeProperty(BOTTOM_RESERVATION_VARIABLE);
}

function applyPreviousBottomSpace(htmlElement: HTMLElement): void {
  htmlElement.classList.add(SCROLLABLE_CLASS_NAME);
  htmlElement.style.removeProperty(BOTTOM_RESERVATION_VARIABLE);
}

function evaluateBottomSpace(viewportProbe: HTMLElement): void {
  const htmlElement = document.documentElement;
  const contentBody = document.querySelector<HTMLElement>('.content-body');
  const contentWrapper = document.querySelector<HTMLElement>('.content-wrapper');
  const bottomBar = document.querySelector<HTMLElement>('._mob-nav');

  const isOutOfScope =
    !window.matchMedia(MOBILE_MEDIA_QUERY).matches || document.querySelector('._plantao-page') !== null;

  if (isOutOfScope || contentBody === null || contentWrapper === null || bottomBar === null) {
    applyReducedBottomSpace(htmlElement);
    return;
  }

  const isTransitioning = contentBody.getAnimations().some((animation) => animation.playState === 'running');

  if (isTransitioning) return;

  applyReducedBottomSpace(htmlElement);

  const smallViewportHeight = measureSmallViewportHeight(viewportProbe);
  const bottomBarBandHeight = window.innerHeight - bottomBar.getBoundingClientRect().top;
  const bottomBarTop = smallViewportHeight - bottomBarBandHeight;

  if (findLowestElementBottom(contentBody) > bottomBarTop + OMISSION_TOLERANCE_IN_PIXELS) {
    applyPreviousBottomSpace(htmlElement);
    return;
  }

  const remainingOverflow = Math.ceil(
    contentWrapper.getBoundingClientRect().bottom + window.scrollY - smallViewportHeight,
  );

  if (remainingOverflow <= 0) return;

  const currentReservation = Number.parseFloat(getComputedStyle(contentWrapper).paddingBottom);
  const shortenedReservation = currentReservation - remainingOverflow;

  if (shortenedReservation < 0) {
    applyPreviousBottomSpace(htmlElement);
    return;
  }

  htmlElement.style.setProperty(BOTTOM_RESERVATION_VARIABLE, `${shortenedReservation}px`);
}

export default function useEspacoInferiorMobile(pathname: string): void {
  useEffect(() => {
    const viewportProbe = createViewportProbe();
    let animationFrameId = 0;
    let isActive = true;

    const scheduleEvaluation = (): void => {
      if (!isActive) return;

      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => evaluateBottomSpace(viewportProbe));
    };

    const contentWrapper = document.querySelector('.content-wrapper');
    const resizeObserver = contentWrapper === null ? null : new ResizeObserver(scheduleEvaluation);

    if (resizeObserver !== null && contentWrapper !== null) resizeObserver.observe(contentWrapper);

    document.addEventListener('animationend', scheduleEvaluation);
    window.addEventListener('resize', scheduleEvaluation);
    window.addEventListener('load', scheduleEvaluation);
    document.fonts?.addEventListener('loadingdone', scheduleEvaluation);
    document.fonts?.ready.then(scheduleEvaluation);
    scheduleEvaluation();

    return () => {
      isActive = false;
      cancelAnimationFrame(animationFrameId);
      resizeObserver?.disconnect();
      document.removeEventListener('animationend', scheduleEvaluation);
      window.removeEventListener('resize', scheduleEvaluation);
      window.removeEventListener('load', scheduleEvaluation);
      document.fonts?.removeEventListener('loadingdone', scheduleEvaluation);
      viewportProbe.remove();
      applyReducedBottomSpace(document.documentElement);
    };
  }, [pathname]);
}
