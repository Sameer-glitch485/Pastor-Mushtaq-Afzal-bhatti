// In-memory token store only — never stored in localStorage or sessionStorage.
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = false } = options;
  const headers: Record<string, string> = {
    'X-Requested-With': 'JUGNOO-Web',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth && memoryAuthToken) {
    headers['Authorization'] = `Bearer ${memoryAuthToken}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${res.status}.`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export async function uploadAdminImage(file: File): Promise<{
  url: string;
  mime: string;
  size: number;
  persistent: boolean;
}> {
  if (!memoryAuthToken) {
    throw new ApiError('Please sign in first.', 401);
  }
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/admin/upload/image', {
    method: 'POST',
    headers: {
      'X-Requested-With': 'JUGNOO-Web',
      Authorization: `Bearer ${memoryAuthToken}`,
    },
    body: formData,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      (data && typeof data.error === 'string' && data.error) || 'Image upload failed.',
      res.status
    );
  }
  return data;
}
