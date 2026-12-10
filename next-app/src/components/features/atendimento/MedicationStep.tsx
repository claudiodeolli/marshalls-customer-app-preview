'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import {
  ATTENDANCE_FLOW_TEXTS,
  MEDICATION_OPTIONS,
  MEDICATION_TEXTS,
  MEDICATION_VALUES,
} from './attendanceFlowConstants';
import type { MedicationOptionProps, MedicationStepProps, MedicationView } from './MedicationStep.interface';

function MedicationOption({ option, isSelected, onSelect }: MedicationOptionProps): ReactElement {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      className={`_attendance-option _attendance-option--round${isSelected ? ' _attendance-option--selected' : ''}`}
      data-testid="medication-option"
      onClick={() => onSelect(option.value)}
    >
      <span className="_attendance-option-mark" aria-hidden="true" />
      <span>{option.label}</span>
    </button>
  );
}

export default function MedicationStep({
  initialChoice,
  initialDescription,
  onBack,
  onConfirm,
}: MedicationStepProps): ReactElement {
  const [choice, setChoice] = useState<string>(initialChoice);
  const [description, setDescription] = useState<string>(initialDescription);
  const [view, setView] = useState<MedicationView>('select');

  function selectMedication(value: string): void {
    setChoice(value);

    if (value === MEDICATION_VALUES.PREFER_TO_INFORM) {
      onConfirm({ choice: value, description: '' });
    }
  }

  function advance(): void {
    if (!choice) {
      return;
    }

    if (choice === MEDICATION_VALUES.YES) {
      setView('describe');
      return;
    }

    setView('review');
  }

  function getReviewText(medicationChoice: string, descriptionText: string): string {
    if (medicationChoice === MEDICATION_VALUES.YES) {
      return descriptionText;
    }

    if (medicationChoice === MEDICATION_VALUES.PREFER_TO_INFORM) {
      return MEDICATION_TEXTS.preferToInform;
    }

    return MEDICATION_TEXTS.noMedication;
  }

  const reviewText = getReviewText(choice, description);

  if (view === 'describe') {
    return (
      <div className="_attendance-step" data-testid="medication-describe">
        <h4 className="_attendance-step-title">{MEDICATION_TEXTS.descriptionTitle}</h4>
        <textarea
          className="_attendance-textarea"
          data-testid="medication-textarea"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={5}
        />
        <div className="_attendance-step-actions">
          <button
            type="button"
            className="_attendance-button _attendance-button--ghost"
            data-testid="medication-describe-back"
            onClick={() => setView('select')}
          >
            {ATTENDANCE_FLOW_TEXTS.back}
          </button>
          <button
            type="button"
            className="_attendance-button _attendance-button--advance"
            data-testid="medication-describe-advance"
            disabled={!description.trim()}
            onClick={() => setView('review')}
          >
            {ATTENDANCE_FLOW_TEXTS.advance}
          </button>
        </div>
      </div>
    );
  }

  if (view === 'review') {
    return (
      <div className="_attendance-step" data-testid="medication-review">
        <h4 className="_attendance-step-title">{MEDICATION_TEXTS.reviewTitle}</h4>
        <div className="_attendance-review-list">
          <p className="_attendance-review-item" data-testid="medication-review-text">
            {reviewText}
          </p>
        </div>
        <div className="_attendance-step-actions">
          <button
            type="button"
            className="_attendance-button _attendance-button--ghost"
            data-testid="medication-review-back"
            onClick={() => setView('select')}
          >
            {ATTENDANCE_FLOW_TEXTS.back}
          </button>
          <button
            type="button"
            className="_attendance-button _attendance-button--confirm"
            data-testid="medication-confirm"
            onClick={() => onConfirm({ choice, description })}
          >
            {ATTENDANCE_FLOW_TEXTS.confirm}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="_attendance-step" data-testid="medication-select">
      <h4 className="_attendance-step-title">{MEDICATION_TEXTS.title}</h4>

      <div
        className="_attendance-options _attendance-options--round"
        role="radiogroup"
        aria-label="Uso de medicamentos"
      >
        {MEDICATION_OPTIONS.map((option) => (
          <MedicationOption
            key={option.value}
            option={option}
            isSelected={choice === option.value}
            onSelect={selectMedication}
          />
        ))}
      </div>

      <button
        type="button"
        className="_attendance-button _attendance-button--advance _attendance-button--wide"
        data-testid="medication-advance"
        disabled={!choice}
        onClick={advance}
      >
        {ATTENDANCE_FLOW_TEXTS.advance}
      </button>

      <button type="button" className="_attendance-back-link" data-testid="medication-back" onClick={onBack}>
        ← {ATTENDANCE_FLOW_TEXTS.back}
      </button>
    </div>
  );
}
