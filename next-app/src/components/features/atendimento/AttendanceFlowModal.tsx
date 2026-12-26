'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import AnamneseStep from './AnamneseStep';
import AttendanceStepper from './AttendanceStepper';
import AttachmentStep from './AttachmentStep';
import MedicationStep from './MedicationStep';
import {
  ATTENDANCE_FLOW_STEPS,
  ATTENDANCE_FLOW_TEXTS,
  EMPTY_ANAMNESE,
  EMPTY_MEDICATION,
} from './attendanceFlowConstants';
import { getLastAnamneseView, getLastMedicationView } from './attendanceFlowRules';
import type {
  AnamneseValues,
  AttendanceAttachmentResult,
  CompletedAttendanceFlow,
  MedicationValues,
} from './attendanceFlow.interface';
import type { AttendanceFlowModalProps } from './AttendanceFlowModal.interface';

function CloseIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function HeartbeatLine(): ReactElement {
  return (
    <span className="_attendance-header-heartbeat" aria-hidden="true">
      <span className="_attendance-header-heartbeat-wave" />
    </span>
  );
}

export default function AttendanceFlowModal({
  onClose,
  onFinish,
  paciente,
  headerTitle = ATTENDANCE_FLOW_TEXTS.headerTitle,
}: AttendanceFlowModalProps): ReactElement {
  const [currentStep, setCurrentStep] = useState<number>(ATTENDANCE_FLOW_STEPS.ANAMNESE);
  const [anamnese, setAnamnese] = useState<AnamneseValues>(EMPTY_ANAMNESE);
  const [medication, setMedication] = useState<MedicationValues>(EMPTY_MEDICATION);
  const [isReturning, setIsReturning] = useState<boolean>(false);

  function advanceToStep(step: number): void {
    setIsReturning(false);
    setCurrentStep(step);
  }

  function returnToStep(step: number): void {
    setIsReturning(true);
    setCurrentStep(step);
  }

  function resetFlow(): void {
    advanceToStep(ATTENDANCE_FLOW_STEPS.ANAMNESE);
    setAnamnese(EMPTY_ANAMNESE);
    setMedication(EMPTY_MEDICATION);
  }

  function closeFlow(): void {
    resetFlow();
    onClose();
  }

  function finishFlow({ attachment }: AttendanceAttachmentResult): void {
    const completedFlow: CompletedAttendanceFlow = { anamnese, medication, attachment };
    resetFlow();
    onFinish(completedFlow);
  }

  function confirmAnamnese(values: AnamneseValues): void {
    setAnamnese(values);
    advanceToStep(ATTENDANCE_FLOW_STEPS.MEDICATION);
  }

  function confirmMedication(values: MedicationValues): void {
    setMedication({ choice: values.choice, description: values.description });
    advanceToStep(ATTENDANCE_FLOW_STEPS.ATTACHMENT);
  }

  function returnToAnamnese(medicationDraft: MedicationValues): void {
    setMedication(medicationDraft);
    returnToStep(ATTENDANCE_FLOW_STEPS.ANAMNESE);
  }

  function renderStep(): ReactElement {
    if (currentStep === ATTENDANCE_FLOW_STEPS.ANAMNESE) {
      return (
        <AnamneseStep
          initialSymptoms={anamnese.symptoms}
          initialDescription={anamnese.otherSymptomDescription}
          initialView={isReturning ? getLastAnamneseView(anamnese.symptoms) : 'select'}
          onConfirm={confirmAnamnese}
        />
      );
    }

    if (currentStep === ATTENDANCE_FLOW_STEPS.MEDICATION) {
      return (
        <MedicationStep
          initialChoice={medication.choice}
          initialDescription={medication.description}
          initialView={isReturning ? getLastMedicationView(medication.choice) : 'select'}
          onBack={returnToAnamnese}
          onConfirm={confirmMedication}
        />
      );
    }

    return (
      <AttachmentStep
        patientName={paciente ?? ''}
        onBack={() => returnToStep(ATTENDANCE_FLOW_STEPS.MEDICATION)}
        onFinish={finishFlow}
      />
    );
  }

  return (
    <ModalPortal>
      <div className="_attendance-flow-overlay" style={{ ...MODAL_OVERLAY, zIndex: 10002 }}>
        <div
          className="_attendance-flow-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-flow-title"
          data-testid="attendance-flow"
        >
          <header className="_attendance-flow-header">
            <div className="_attendance-flow-header-title">
              <h5 id="attendance-flow-title" data-testid="attendance-flow-title">
                {headerTitle}
              </h5>
              <HeartbeatLine />
            </div>
            <button
              type="button"
              className="_attendance-flow-close"
              aria-label={ATTENDANCE_FLOW_TEXTS.closeLabel}
              data-testid="attendance-flow-close"
              onClick={closeFlow}
            >
              <CloseIcon />
            </button>
          </header>

          <AttendanceStepper currentStep={currentStep} />

          <div className="_attendance-flow-body">{renderStep()}</div>
        </div>
      </div>
    </ModalPortal>
  );
}
