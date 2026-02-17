import { NextRequest, NextResponse } from 'next/server';

import { isValidAbsoluteUrl } from '@/lib/utils';

export const runtime = 'nodejs';

type Check = {
  name: string;
  ok: boolean;
  status?: number;
  message?: string;
};

async function probe(url: string, name: string, sharedSecret?: string): Promise<Check> {
  if (!url) {
    return { name, ok: false, message: 'Missing URL.' };
  }

  if (!isValidAbsoluteUrl(url)) {
    return { name, ok: false, message: 'Invalid URL format.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: sharedSecret ? { 'x-proposal-shared-secret': sharedSecret } : undefined,
      signal: controller.signal,
      cache: 'no-store'
    });

    clearTimeout(timeout);

    return {
      name,
      ok: response.status >= 200 && response.status < 500,
      status: response.status,
      message: response.status >= 400 ? 'Non-success response received.' : undefined
    };
  } catch (error) {
    clearTimeout(timeout);

    return {
      name,
      ok: false,
      message: error instanceof Error ? error.message : 'Connection failed.'
    };
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const payload = (await request.json()) as {
    n8nGenerateWebhookUrl?: string;
    n8nRenderPdfWebhookUrl?: string;
    n8nRegenerateWebhookUrl?: string;
    sharedSecret?: string;
  };

  const checks = await Promise.all([
    probe(String(payload.n8nGenerateWebhookUrl || ''), 'generateWebhook', payload.sharedSecret),
    probe(String(payload.n8nRenderPdfWebhookUrl || ''), 'renderPdfWebhook', payload.sharedSecret),
    probe(String(payload.n8nRegenerateWebhookUrl || ''), 'regenerateWebhook', payload.sharedSecret)
  ]);

  return NextResponse.json({
    ok: checks.every((entry) => entry.ok),
    checks
  });
}
