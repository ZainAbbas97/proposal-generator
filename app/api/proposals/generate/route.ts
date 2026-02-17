import { NextRequest, NextResponse } from 'next/server';

import {
  errorResponse,
  parseAndValidateGenerateFormData,
  parseJsonBody,
  proxyToN8n
} from '@/lib/server/proxy';

export const runtime = 'nodejs';

const DEFAULT_GENERATE_WEBHOOK_URL =
  process.env.N8N_GENERATE_WEBHOOK_URL ||
  'http://localhost:5678/webhook-test/44f92f47-7a91-4ac2-a44c-7736a911f028';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const parsed = await parseAndValidateGenerateFormData(request);
      if (!parsed.ok) {
        return parsed.response;
      }

      return proxyToN8n({
        request,
        headerKey: 'x-n8n-generate-url',
        fallbackUrl: DEFAULT_GENERATE_WEBHOOK_URL,
        method: 'POST',
        body: parsed.formData
      });
    }

    const payload = await request.json();
    const parsedJson = parseJsonBody<Record<string, unknown>>(payload);
    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const transcript = String(parsedJson.value.transcriptNotes || parsedJson.value.transcript || '').trim();
    if (transcript.length < 20 || transcript.length > 30000) {
      return errorResponse('INVALID_TRANSCRIPT', 'Transcript / Notes must be between 20 and 30,000 characters.', 422);
    }

    return proxyToN8n({
      request,
      headerKey: 'x-n8n-generate-url',
      fallbackUrl: DEFAULT_GENERATE_WEBHOOK_URL,
      method: 'POST',
      body: JSON.stringify(parsedJson.value),
      contentType: 'application/json'
    });
  } catch (error) {
    return errorResponse('GENERATE_PROXY_FAILED', error instanceof Error ? error.message : 'Unexpected error.', 500);
  }
}
