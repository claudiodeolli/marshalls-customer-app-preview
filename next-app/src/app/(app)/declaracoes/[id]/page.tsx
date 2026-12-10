import type { ReactElement } from 'react';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ id: string }> {
  return [{ id: 'detalhe' }];
}

export default function DeclaracaoDetalhePage(): ReactElement {
  return <div className="card" />;
}
