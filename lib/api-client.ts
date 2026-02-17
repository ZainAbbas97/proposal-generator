'use client';

import type { ProposalSettings } from '@/lib/types';
import { toErrorMessage } from '@/lib/utils';

type Json = Record<string, unknown>;

function buildHeaders(settings: ProposalSettings, headers?: HeadersInit): Headers {
  const merged = new Headers(headers);

  merged.set('x-n8n-generate-url', settings.n8nGenerateWebhookUrl);
  merged.set('x-n8n-render-pdf-url', settings.n8nRenderPdfWebhookUrl);
  merged.set('x-n8n-regenerate-url', settings.n8nRegenerateWebhookUrl);

  if (settings.sharedSecret) {
    merged.set('x-proposal-shared-secret', settings.sharedSecret);
  }

  return merged;
}

export async function fetchJson<T>(
  path: string,
  settings: ProposalSettings,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: buildHeaders(settings, init?.headers),
    cache: 'no-store'
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? ((await response.json()) as Json) : null;

  if (!response.ok) {
    const message = payload?.error && typeof payload.error === 'object' ? String((payload.error as Json).message || '') : '';
    throw new Error(message || `Request failed (${response.status})`);
  }

  return payload as T;
}

export async function postMultipart<T>(
  path: string,
  formData: FormData,
  settings: ProposalSettings
): Promise<T> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: buildHeaders(settings),
      body: formData,
      cache: 'no-store'
    });

    const data = (await response.json()) as Json;
    if (!response.ok) {
      const message =
        data?.error && typeof data.error === 'object' ? String((data.error as Json).message || '') : '';
      throw new Error(message || `Request failed (${response.status})`);
    }

    return data as T;
  } catch (error) {
    throw new Error(toErrorMessage(error));
  }
}
