import { NextRequest, NextResponse } from 'next/server';

import { DEFAULT_SETTINGS, DETAIL_LEVEL_OPTIONS } from '@/lib/constants';
import { isValidAbsoluteUrl } from '@/lib/utils';

export const runtime = 'nodejs';

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    ...DEFAULT_SETTINGS,
    n8nGenerateWebhookUrl: process.env.N8N_GENERATE_WEBHOOK_URL || DEFAULT_SETTINGS.n8nGenerateWebhookUrl,
    n8nRenderPdfWebhookUrl: process.env.N8N_RENDER_PDF_WEBHOOK_URL || DEFAULT_SETTINGS.n8nRenderPdfWebhookUrl,
    n8nRegenerateWebhookUrl: process.env.N8N_REGENERATE_WEBHOOK_URL || DEFAULT_SETTINGS.n8nRegenerateWebhookUrl,
    sharedSecret: ''
  });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const payload = (await request.json()) as {
    n8nGenerateWebhookUrl?: string;
    n8nRenderPdfWebhookUrl?: string;
    n8nRegenerateWebhookUrl?: string;
    sharedSecret?: string;
    defaultDetailLevel?: string;
  };

  if (!payload.n8nGenerateWebhookUrl || !isValidAbsoluteUrl(payload.n8nGenerateWebhookUrl)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_GENERATE_WEBHOOK_URL',
          message: 'Generate webhook URL must be a valid absolute URL.'
        }
      },
      { status: 422 }
    );
  }

  if (payload.n8nRenderPdfWebhookUrl && !isValidAbsoluteUrl(payload.n8nRenderPdfWebhookUrl)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_RENDER_WEBHOOK_URL',
          message: 'Render PDF webhook URL must be a valid absolute URL when provided.'
        }
      },
      { status: 422 }
    );
  }

  if (payload.n8nRegenerateWebhookUrl && !isValidAbsoluteUrl(payload.n8nRegenerateWebhookUrl)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_REGENERATE_WEBHOOK_URL',
          message: 'Regenerate webhook URL must be a valid absolute URL when provided.'
        }
      },
      { status: 422 }
    );
  }

  if (payload.sharedSecret && payload.sharedSecret.length < 8) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_SHARED_SECRET',
          message: 'Shared secret must be at least 8 characters if provided.'
        }
      },
      { status: 422 }
    );
  }

  if (payload.defaultDetailLevel && !DETAIL_LEVEL_OPTIONS.includes(payload.defaultDetailLevel as never)) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_DETAIL_LEVEL',
          message: 'Default detail level is invalid.'
        }
      },
      { status: 422 }
    );
  }

  return NextResponse.json({
    saved: true,
    updatedAt: new Date().toISOString()
  });
}
