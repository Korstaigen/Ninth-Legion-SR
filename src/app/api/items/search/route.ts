import { NextRequest, NextResponse } from 'next/server'

/**
 * Item name lookup for the submit form.
 * Runs on the server (the browser can't call Wowhead directly because of CORS)
 * and asks Wowhead's WoW Forever database for matching items.
 *
 * To point it at a different database, change WOWHEAD_BASE.
 */
const WOWHEAD_BASE = 'https://www.wowhead.com/forever'

type Suggestion = {
  id: number
  name: string
  quality: number
  icon: string | null
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim()

  if (q.length < 2 || q.length > 60) {
    return NextResponse.json({ results: [] })
  }

  try {
    const res = await fetch(
      `${WOWHEAD_BASE}/search/suggestions-template?q=${encodeURIComponent(q)}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; NinthLegionLoot/1.0)',
        },
        // cache identical searches for a day to stay gentle on Wowhead
        next: { revalidate: 86400 },
      },
    )

    if (!res.ok) {
      return NextResponse.json({ results: [], error: `upstream ${res.status}` })
    }

    const data = await res.json()
    const list: unknown[] = Array.isArray(data) ? data : (data?.results ?? [])

    const results: Suggestion[] = list
      .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
      // type 3 = item on Wowhead
      .filter(r => r.type === 3 || r.typeName === 'Item')
      .map(r => ({
        id: Number(r.id),
        name: String(r.name ?? ''),
        quality: Number(r.quality ?? 1),
        icon: typeof r.icon === 'string' ? r.icon : null,
      }))
      .filter(r => r.name)
      .slice(0, 8)

    return NextResponse.json({ results })
  } catch (err) {
    console.error('Item search failed', err)
    return NextResponse.json({ results: [], error: 'lookup failed' })
  }
}
