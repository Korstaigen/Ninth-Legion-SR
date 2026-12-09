/** Wowhead's WoW Forever database. Change this if you ever need another one. */
export const WOWHEAD_BASE = 'https://www.wowhead.com/forever'

/**
 * Direct item page when we know the item id, otherwise a Wowhead search for the
 * name (Wowhead jumps straight to the item when there is a single match).
 */
export function itemUrl(name: string, id?: number | null) {
  return id
    ? `${WOWHEAD_BASE}/item=${id}`
    : `${WOWHEAD_BASE}/search?q=${encodeURIComponent(name)}`
}
