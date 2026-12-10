import { assetPath } from '@/lib/assetPath';

export function documentUrl(path: string | null | undefined): string {
  if (path === null || path === undefined || path.length === 0) {
    return '';
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return assetPath(path.startsWith('/') ? path : `/${path}`);
}
