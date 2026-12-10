import { API_BASE_URL } from '@/constants/environment.constants';

// Small HTTP client written on top of the browser's fetch, so the app does not
// depend on an external library (client request 26/11). It keeps the shape the
// pages already use: `api.get(url)` resolves to `{ data, status }` and a non-2xx
// answer rejects with an error that carries `response.status` and `response.data`.

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions {
  headers?: Record<string, string>;
}

export interface ApiResponse {
  data: unknown;
  status: number;
}

interface ApiRequest {
  method: HttpMethod;
  path: string;
  body?: unknown;
  options?: ApiRequestOptions;
}

export class ApiRequestError extends Error {
  readonly response: ApiResponse;

  constructor(method: HttpMethod, path: string, response: ApiResponse) {
    super(`${method} ${path} failed with status ${response.status}`);
    this.name = 'ApiRequestError';
    this.response = response;
  }
}

function readStoredValue(storageKey: string): string | null {
  if (typeof window === 'undefined') return null;

  const storedValue = localStorage.getItem(storageKey);

  return storedValue !== null && storedValue.length > 0 ? storedValue : null;
}

function buildHeaders(options: ApiRequestOptions | undefined, hasBody: boolean): Headers {
  const headers = new Headers(options?.headers);
  const token = readStoredValue('USER_TOKEN');
  const beneficiaryUuid = readStoredValue('BENEFICIARY_UUID');

  if (hasBody) headers.set('Content-Type', 'application/json');
  if (token !== null) headers.set('Authorization', `Bearer ${token}`);
  if (beneficiaryUuid !== null && !headers.has('beneficiaryUuid')) headers.set('beneficiaryUuid', beneficiaryUuid);

  return headers;
}

async function readResponseBody(response: Response): Promise<unknown> {
  const responseText = await response.text();

  if (responseText.length === 0) return null;

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

async function sendRequest({ method, path, body, options }: ApiRequest): Promise<ApiResponse> {
  const hasBody = body !== undefined;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: buildHeaders(options, hasBody),
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  const apiResponse: ApiResponse = { data: await readResponseBody(response), status: response.status };

  if (!response.ok) throw new ApiRequestError(method, path, apiResponse);

  return apiResponse;
}

const api = {
  get: (path: string, options?: ApiRequestOptions): Promise<ApiResponse> =>
    sendRequest({ method: 'GET', path, options }),
  post: (path: string, body?: unknown, options?: ApiRequestOptions): Promise<ApiResponse> =>
    sendRequest({ method: 'POST', path, body, options }),
  put: (path: string, body?: unknown, options?: ApiRequestOptions): Promise<ApiResponse> =>
    sendRequest({ method: 'PUT', path, body, options }),
  delete: (path: string, options?: ApiRequestOptions): Promise<ApiResponse> =>
    sendRequest({ method: 'DELETE', path, options }),
};

export default api;
