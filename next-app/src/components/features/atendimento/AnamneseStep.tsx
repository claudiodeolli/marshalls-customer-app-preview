'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import {
  ANAMNESE_TEXTS,
  ATTENDANCE_FLOW_TEXTS,
  OTHER_SYMPTOM_VALUE,
  SYMPTOM_OPTIONS,
  SYMPTOM_SHORTCUT_OPTIONS,
} from './attendanceFlowConstants';
import { buildSymptomReviewItems, isShortcutSymptom, toggleSymptomSelection } from './attendanceFlowRules';
import type { AnamneseStepProps, AnamneseView, SymptomOptionProps } from './AnamneseStep.interface';

function SymptomOption({ option, isSelected, onToggle }: SymptomOptionProps): ReactElement {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isSelected}
      className={`_attendance-option _attendance-option--square${isSelected ? ' _attendance-option--selected' : ''}`}
      data-testid="anamnese-symptom-option"
      onClick={() => onToggle(option.value)}
    >
      <span className="_attendance-option-mark" aria-hidden="true">
        {isSelected ? '✓' : ''}
      </span>
      <span>{option.label}</span>
    </button>
  );
}

export default function AnamneseStep({
  initialSymptoms,
  initialDescription,
  initialView,
  onConfirm,
}: AnamneseStepProps): ReactElement {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(initialSymptoms);
  const [otherSymptomDescription, setOtherSymptomDescription] = useState<string>(initialDescription);
  const [view, setView] = useState<AnamneseView>(initialView);

  function toggleSymptom(value: string): void {
    setSelectedSymptoms(toggleSymptomSelection(selectedSymptoms, value));
  }

  function confirmSelection(): void {
    onConfirm({
      symptoms: selectedSymptoms,
      otherSymptomDescription: selectedSymptoms.includes(OTHER_SYMPTOM_VALUE) ? otherSymptomDescription : '',
    });
  }

  function advanceFromSelection(): void {
    if (selectedSymptoms.some(isShortcutSymptom)) {
      confirmSelection();
      return;
    }

    if (selectedSymptoms.includes(OTHER_SYMPTOM_VALUE)) {
      setView('describe');
      return;
    }

    setView('review');
  }

  function advanceFromDescription(): void {
    if (!otherSymptomDescription.trim()) {
      return;
    }

    setView('review');
  }

  function returnFromReview(): void {
    setView(selectedSymptoms.includes(OTHER_SYMPTOM_VALUE) ? 'describe' : 'select');
  }

  const reviewItems = buildSymptomReviewItems(selectedSymptoms, otherSymptomDescription);
  const hasSelection = selectedSymptoms.length > 0;

  if (view === 'describe') {
    return (
      <div className="_attendance-step" data-testid="anamnese-describe">
        <h4 className="_attendance-step-title">{ANAMNESE_TEXTS.descriptionTitle}</h4>
        <textarea
          className="_attendance-textarea"
          data-testid="anamnese-other-textarea"
          value={otherSymptomDescription}
          onChange={(event) => setOtherSymptomDescription(event.target.value)}
          rows={5}
        />
        <div className="_attendance-step-actions">
          <button
            type="button"
            className="_attendance-button _attendance-button--ghost"
            data-testid="anamnese-describe-back"
            onClick={() => setView('select')}
          >
            {ATTENDANCE_FLOW_TEXTS.back}
          </button>
          <button
            type="button"
            className="_attendance-button _attendance-button--advance"
            data-testid="anamnese-describe-advance"
            disabled={!otherSymptomDescription.trim()}
            onClick={advanceFromDescription}
          >
            {ATTENDANCE_FLOW_TEXTS.advance}
          </button>
        </div>
      </div>
    );
  }

  if (view === 'review') {
    return (
      <div className="_attendance-step" data-testid="anamnese-review">
        <h4 className="_attendance-step-title">{ANAMNESE_TEXTS.reviewTitle}</h4>
        <div className="_attendance-review-list">
          {reviewItems.map((item, itemIndex) => (
            <p className="_attendance-review-item" data-testid="anamnese-review-item" key={`${itemIndex}-${item}`}>
              {item}
            </p>
          ))}
        </div>
        <div className="_attendance-step-actions">
          <button
            type="button"
            className="_attendance-button _attendance-button--ghost"
            data-testid="anamnese-back"
            onClick={returnFromReview}
          >
            {ATTENDANCE_FLOW_TEXTS.back}
          </button>
          <button
            type="button"
            className="_attendance-button _attendance-button--confirm"
            data-testid="anamnese-confirm"
            onClick={confirmSelection}
          >
            {ATTENDANCE_FLOW_TEXTS.confirm}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="_attendance-step" data-testid="anamnese-select">
      <h4 className="_attendance-step-title">{ANAMNESE_TEXTS.title}</h4>
      <p className="_attendance-step-subtitle">{ANAMNESE_TEXTS.subtitle}</p>

      <div className="_attendance-options" role="group" aria-label="Sintomas">
        {SYMPTOM_OPTIONS.map((option) => (
          <SymptomOption
            key={option.value}
            option={option}
            isSelected={selectedSymptoms.includes(option.value)}
            onToggle={toggleSymptom}
          />
        ))}
      </div>

      <div className="_attendance-options _attendance-options--shortcuts" role="group" aria-label="Opções rápidas">
        {SYMPTOM_SHORTCUT_OPTIONS.map((option) => (
          <SymptomOption
            key={option.value}
            option={option}
            isSelected={selectedSymptoms.includes(option.value)}
            onToggle={toggleSymptom}
          />
        ))}
      </div>

      <button
        type="button"
        className="_attendance-button _attendance-button--advance _attendance-button--wide"
        data-testid="anamnese-advance"
        disabled={!hasSelection}
        onClick={advanceFromSelection}
      >
        {ATTENDANCE_FLOW_TEXTS.advance}
      </button>
    </div>
  );
}
