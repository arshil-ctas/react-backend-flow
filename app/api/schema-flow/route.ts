import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Proxies to silkrute-be-admin schema explorer so the API key stays server-side.
 *
 * Env:
 *   SCHEMA_EXPLORER_API_URL  — e.g. http://localhost:4000/api/admin/schema-explorer/flow
 *   SCHEMA_EXPLORER_API_KEY  — must match be-admin SCHEMA_EXPLORER_API_KEY
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const baseUrl =
    process.env.SCHEMA_EXPLORER_API_URL?.trim() ||
    'http://localhost:9000/api/admin/schema-explorer/flow';
  const apiKey = process.env.SCHEMA_EXPLORER_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'SCHEMA_EXPLORER_API_KEY is not set in react-backend-flow .env.local' },
      { status: 503 }
    );
  }

  const only = request.nextUrl.searchParams.get('only');
  const url = new URL(baseUrl);
  if (only) url.searchParams.set('only', only);
  // Bust any intermediate caches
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
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('[schema-flow] proxy error:', err);
    return NextResponse.json(
      {
        success: false,
        error: (err as Error).message || 'Failed to reach schema explorer API',
      },
      { status: 502 }
    );
  }
}
