import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Proxies to silkrute-be-admin API explorer (AST route → model map).
 *
 * Env:
 *   API_EXPLORER_API_URL — default derived from SCHEMA_EXPLORER host + /apis
 *   SCHEMA_EXPLORER_API_KEY — shared secret
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const schemaUrl =
    process.env.SCHEMA_EXPLORER_API_URL?.trim() ||
    'http://localhost:9000/api/admin/schema-explorer/flow';
  const baseUrl =
    process.env.API_EXPLORER_API_URL?.trim() ||
    schemaUrl.replace(/\/flow\/?$/, '/apis');
  const apiKey = process.env.SCHEMA_EXPLORER_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'SCHEMA_EXPLORER_API_KEY is not set in react-backend-flow .env.local' },
      { status: 503 }
    );
  }

  const url = new URL(baseUrl);
  const scope = request.nextUrl.searchParams.get('scope');
  const limit = request.nextUrl.searchParams.get('limit');
  if (scope) url.searchParams.set('scope', scope);
  if (limit) url.searchParams.set('limit', limit);
  url.searchParams.set('_ts', String(Date.now()));

  try {
    const upstream = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Api-Key': apiKey,
      },
      cache: 'no-store',
    });

    const body = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return NextResponse.json(
        {
          success: false,
          error: body?.message || body?.error || `Upstream ${upstream.status}`,
          data: body?.data,
        },
        { status: upstream.status }
      );
    }

    return NextResponse.json(body, {
      status: 200,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (err) {
    console.error('[api-flow] proxy error:', err);
    return NextResponse.json(
      {
        success: false,
        error: (err as Error).message || 'Failed to reach API explorer',
      },
      { status: 502 }
    );
  }
}
