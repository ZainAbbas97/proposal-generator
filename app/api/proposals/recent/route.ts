import { NextRequest, NextResponse } from 'next/server';

import { proxyToN8n } from '@/lib/server/proxy';
import { isValidAbsoluteUrl } from '@/lib/utils';

export const runtime = 'nodejs';

const DEFAULT_RECENT_WEBHOOK_URL = process.env.N8N_RECENT_WEBHOOK_URL || '';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url);
  const limitParam = Number(url.searchParams.get('limit') || '20');
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 20) : 20;

  const headerUrl = request.headers.get('x-n8n-recent-url') || '';
  const resolved = headerUrl || DEFAULT_RECENT_WEBHOOK_URL;

  if (!isValidAbsoluteUrl(resolved)) {
    return NextResponse.json({ items: [], limit });
  }

  return proxyToN8n({
    request,
    headerKey: 'x-n8n-recent-url',
    fallbackUrl: DEFAULT_RECENT_WEBHOOK_URL,
    method: 'GET',
    passPathQuery: true
  });
}
