'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { CALENDAR_CELL_COUNT, EMPTY_DATE_LABEL, MONTH_LABELS, WEEKDAY_LABELS } from './HistoryDateField.constants';
import type { CalendarCell, HistoryDateFieldProps } from './HistoryDateField.interface';

function parseIsoDate(isoDate: string): Date {
  if (isoDate.length === 0) return new Date();

  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(isoDate: string): string {
  if (isoDate.length === 0) return EMPTY_DATE_LABEL;

  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function addMonths(referenceMonth: Date, amount: number): Date {
  return new Date(referenceMonth.getFullYear(), referenceMonth.getMonth() + amount, 1);
}

function getFirstDayOfMonth(referenceMonth: Date): Date {
  return new Date(referenceMonth.getFullYear(), referenceMonth.getMonth(), 1);
}

function buildCalendarCells(referenceMonth: Date): CalendarCell[] {
  const firstWeekdayOffset = getFirstDayOfMonth(referenceMonth).getDay();
  const cells: CalendarCell[] = [];

  for (let cellIndex = 0; cellIndex < CALENDAR_CELL_COUNT; cellIndex += 1) {
    const dayNumber = cellIndex - firstWeekdayOffset + 1;
    const cellDate = new Date(referenceMonth.getFullYear(), referenceMonth.getMonth(), dayNumber);
    cells.push({
      isoDate: toIsoDate(cellDate),
      dayNumber: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === referenceMonth.getMonth(),
    });
  }

  return cells;
}

export default function HistoryDateField({
  value,
  onChange,
  label,
  isOpen,
  onOpenChange,
}: HistoryDateFieldProps): ReactElement {
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => getFirstDayOfMonth(parseIsoDate(value)));
  const triggerRef = useRef<HTMLButtonElement>(null);

  const calendarCells = buildCalendarCells(visibleMonth);

  function closeCalendar(): void {
    onOpenChange(false);
    triggerRef.current?.focus();
  }

  function toggleCalendar(): void {
    if (isOpen) {
      closeCalendar();
      return;
    }

    setVisibleMonth(getFirstDayOfMonth(parseIsoDate(value)));
    onOpenChange(true);
  }

  function selectDate(isoDate: string): void {
    onChange(isoDate);
    closeCalendar();
  }

  function closeOnEscape(keyboardEvent: KeyboardEvent<HTMLDivElement>): void {
    if (keyboardEvent.key !== 'Escape') {
      return;
    }

    closeCalendar();
  }

  function showPreviousMonth(): void {
    setVisibleMonth(addMonths(visibleMonth, -1));
  }

  function showNextMonth(): void {
    setVisibleMonth(addMonths(visibleMonth, 1));
  }

  return (
    <>
      <input
        type="date"
        className="form-control _device-date-input"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />

      <div className="_hist-date-field" onKeyDown={closeOnEscape}>
        <button
          type="button"
          ref={triggerRef}
          className="_hist-date-field-button"
          onClick={toggleCalendar}
          aria-label={`${label}: ${formatDisplayDate(value)}`}
          aria-expanded={isOpen}
        >
          <span>{formatDisplayDate(value)}</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17 12h-5v5h5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
          </svg>
        </button>

        {isOpen && (
          <>
            <button
              type="button"
              className="_hist-calendar-backdrop"
              tabIndex={-1}
              onClick={closeCalendar}
              aria-label="Fechar calendário"
            />
            <div className="_hist-calendar" data-testid="hist-calendar" role="dialog" aria-label="Escolher data">
              <div className="_hist-calendar-header">
                <button
                  type="button"
                  className="_hist-calendar-nav"
                  onClick={showPreviousMonth}
                  aria-label="Mês anterior"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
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
                <span className="_hist-calendar-month">
                  {MONTH_LABELS[visibleMonth.getMonth()]} de {visibleMonth.getFullYear()}
                </span>
                <button type="button" className="_hist-calendar-nav" onClick={showNextMonth} aria-label="Próximo mês">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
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

              <div className="_hist-calendar-grid">
                {WEEKDAY_LABELS.map((weekdayLabel, weekdayIndex) => (
                  <span key={`${weekdayLabel}-${weekdayIndex}`} className="_hist-calendar-weekday">
                    {weekdayLabel}
                  </span>
                ))}
                {calendarCells.map((cell) => (
                  <button
                    key={cell.isoDate}
                    type="button"
                    className={`_hist-calendar-day${cell.isCurrentMonth ? '' : ' _hist-calendar-day-outside'}`}
                    onClick={() => selectDate(cell.isoDate)}
                    aria-label={formatDisplayDate(cell.isoDate)}
                    aria-pressed={cell.isoDate === value}
                    data-outside-month={cell.isCurrentMonth ? 'false' : 'true'}
                  >
                    {cell.dayNumber}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
