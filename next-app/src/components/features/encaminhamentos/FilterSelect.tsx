'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import FilterChip from './FilterChip';
import { FILTER_SELECT_OPTIONS } from './FilterSelect.constants';
import type { FilterSelectOption, FilterSelectProps } from './FilterSelect.interface';

export default function FilterSelect({ value, onChange }: FilterSelectProps): ReactElement {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption: FilterSelectOption =
    FILTER_SELECT_OPTIONS.find((option) => option.value === value) ?? FILTER_SELECT_OPTIONS[0];

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent): void {
      if (
        containerRef.current !== null &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '200px' }}>
      <button
        type="button"
        onClick={() => setIsOpen((currentState) => !currentState)}
        style={{
          width: '100%',
          height: '42px',
          border: '1px solid #d8d6de',
          borderRadius: '12px',
          background: '#fff',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          fontSize: '14px',
          color: '#6e6b7b',
        }}
      >
        <FilterChip label={selectedOption.label} color={selectedOption.color} />
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ flexShrink: 0, marginLeft: 6 }}>
          <path d="M1 1l4 4 4-4" stroke="#6e6b7b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {isOpen && (
        <div
          className="_dropdown-enter"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            background: '#fff',
            border: '1px solid #d8d6de',
            borderRadius: '12px',
            boxShadow: '0 4px 24px rgba(34,41,47,0.12)',
            zIndex: 9999,
            overflow: 'hidden',
          }}
        >
          {FILTER_SELECT_OPTIONS.map((option) => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              style={{
                padding: '8px 14px',
                cursor: 'pointer',
                background: value === option.value ? '#f3f2f7' : '#fff',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.background = '#f3f2f7';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.background = value === option.value ? '#f3f2f7' : '#fff';
              }}
            >
              <FilterChip label={option.label} color={option.color} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
