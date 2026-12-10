import type { ReactElement } from 'react';
import { ATTENDANCE_FLOW_STEP_NUMBERS } from './attendanceFlowConstants';
import type { AttendanceStepState } from './attendanceFlow.interface';
import type { AttendanceStepperProps, StepCircleProps } from './AttendanceStepper.interface';

function getStepState(stepNumber: number, currentStep: number): AttendanceStepState {
  if (stepNumber < currentStep) {
    return 'completed';
  }

  if (stepNumber === currentStep) {
    return 'current';
  }

  return 'upcoming';
}

function StepCircle({ stepNumber, currentStep }: StepCircleProps): ReactElement {
  const stepState = getStepState(stepNumber, currentStep);
  const isCompleted = stepState === 'completed';
  const isCurrent = stepState === 'current';

  return (
    <span
      className={`_attendance-step-circle${isCompleted ? ' _attendance-step-circle--completed' : ''}${isCurrent ? ' _attendance-step-circle--current' : ''}`}
      data-step-state={stepState}
    >
      {isCompleted ? '✓' : stepNumber}
    </span>
  );
}

export default function AttendanceStepper({ currentStep }: AttendanceStepperProps): ReactElement {
  return (
    <div
      className="_attendance-stepper"
      data-testid="attendance-stepper"
      role="group"
      aria-label="Etapas do atendimento"
    >
      {ATTENDANCE_FLOW_STEP_NUMBERS.map((stepNumber, stepIndex) => (
        <div className="_attendance-stepper-item" key={stepNumber}>
          <StepCircle stepNumber={stepNumber} currentStep={currentStep} />
          {stepIndex < ATTENDANCE_FLOW_STEP_NUMBERS.length - 1 && (
            <span
              className={`_attendance-stepper-line${stepNumber < currentStep ? ' _attendance-stepper-line--completed' : ''}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
