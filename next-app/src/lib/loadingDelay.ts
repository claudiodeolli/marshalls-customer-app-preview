import { IS_MOCK } from '@/constants/environment.constants';
import { MOCK_FIRST_LOAD_MS } from '@/constants/loading-delay.constants';

export { IS_MOCK, MOCK_FIRST_LOAD_MS };

export function esperarPrimeiraCarga(): Promise<void> {
  if (!IS_MOCK) return Promise.resolve();

  return new Promise<void>((resolve) => setTimeout(() => resolve(), MOCK_FIRST_LOAD_MS));
}
