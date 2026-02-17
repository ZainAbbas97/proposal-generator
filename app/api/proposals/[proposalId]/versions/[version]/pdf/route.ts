import { NextRequest, NextResponse } from 'next/server';

import { errorResponse, proxyToN8n } from '@/lib/server/proxy';

export const runtime = 'nodejs';

const DEFAULT_RENDER_PDF_WEBHOOK_URL = process.env.N8N_RENDER_PDF_WEBHOOK_URL || '';

type RouteContext = {
  params: Promise<{
    proposalId: string;
    version: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { proposalId, version } = await context.params;

  if (!DEFAULT_RENDER_PDF_WEBHOOK_URL && !request.headers.get('x-n8n-render-pdf-url')) {
    return errorResponse('PDF_WEBHOOK_NOT_CONFIGURED', 'Configure n8n Render PDF webhook URL in Settings.', 422);
  }

  try {
    return await proxyToN8n({
      request,
      headerKey: 'x-n8n-render-pdf-url',
      fallbackUrl: DEFAULT_RENDER_PDF_WEBHOOK_URL,
      method: 'POST',
      body: JSON.stringify({ proposalId, version }),
      contentType: 'application/json',
      expectBinary: true
    });
  } catch (error) {
    return errorResponse('PDF_RENDER_FAILED', error instanceof Error ? error.message : 'Unexpected PDF render failure.', 502);
  }
}
