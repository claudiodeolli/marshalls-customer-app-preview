'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import EmojiIcon from '@/components/ui/EmojiIcon';
import FlagIcon from '@/components/ui/FlagIcon';
import type { TimezoneOptionContentProps, TimezoneSelectOption, TimezoneSelectProps } from './TimezoneSelect.interface';

export default function TimezoneSelect({ options, value, onChange, style }: TimezoneSelectProps): ReactElement {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption: TimezoneSelectOption = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleOutsideClick(event: MouseEvent): void {
      if (
        containerRef.current !== null &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setIsOpen(false);
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} style={{ position: 'relative', ...style }}>
      <button
        type="button"
        className="custom-select _agend-tz-select"
        data-testid="timezone-select"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((currentState) => !currentState)}
        style={{
          minWidth: '220px',
          fontSize: '13px',
          textAlign: 'left',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
        }}
      >
        <OptionContent option={selectedOption} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          data-testid="timezone-options"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            zIndex: 9999,
            background: '#fff',
            border: '1px solid #d8d6de',
            borderRadius: '12px',
            boxShadow: '0 4px 24px rgba(34,41,47,0.15)',
            minWidth: '220px',
            maxHeight: '260px',
            overflowY: 'auto',
            padding: '6px',
          }}
        >
          {options.map((option) => (
            <div
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: '13px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: option.value === value ? '#f3f2f7' : '#fff',
                color: '#5e5873',
              }}
            >
              <OptionContent option={option} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OptionContent({ option }: TimezoneOptionContentProps): ReactElement {
  return (
    <>
      {option.pais ? (
        <FlagIcon codigo={option.pais} height={12} style={{ borderRadius: '2px', flexShrink: 0 }} />
      ) : (
        <EmojiIcon name="globo" size={14} />
      )}
      <span style={{ whiteSpace: 'nowrap' }}>{option.label}</span>
    </>
  );
}
