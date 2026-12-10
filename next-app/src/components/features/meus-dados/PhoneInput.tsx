'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import FlagIcon from '@/components/ui/FlagIcon';
import { BRAZIL_COUNTRY_CODE, PHONE_COUNTRIES } from './PhoneInput.constants';
import type { PhoneCountry, PhoneInputProps } from './PhoneInput.interface';

function applyPhoneMask(digits: string, countryCode: string): string {
  if (countryCode !== BRAZIL_COUNTRY_CODE) {
    return digits;
  }

  const maskedDigits = digits.slice(0, 11);

  if (maskedDigits.length === 0) {
    return '';
  }

  if (maskedDigits.length <= 2) {
    return `(${maskedDigits}`;
  }

  if (maskedDigits.length <= 6) {
    return `(${maskedDigits.slice(0, 2)}) ${maskedDigits.slice(2)}`;
  }

  if (maskedDigits.length <= 10) {
    return `(${maskedDigits.slice(0, 2)}) ${maskedDigits.slice(2, 6)}-${maskedDigits.slice(6)}`;
  }

  return `(${maskedDigits.slice(0, 2)}) ${maskedDigits.slice(2, 7)}-${maskedDigits.slice(7)}`;
}

export default function PhoneInput({
  countryCode,
  onCountryChange,
  value,
  onChange,
  placeholder,
}: PhoneInputProps): ReactElement {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const selectedCountry: PhoneCountry =
    PHONE_COUNTRIES.find((country) => country.code === countryCode) ?? PHONE_COUNTRIES[0];

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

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
  }, [isOpen]);

  function selectCountry(code: string): void {
    onCountryChange(code);
    setIsOpen(false);
  }

  function closeMenuWhenTyping(): void {
    if (isOpen) {
      setIsOpen(false);
    }
  }

  return (
    <div
      ref={wrapperRef}
      style={{ display: 'flex', position: 'relative', border: '1px solid #d8d6de', borderRadius: '11px' }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((currentState) => !currentState)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '0 10px',
          alignSelf: 'stretch',
          border: 'none',
          borderRight: '1px solid #d8d6de',
          borderRadius: '11px 0 0 11px',
          background: '#f8f8f8',
          cursor: 'pointer',
          fontSize: '14px',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        <FlagIcon codigo={selectedCountry.code} height={14} style={{ borderRadius: '2px' }} />
        <span style={{ color: '#6e6b7b', fontSize: '13px' }}>{selectedCountry.dial}</span>
        <svg width="8" height="5" viewBox="0 0 10 6" fill="none" style={{ marginLeft: '2px' }}>
          <path d="M1 1l4 4 4-4" stroke="#6e6b7b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            zIndex: 9999,
            background: '#fff',
            border: '1px solid #d8d6de',
            borderRadius: '8px',
            boxShadow: '0 4px 24px rgba(34,41,47,0.15)',
            minWidth: '220px',
            maxHeight: '260px',
            overflowY: 'auto',
          }}
        >
          {PHONE_COUNTRIES.map((country) => (
            <div
              key={country.code}
              onClick={() => selectCountry(country.code)}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: country.code === countryCode ? '#f3f2f7' : '#fff',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.background = '#f3f2f7';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.background = country.code === countryCode ? '#f3f2f7' : '#fff';
              }}
            >
              <FlagIcon codigo={country.code} height={14} style={{ borderRadius: '2px', flexShrink: 0 }} />
              <span style={{ flex: 1, color: '#5e5873' }}>{country.name}</span>
              <span style={{ color: '#aaa', fontWeight: 500 }}>{country.dial}</span>
            </div>
          ))}
        </div>
      )}

      <input
        type="text"
        className="form-control"
        placeholder={placeholder}
        value={applyPhoneMask(value, countryCode)}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        style={{ border: 'none', borderRadius: '0 11px 11px 0', flex: 1, boxShadow: 'none' }}
        onClick={closeMenuWhenTyping}
      />
    </div>
  );
}
