import { NextRequest, NextResponse } from 'next/server';

import { errorResponse, proxyToN8n } from '@/lib/server/proxy';
import { isValidAbsoluteUrl } from '@/lib/utils';

export const runtime = 'nodejs';

const DEFAULT_VERSION_WEBHOOK_URL = process.env.N8N_VERSION_WEBHOOK_URL || '';

type RouteContext = {
  params: Promise<{
    proposalId: string;
    version: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { proposalId, version } = await context.params;
  const headerUrl = request.headers.get('x-n8n-version-url') || '';
  const resolved = headerUrl || DEFAULT_VERSION_WEBHOOK_URL;

  if (!isValidAbsoluteUrl(resolved)) {
    return errorResponse('VERSION_WEBHOOK_NOT_CONFIGURED', 'Configure N8N_VERSION_WEBHOOK_URL to load from Notion.', 404);
  }

  return proxyToN8n({
    request,
    headerKey: 'x-n8n-version-url',
    fallbackUrl: DEFAULT_VERSION_WEBHOOK_URL,
    method: 'POST',
    body: JSON.stringify({ proposalId, version }),
    contentType: 'application/json'
  });
}
