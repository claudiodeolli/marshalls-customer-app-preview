'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import { IconChevronDown } from './icons';
import EmojiIcon from '@/components/ui/EmojiIcon';
import { DEFAULT_DOCUMENT_PRESENTATION, DOCUMENT_PRESENTATIONS_BY_TYPE } from './DocumentsAccordion.constants';
import type { DocumentPresentation, DocumentsAccordionProps } from './DocumentsAccordion.interface';

function getDocumentPresentation(documentType: string): DocumentPresentation {
  return DOCUMENT_PRESENTATIONS_BY_TYPE[documentType] ?? DEFAULT_DOCUMENT_PRESENTATION;
}

export default function DocumentsAccordion({ documents }: DocumentsAccordionProps): ReactElement {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  return (
    <div style={{ marginTop: '10px', border: '1px solid rgba(0,0,0,0.12)', borderRadius: '4px' }}>
      <div
        style={{
          padding: '10px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
          userSelect: 'none',
        }}
        onClick={() => setIsOpen((currentState) => !currentState)}
      >
        <span style={{ fontSize: '13px', fontWeight: 600 }}>Documentos do atendimento</span>
        <IconChevronDown open={isOpen} />
      </div>
      {isOpen && (
        <div style={{ padding: '4px 14px 14px' }}>
          <ul
            style={{
              margin: 0,
              paddingLeft: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {documents.map((document, documentIndex) => {
              const presentation = getDocumentPresentation(document.type);

              return (
                <li key={documentIndex} style={{ fontSize: '13px', color: '#5e5873' }}>
                  <a
                    href={document.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="_doc-link"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <EmojiIcon name={presentation.icone} size={16} />
                    <span className="_doc-nome">{presentation.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
