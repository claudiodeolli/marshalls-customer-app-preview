'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import type { ParentescoSelectProps } from './ParentescoSelect.interface';

export default function ParentescoSelect({
  value,
  options,
  onChange,
  isInvalid = false,
}: ParentescoSelectProps): ReactElement {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(mouseEvent: MouseEvent): void {
      if (wrapperRef.current === null) {
        return;
      }

      if (!(mouseEvent.target instanceof Node)) {
        return;
      }

      if (wrapperRef.current.contains(mouseEvent.target)) {
        return;
      }

      setIsOpen(false);
    }

    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  function selectOption(option: string): void {
    onChange(option);
    setIsOpen(false);
  }

  return (
    <div className="_parentesco-select" ref={wrapperRef}>
      <button
        type="button"
        className={`form-control _parentesco-select-trigger${isOpen ? ' _parentesco-select-trigger--open' : ''}${isInvalid ? ' is-invalid' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        data-testid="parentesco-trigger"
        onClick={() => setIsOpen((currentState) => !currentState)}
      >
        <span style={{ color: value ? '#5e5873' : '#b9b9c3' }}>{value || 'Selecione...'}</span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
          <path d="M1 1.5 6 6.5l5-5" stroke="#6e6b7b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {isOpen && (
        <ul className="_parentesco-select-menu" role="listbox" data-testid="parentesco-menu">
          {options.map((option) => (
            <li key={option} role="option" aria-selected={value === option}>
              <button
                type="button"
                className={`_parentesco-select-option${value === option ? ' _parentesco-select-option--selected' : ''}`}
                data-testid="parentesco-option"
                onClick={() => selectOption(option)}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
