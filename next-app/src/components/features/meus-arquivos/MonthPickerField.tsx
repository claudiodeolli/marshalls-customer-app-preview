'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { EMPTY_MONTH_LABEL, MONTH_LABELS } from './MonthPickerField.constants';
import type { MonthPickerFieldProps } from './MonthPickerField.interface';

function parseMonthValue(monthValue: string): Date {
  if (!monthValue) {
    return new Date();
  }

  const [year, month] = monthValue.split('-').map(Number);
  return new Date(year, month - 1, 1);
}

function formatMonthValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatDisplayValue(monthValue: string): string {
  if (!monthValue) {
    return EMPTY_MONTH_LABEL;
  }

  const [year, month] = monthValue.split('-');
  return `${month}/${year}`;
}

export default function MonthPickerField({ value, onChange, label = 'Mês' }: MonthPickerFieldProps): ReactElement {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [visibleYear, setVisibleYear] = useState<number>(() => parseMonthValue(value).getFullYear());
  const triggerRef = useRef<HTMLButtonElement>(null);

  function closePicker(): void {
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function openPicker(): void {
    setVisibleYear(parseMonthValue(value).getFullYear());
    setIsOpen(true);
  }

  function selectMonth(monthIndex: number): void {
    const selectedDate = new Date(visibleYear, monthIndex, 1);
    onChange(formatMonthValue(selectedDate));
    closePicker();
  }

  function clearValue(): void {
    onChange('');
    closePicker();
  }

  function closeOnEscape(keyboardEvent: KeyboardEvent<HTMLDivElement>): void {
    if (keyboardEvent.key !== 'Escape') {
      return;
    }

    closePicker();
  }

  function showPreviousYear(): void {
    setVisibleYear(visibleYear - 1);
  }

  function showNextYear(): void {
    setVisibleYear(visibleYear + 1);
  }

  return (
    <>
      <input
        type="month"
        className="form-control _device-date-input"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />

      <div className="_month-picker" onKeyDown={closeOnEscape}>
        <button
          type="button"
          ref={triggerRef}
          className="_month-picker-trigger"
          onClick={() => {
            if (isOpen) {
              closePicker();
              return;
            }

            openPicker();
          }}
          aria-label={`${label}: ${formatDisplayValue(value)}`}
          aria-expanded={isOpen}
          data-testid="month-picker-trigger"
        >
          <span>{formatDisplayValue(value)}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M17 12h-5v5h5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
          </svg>
        </button>

        {isOpen && (
          <>
            <button
              type="button"
              className="_month-picker-backdrop"
              tabIndex={-1}
              onClick={closePicker}
              aria-label="Fechar calendário"
            />
            <div
              className="_month-picker-popup"
              data-testid="month-picker-popup"
              role="dialog"
              aria-label="Escolher mês"
            >
              <div className="_month-picker-header">
                <button
                  type="button"
                  className="_month-picker-nav"
                  onClick={showPreviousYear}
                  aria-label="Ano anterior"
                >
                  ‹
                </button>
                <span className="_month-picker-year">{visibleYear}</span>
                <button type="button" className="_month-picker-nav" onClick={showNextYear} aria-label="Próximo ano">
                  ›
                </button>
              </div>

              <div className="_month-picker-grid">
                {MONTH_LABELS.map((monthLabel, monthIndex) => (
                  <button
                    key={monthLabel}
                    type="button"
                    className={`_month-picker-month${value === formatMonthValue(new Date(visibleYear, monthIndex, 1)) ? ' _month-picker-month--selected' : ''}`}
                    onClick={() => selectMonth(monthIndex)}
                  >
                    {monthLabel}
                  </button>
                ))}
              </div>

              <div className="_month-picker-actions">
                <button type="button" className="_month-picker-clear" onClick={clearValue}>
                  Limpar
                </button>
                <button
                  type="button"
                  className="_month-picker-today"
                  onClick={() => selectMonth(new Date().getMonth())}
                >
                  Hoje
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
