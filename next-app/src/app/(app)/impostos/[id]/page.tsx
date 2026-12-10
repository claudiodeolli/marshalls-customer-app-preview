import type { ReactElement } from 'react';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ id: string }> {
  return [{ id: 'detalhe' }];
}

export default function ImpostoDetalhePage(): ReactElement {
  return <div className="card" />;
}
