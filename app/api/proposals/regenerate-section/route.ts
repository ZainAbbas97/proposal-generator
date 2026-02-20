import { NextRequest, NextResponse } from 'next/server';

import { errorResponse, parseJsonBody, proxyToN8n } from '@/lib/server/proxy';

export const runtime = 'nodejs';

const DEFAULT_REGENERATE_WEBHOOK_URL = process.env.N8N_REGENERATE_WEBHOOK_URL || '';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const payload = await request.json();
    const parsedJson = parseJsonBody<Record<string, unknown>>(payload);
    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const proposalId = String(parsedJson.value.proposalId || '').trim();
    const baseVersion = String(parsedJson.value.baseVersion || '').trim();
    const sectionKey = String(parsedJson.value.sectionKey || '').trim();
    const instruction = String(parsedJson.value.instruction || '').trim();

    if (!proposalId || !baseVersion || !sectionKey) {
      return errorResponse('INVALID_REGENERATE_INPUT', 'proposalId, baseVersion, and sectionKey are required.', 422);
    }

    if (instruction.length < 10) {
      return errorResponse('INVALID_REGENERATE_INSTRUCTION', 'instruction must be at least 10 characters.', 422);
    }

    return proxyToN8n({
      request,
      headerKey: 'x-n8n-regenerate-url',
      fallbackUrl: DEFAULT_REGENERATE_WEBHOOK_URL,
      method: 'POST',
      body: JSON.stringify(parsedJson.value),
      contentType: 'application/json'
    });
  } catch (error) {
    return errorResponse('REGENERATE_PROXY_FAILED', error instanceof Error ? error.message : 'Unexpected error.', 500);
  }
}
