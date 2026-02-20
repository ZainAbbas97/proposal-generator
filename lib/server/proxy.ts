import { NextRequest, NextResponse } from 'next/server';

import { FILE_LIMITS } from '@/lib/constants';
import { isValidAbsoluteUrl } from '@/lib/utils';

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

type ProxyOptions = {
  request: NextRequest;
  headerKey: string;
  fallbackUrl?: string;
  method?: 'GET' | 'POST' | 'PATCH';
  expectBinary?: boolean;
  passPathQuery?: boolean;
  body?: BodyInit | null;
  contentType?: string;
};

export function errorResponse(code: string, message: string, status = 400): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message
      }
    },
    { status }
  );
}

function resolveWebhookUrl(request: NextRequest, headerKey: string, fallbackUrl?: string): string | null {
  const fromHeader = request.headers.get(headerKey)?.trim();
  if (fromHeader && isValidAbsoluteUrl(fromHeader)) {
    return fromHeader;
  }

  if (fallbackUrl && isValidAbsoluteUrl(fallbackUrl)) {
    return fallbackUrl;
  }

  return null;
}

export async function proxyToN8n(options: ProxyOptions): Promise<NextResponse> {
  const { request, headerKey, fallbackUrl, method = request.method as ProxyOptions['method'] } = options;

  const webhookUrl = resolveWebhookUrl(request, headerKey, fallbackUrl);
  if (!webhookUrl) {
    return errorResponse('WEBHOOK_NOT_CONFIGURED', `Missing or invalid webhook URL for ${headerKey}.`, 422);
  }

  const sharedSecret = request.headers.get('x-proposal-shared-secret')?.trim();
  const headers = new Headers();
  if (sharedSecret) {
    headers.set('x-proposal-shared-secret', sharedSecret);
  }
  if (options.contentType) {
    headers.set('Content-Type', options.contentType);
  }

  let url = webhookUrl;
  if (options.passPathQuery) {
    const requestUrl = new URL(request.url);
    const webhookParsed = new URL(webhookUrl);
    webhookParsed.search = requestUrl.search;
    url = webhookParsed.toString();
  }

  const upstream = await fetch(url, {
    method,
    headers,
    body: options.body,
    cache: 'no-store'
  });

  if (options.expectBinary) {
    const bytes = await upstream.arrayBuffer();
    const responseHeaders = new Headers();
    responseHeaders.set('Content-Type', upstream.headers.get('content-type') || 'application/pdf');
    responseHeaders.set(
      'Content-Disposition',
      upstream.headers.get('content-disposition') || 'attachment; filename="proposal.pdf"'
    );
    return new NextResponse(bytes, { status: upstream.status, headers: responseHeaders });
  }

  const contentType = upstream.headers.get('content-type') || '';
  const textBody = await upstream.text();
  const trimmed = textBody.trim();

  if (!trimmed) {
    return errorResponse(
      'UPSTREAM_EMPTY_RESPONSE',
      'n8n webhook returned an empty response body. Ensure the workflow ends with a JSON response.',
      upstream.ok ? 502 : upstream.status
    );
  }

  if (contentType.includes('application/json')) {
    try {
      const payload = JSON.parse(trimmed) as JsonValue;
      return NextResponse.json(payload, { status: upstream.status });
    } catch {
      return errorResponse(
        'UPSTREAM_INVALID_JSON',
        'n8n webhook returned invalid JSON.',
        upstream.ok ? 502 : upstream.status
      );
    }
  }

  return new NextResponse(textBody, { status: upstream.status });
}

export async function parseAndValidateGenerateFormData(request: NextRequest): Promise<
  | {
      ok: true;
      formData: FormData;
    }
  | {
      ok: false;
      response: NextResponse;
    }
> {
  const formData = await request.formData();

  const transcript = String(formData.get('transcriptNotes') || formData.get('transcript') || formData.get('prompt') || '').trim();
  if (transcript.length < 20 || transcript.length > 30000) {
    return {
      ok: false,
      response: errorResponse('INVALID_TRANSCRIPT', 'Transcript / Notes must be between 20 and 30,000 characters.', 422)
    };
  }

  const files: File[] = [];
  for (const [, entry] of formData.entries()) {
    if (typeof entry !== 'string') {
      files.push(entry);
    }
  }
  if (files.length > FILE_LIMITS.maxFiles) {
    return {
      ok: false,
      response: errorResponse('FILE_LIMIT_EXCEEDED', `Maximum ${FILE_LIMITS.maxFiles} files allowed.`, 422)
    };
  }

  let totalSize = 0;
  for (const file of files) {
    totalSize += file.size;

    if (!FILE_LIMITS.allowedMimeTypes.includes(file.type)) {
      return {
        ok: false,
        response: errorResponse('UNSUPPORTED_FILE_TYPE', `Unsupported file type for ${file.name}.`, 422)
      };
    }

    if (file.size > FILE_LIMITS.maxEachBytes) {
      return {
        ok: false,
        response: errorResponse('FILE_TOO_LARGE', `${file.name} exceeds 10 MB limit.`, 422)
      };
    }
  }

  if (totalSize > FILE_LIMITS.maxTotalBytes) {
    return {
      ok: false,
      response: errorResponse('FILES_TOTAL_TOO_LARGE', 'Total upload size exceeds 30 MB.', 422)
    };
  }

  return { ok: true, formData };
}

export function parseJsonBody<T extends Record<string, unknown>>(
  value: unknown
): { ok: true; value: T } | { ok: false; response: NextResponse } {
  if (!value || typeof value !== 'object') {
    return { ok: false, response: errorResponse('INVALID_PAYLOAD', 'Expected JSON object payload.', 422) };
  }

  return { ok: true, value: value as T };
}
