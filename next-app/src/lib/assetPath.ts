import { BASE_PATH } from '@/constants/environment.constants';

export function assetPath(path: string): string {
  return `${BASE_PATH}${path}`;
}
