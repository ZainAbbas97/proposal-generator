import { NextRequest, NextResponse } from 'next/server';

import {
  incrementCompletionVersion,
  readCompletionUpdatedAt,
  readCompletionVersion
} from '@/lib/server/completion-events';
import { errorResponse, parseJsonBody } from '@/lib/server/proxy';

export const runtime = 'nodejs';

type CompletionPayload = {
  success?: boolean;
};

export async function GET(): Promise<NextResponse> {
  try {
    const [version, updatedAt] = await Promise.all([
      readCompletionVersion(),
      readCompletionUpdatedAt()
    ]);

    return NextResponse.json({
      ok: true,
      version,
      updatedAt
    });
  } catch (error) {
    return errorResponse(
      'COMPLETION_SIGNAL_READ_FAILED',
      error instanceof Error ? error.message : 'Unexpected completion signal read failure.',
      500
    );
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return errorResponse('INVALID_JSON', 'Expected JSON request body.', 422);
  }

  const parsed = parseJsonBody<CompletionPayload>(payload);
  if (!parsed.ok) {
    return parsed.response;
  }

  if (parsed.value.success !== true) {
    return errorResponse('INVALID_COMPLETION_PAYLOAD', 'Expected payload: { "success": true }.', 422);
  }

  try {
    const { version, updatedAt } = await incrementCompletionVersion();
    return NextResponse.json({
      ok: true,
      version,
      updatedAt
    });
  } catch (error) {
    return errorResponse(
      'COMPLETION_SIGNAL_WRITE_FAILED',
      error instanceof Error ? error.message : 'Unexpected completion signal write failure.',
      500
    );
  }
}
