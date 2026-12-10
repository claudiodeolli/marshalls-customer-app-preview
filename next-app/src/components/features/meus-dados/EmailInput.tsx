'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { EMAIL_DOMAINS } from './EmailInput.constants';
import type { EmailInputProps } from './EmailInput.interface';

function isSuggestionConfirmationKey(key: string): boolean {
  return key === 'Enter' || key === 'Tab';
}

export default function EmailInput({
  name = 'email',
  required = false,
  value = '',
  onChange,
  placeholder = 'seu@email.com',
  className = 'form-control',
}: EmailInputProps): ReactElement {
  const [hasFocus, setHasFocus] = useState<boolean>(false);
  const [isSuggestionListDismissed, setIsSuggestionListDismissed] = useState<boolean>(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const atIndex = value.indexOf('@');
  const domainPart = atIndex >= 0 ? value.slice(atIndex + 1).toLowerCase() : null;
  const suggestions = domainPart !== null ? EMAIL_DOMAINS.filter((domain) => domain.startsWith(domainPart)) : [];
  const isOpen = hasFocus && !isSuggestionListDismissed && suggestions.length > 0;
  const localPart = atIndex >= 0 ? value.slice(0, atIndex) : value;

  function selectDomain(domain: string): void {
    onChange?.(`${localPart}@${domain}`);
    setIsSuggestionListDismissed(true);
  }

  function confirmHighlightedSuggestion(keyboardEvent: KeyboardEvent<HTMLInputElement>): void {
    const highlightedDomain = suggestions[highlightedIndex];

    if (highlightedDomain === undefined) {
      return;
    }

    keyboardEvent.preventDefault();
    selectDomain(highlightedDomain);
  }

  function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLInputElement>): void {
    if (!isOpen) {
      return;
    }

    if (keyboardEvent.key === 'ArrowDown') {
      keyboardEvent.preventDefault();
      setHighlightedIndex((currentIndex) => Math.min(currentIndex + 1, suggestions.length - 1));
      return;
    }

    if (keyboardEvent.key === 'ArrowUp') {
      keyboardEvent.preventDefault();
      setHighlightedIndex((currentIndex) => Math.max(currentIndex - 1, 0));
      return;
    }

    if (isSuggestionConfirmationKey(keyboardEvent.key)) {
      confirmHighlightedSuggestion(keyboardEvent);
      return;
    }

    if (keyboardEvent.key === 'Escape') {
      setIsSuggestionListDismissed(true);
    }
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <input
        type="email"
        name={name}
        required={required}
        value={value}
        onChange={(event) => {
          onChange?.(event.target.value);
          setHighlightedIndex(0);
          setIsSuggestionListDismissed(false);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          setHasFocus(true);
          setIsSuggestionListDismissed(false);
        }}
        onBlur={() => setHasFocus(false)}
        placeholder={placeholder}
        className={className}
        autoComplete="off"
      />
      {isOpen && (
        <div
          className="_dropdown-enter"
          style={{
            position: 'absolute',
            zIndex: 9999,
            left: 0,
            right: 0,
            top: 'calc(100% + 4px)',
            background: '#fff',
            border: '1px solid #d8d6de',
            borderRadius: '12px',
            boxShadow: '0 4px 24px rgba(34,41,47,0.12)',
            overflow: 'hidden',
          }}
        >
          {suggestions.map((domain, index) => (
            <div
              key={domain}
              onMouseDown={(mouseEvent) => {
                mouseEvent.preventDefault();
                selectDomain(domain);
              }}
              onMouseEnter={() => setHighlightedIndex(index)}
              style={{
                padding: '9px 14px',
                cursor: 'pointer',
                fontSize: '16px',
                color: '#5e5873',
                background: index === highlightedIndex ? '#f3f2f7' : '#fff',
              }}
            >
              {localPart}
              <strong>@{domain}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
