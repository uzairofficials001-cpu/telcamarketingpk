// In-memory Bearer token holder (never stored in localStorage/sessionStorage)
let inMemoryAdminToken: string | null = null;
let onUnauthorizedHandler: ((expired?: boolean) => void) | null = null;

export function setAdminToken(token: string | null): void {
  inMemoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryAdminToken;
}

export function setAdminUnauthorizedHandler(cb: ((expired?: boolean) => void) | null): void {
  onUnauthorizedHandler = cb;
}

export class AdminApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function adminFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'TelcaAdmin');
  if (inMemoryAdminToken) {
    headers.set('Authorization', `Bearer ${inMemoryAdminToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv') || options.headers && (options.headers as Record<string, string>)['Accept'] === 'text/csv') {
    if (!res.ok) {
      throw new AdminApiError('Export failed.', res.status);
    }
    return (await res.text()) as unknown as T;
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (res.status === 401 && !path.includes('/auth/') && onUnauthorizedHandler) {
      onUnauthorizedHandler(Boolean(data.expired));
    }
    throw new AdminApiError(
      String(data.error || `Request failed (${res.status})`),
      res.status,
      data
    );
  }
  return data as T;
}

export async function downloadAdminFile(url: string, filename: string): Promise<void> {
  const headers = new Headers();
  headers.set('X-Requested-With', 'TelcaAdmin');
  if (inMemoryAdminToken) {
    headers.set('Authorization', `Bearer ${inMemoryAdminToken}`);
  }
  const res = await fetch(url, { headers, credentials: 'include' });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objUrl);
}
