import { environment } from '../../environments/environment';

export function buildSelfServiceApiUrl(path: string): string {
  const configuredBaseUrl =
    'SELF_SERVICE_API_URL' in environment && typeof environment.SELF_SERVICE_API_URL === 'string'
      ? environment.SELF_SERVICE_API_URL
      : environment.URL;
  const baseUrl = configuredBaseUrl.endsWith('/')
    ? configuredBaseUrl.slice(0, -1)
    : configuredBaseUrl;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

export function getSelfServiceUploadApiUrl(): string {
  if (
    'SELF_SERVICE_UPLOAD_API_URL' in environment &&
    typeof environment.SELF_SERVICE_UPLOAD_API_URL === 'string'
  ) {
    const configuredUploadUrl = environment.SELF_SERVICE_UPLOAD_API_URL.trim();
    if (configuredUploadUrl) {
      return configuredUploadUrl;
    }
  }

  return buildSelfServiceApiUrl('/csv/upload-multiple');
}

export function getSelfServiceChatApiUrl(): string {
  if (
    'SELF_SERVICE_CHAT_API_URL' in environment &&
    typeof environment.SELF_SERVICE_CHAT_API_URL === 'string'
  ) {
    const configuredChatUrl = environment.SELF_SERVICE_CHAT_API_URL.trim();
    if (configuredChatUrl) {
      return configuredChatUrl;
    }
  }

  return buildSelfServiceApiUrl('/spriced/platform/ppt-dashboard/generate');
}

export function getSelfServiceGeneratedDashboardSaveApiUrl(
  dashboardSlug: string,
  workflow = 'fulfillment',
): string {
  const normalizedSlug = encodeURIComponent(String(dashboardSlug || '').trim());
  const normalizedWorkflow = encodeURIComponent(String(workflow || 'fulfillment').trim() || 'fulfillment');
  return buildSelfServiceApiUrl(`/spriced/platform/ppt-dashboard/generated/${normalizedSlug}/${normalizedWorkflow}`);
}

export function unwrapArray<T>(response: unknown, keys: string[] = ['items', 'data', 'results', 'charts', 'dashboards']): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (response && typeof response === 'object') {
    const record = response as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(record[key])) {
        return record[key] as T[];
      }
    }
  }

  return [];
}

export function unwrapObject<T>(response: unknown, keys: string[] = ['data', 'item', 'chart', 'dashboard']): T | null {
  if (!response || typeof response !== 'object') {
    return null;
  }

  const record = response as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as T;
    }
  }

  return record as T;
}

export function extractStringArray(values: unknown): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return values
    .map((value) => String(value ?? '').trim())
    .filter((value) => value.length > 0);
}
