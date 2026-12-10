'use client';

import { useEffect, useRef } from 'react';
import type { StepHistoryEntry } from '@/models/step-history-entry.model';

export function useHistoricoDeEtapas<Step, Snapshot>(
  step: Step,
  snapshot: Snapshot,
  restore: (snapshot: Snapshot) => void,
): void {
  const previousStep = useRef(step);
  const previousSnapshot = useRef(snapshot);
  const stepStack = useRef<StepHistoryEntry<Step, Snapshot>[]>([]);

  useEffect(() => {
    function handlePopState(): void {
      const previousEntry = stepStack.current.pop();

      if (previousEntry === undefined) return;

      previousStep.current = previousEntry.step;
      previousSnapshot.current = previousEntry.snapshot;
      restore(previousEntry.snapshot);
    }

    window.addEventListener('popstate', handlePopState);

    return () => window.removeEventListener('popstate', handlePopState);
  }, [restore]);

  useEffect(() => {
    if (previousStep.current === step) return;

    stepStack.current.push({ step: previousStep.current, snapshot: previousSnapshot.current });

    const currentHistoryState: unknown = window.history.state;
    let historyStateToPreserve: object = {};

    if (typeof currentHistoryState === 'object' && currentHistoryState !== null) {
      historyStateToPreserve = currentHistoryState;
    }

    window.history.pushState({ ...historyStateToPreserve }, '', window.location.href);
    previousStep.current = step;
  }, [step]);

  useEffect(() => {
    previousSnapshot.current = snapshot;
  });
}
