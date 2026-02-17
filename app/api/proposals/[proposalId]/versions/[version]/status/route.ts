import { NextRequest, NextResponse } from 'next/server';

import { errorResponse, parseJsonBody, proxyToN8n } from '@/lib/server/proxy';

export const runtime = 'nodejs';

const DEFAULT_STATUS_WEBHOOK_URL = process.env.N8N_STATUS_WEBHOOK_URL || '';
const VALID_STATUSES = new Set(['Draft', 'Final', 'Sent']);

type RouteContext = {
  params: Promise<{
    proposalId: string;
    version: string;
  }>;
};

export async function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const { proposalId, version } = await context.params;
    const payload = await request.json();
    const parsedJson = parseJsonBody<{ status?: string }>(payload);

    if (!parsedJson.ok) {
      return parsedJson.response;
    }

    const status = String(parsedJson.value.status || '').trim();
    if (!VALID_STATUSES.has(status)) {
      return errorResponse('INVALID_STATUS', 'Status must be Draft, Final, or Sent.', 422);
    }

    if (!DEFAULT_STATUS_WEBHOOK_URL && !request.headers.get('x-n8n-status-url')) {
      return NextResponse.json({ updated: true, status, proposalId, version });
    }

    return proxyToN8n({
      request,
      headerKey: 'x-n8n-status-url',
      fallbackUrl: DEFAULT_STATUS_WEBHOOK_URL,
      method: 'PATCH',
      body: JSON.stringify({ proposalId, version, status }),
      contentType: 'application/json'
    });
  } catch (error) {
    return errorResponse('STATUS_UPDATE_FAILED', error instanceof Error ? error.message : 'Unexpected error.', 500);
  }
}
