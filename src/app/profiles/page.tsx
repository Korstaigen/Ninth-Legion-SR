'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Search, Undo2 } from 'lucide-react'
import { createClient } from '@/supabase/client'
import { type Priority } from '@/lib/config'
import ItemLink from '@/components/ItemLink'

/* ---------------- TYPES ---------------- */

type Row = {
  id: string
  user_id: string
  discord_name: string
  character_name: string
  class: string
  raid: string
  item_name: string
  item_id?: number | null
  slot: string
  priority: Priority
  status?: 'approved' | 'rejected' | 'pending' | null
  created_at: string
  received?: boolean | null
  received_at?: string | null
  received_by?: string | null
}

type Player = {
  user_id: string
  name: string
  characters: string[]
  total: number
  received: number
}

type ItemEntry = {
  key: string
  name: string
  id: number | null
  count: number
  received: number
}

const PRIORITY_ORDER: Record<string, number> = { HR: 0, High: 1, Medium: 2, Low: 3 }

const cleanName = (n: string) => (n || 'Unknown').split('#')[0]

function priorityColor(p: string) {
  if (p === 'HR') return 'var(--lock)'
  if (p === 'High') return 'var(--bad)'
  if (p === 'Medium') return 'var(--warn)'
  return 'var(--ok)'
}

function statusColor(s?: string | null) {
  if (s === 'approved') return 'var(--ok)'
  if (s === 'rejected') return 'var(--bad)'
  return 'var(--warn)'
}

/* ---------------- PAGE ---------------- */

export default function ProfilesPage() {
  const supabase = createClient()

  const [rows, setRows] = useState<Row[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminName, setAdminName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [showRejected, setShowRejected] = useState(false)
  const [onlyOpen, setOnlyOpen] = useState(false)

  /* ---------- load ---------- */

  useEffect(() => {
    async function load() {
      try {
        const { data: userData } = await supabase.auth.getUser()
        const user = userData.user
        if (!user) {
          setLoading(false)
          return
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single()

        if (!profile?.is_admin) {
          setLoading(false)
          return
        }

        setIsAdmin(true)
        setAdminName(
          cleanName(
            user.user_metadata?.preferred_username ||
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              'Admin',
          ),
        )

        const { data, error } = await supabase
          .from('loot_requests')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5000)

        if (error) throw error
        setRows((data as Row[]) || [])

        // allow deep links like /profiles?u=<user_id>
        const u = new URLSearchParams(window.location.search).get('u')
        if (u) setSelected(u)
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : 'Failed to load data')
      }
      setLoading(false)
    }

    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---------- derived ---------- */

  const visibleRows = useMemo(
    () =>
      rows.filter(r => {
        if (!showRejected && r.status === 'rejected') return false
        if (onlyOpen && r.received) return false
        return true
      }),
    [rows, showRejected, onlyOpen],
  )

  const q = search.trim().toLowerCase()

  const players = useMemo<Player[]>(() => {
    const map = new Map<string, Player>()

    for (const r of rows) {
      if (r.status === 'rejected') continue

      let p = map.get(r.user_id)
      if (!p) {
        p = {
          user_id: r.user_id,
          name: cleanName(r.discord_name),
          characters: [],
          total: 0,
          received: 0,
        }
        map.set(r.user_id, p)
      }

      if (!p.characters.includes(r.character_name)) {
        p.characters.push(r.character_name)
      }
      p.total += 1
      if (r.received) p.received += 1
    }

    // a player matches by name, character, or any item they reserved
    const itemMatches = new Set(
      q
        ? rows
            .filter(r => r.item_name.toLowerCase().includes(q))
            .map(r => r.user_id)
        : [],
    )

    return [...map.values()]
      .filter(
        p =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.characters.some(c => c.toLowerCase().includes(q)) ||
          itemMatches.has(p.user_id),
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [rows, q])

  /** Every item anyone has reserved, one entry per item. */
  const items = useMemo<ItemEntry[]>(() => {
    const map = new Map<string, ItemEntry>()

    for (const r of visibleRows) {
      const name = r.item_name.trim()
      if (q && !name.toLowerCase().includes(q)) continue

      const key = name.toLowerCase()
      let it = map.get(key)
      if (!it) {
        it = { key, name, id: r.item_id ?? null, count: 0, received: 0 }
        map.set(key, it)
      }
      if (!it.id && r.item_id) it.id = r.item_id
      it.count += 1
      if (r.received) it.received += 1
    }

    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [visibleRows, q])

  const selectedPlayer = players.find(p => p.user_id === selected) || null

  const playerRows = useMemo(
    () =>
      visibleRows
        .filter(r => r.user_id === selected)
        .sort(
          (a, b) =>
            a.character_name.localeCompare(b.character_name) ||
            a.raid.localeCompare(b.raid) ||
            (PRIORITY_ORDER[a.priority] ?? 9) -
              (PRIORITY_ORDER[b.priority] ?? 9),
        ),
    [visibleRows, selected],
  )

  /* ---------- actions ---------- */

  async function toggleReceived(row: Row) {
    const next = !row.received
    const patch = {
      received: next,
      received_at: next ? new Date().toISOString() : null,
      received_by: next ? adminName : null,
    }

    // optimistic update
    setRows(prev => prev.map(r => (r.id === row.id ? { ...r, ...patch } : r)))

    const { error } = await supabase
      .from('loot_requests')
      .update(patch)
      .eq('id', row.id)

    if (error) {
      console.error(error)
      setError(`Could not save: ${error.message}`)
      setRows(prev => prev.map(r => (r.id === row.id ? row : r)))
    }
  }

  function ReceivedControl({ row }: { row: Row }) {
    return row.received ? (
      <div className="flex items-center gap-2">
        <span className="badge" style={{ ['--c' as string]: 'var(--ok)' }}>
          <Check size={12} /> Received
          {row.received_at &&
            ` · ${new Date(row.received_at).toLocaleDateString()}`}
        </span>
        <button
          onClick={() => toggleReceived(row)}
          className="btn btn-ghost btn-sm"
          title={row.received_by ? `Marked by ${row.received_by}` : undefined}
        >
          <Undo2 size={12} /> Undo
        </button>
      </div>
    ) : (
      <button
        onClick={() => toggleReceived(row)}
        className="btn btn-tint tint-ok btn-sm"
      >
        <Check size={12} /> Mark received
      </button>
    )
  }

  /* ---------- states ---------- */

  if (loading) {
    return (
      <main className="muted flex min-h-[60vh] items-center justify-center text-sm">
        Loading profiles…
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="surface p-10">
          <h1 className="font-display text-2xl font-semibold text-white">
            Admins only
          </h1>
          <p className="muted mt-2 text-sm">
            Player profiles are only visible to loot admins.
          </p>
        </div>
      </main>
    )
  }

  /* ---------- render ---------- */

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <div className="eyebrow mb-2">Loot Council</div>
        <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">
          Player Profiles
        </h1>
        <p className="muted mt-2 max-w-2xl text-sm">
          Look up a player&apos;s reserves and mark what has been received.
          Item names open their Wowhead page.
        </p>
      </div>

      {error && (
        <div
          className="inset mb-4 px-4 py-3 text-sm"
          style={{ color: 'var(--bad)' }}
        >
          {error}
        </div>
      )}

      {/* Toolbar */}
      <div className="surface mb-6 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[14rem] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--faint)]"
          />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search player, character or item…"
            className="field field-sm !pl-9"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="check"
            checked={onlyOpen}
            onChange={e => setOnlyOpen(e.target.checked)}
          />
          Only not received
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="check"
            checked={showRejected}
            onChange={e => setShowRejected(e.target.checked)}
          />
          Show rejected
        </label>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[260px_280px_minmax(0,1fr)]">
        {/* ---------- ALL RESERVED ITEMS ---------- */}
        <aside className="surface p-3">
          <div className="mb-2 flex items-baseline justify-between px-2 pt-1">
            <h2 className="font-display text-base font-semibold text-white">
              Reserved items
            </h2>
            <span className="muted text-xs">{items.length}</span>
          </div>

          <div className="thin-scroll max-h-[70vh] space-y-0.5 overflow-y-auto pr-1">
            {items.length === 0 && (
              <div className="muted py-6 text-center text-sm">
                No items found
              </div>
            )}

            {items.map(it => (
              <div
                key={it.key}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-white/5"
              >
                <ItemLink
                  name={it.name}
                  id={it.id}
                  className="min-w-0 truncate !font-medium"
                />
                <span
                  className="muted shrink-0 text-xs"
                  title="Reserves / received"
                >
                  {it.received}/{it.count}
                </span>
              </div>
            ))}
          </div>
        </aside>

        {/* ---------- PLAYERS ---------- */}
        <aside className="surface p-3">
          <div className="mb-2 flex items-baseline justify-between px-2 pt-1">
            <h2 className="font-display text-base font-semibold text-white">
              Players
            </h2>
            <span className="muted text-xs">{players.length}</span>
          </div>

          <div className="thin-scroll max-h-[70vh] space-y-1 overflow-y-auto pr-1">
            {players.length === 0 && (
              <div className="muted py-6 text-center text-sm">
                No players found
              </div>
            )}

            {players.map(p => (
              <button
                key={p.user_id}
                onClick={() => setSelected(p.user_id)}
                className="nav-link w-full !justify-between"
                data-active={selected === p.user_id}
              >
                <span className="min-w-0 text-left">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block truncate text-[0.7rem] opacity-70">
                    {p.characters.join(', ')}
                  </span>
                </span>
                <span className="muted shrink-0 text-xs">
                  {p.received}/{p.total}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* ---------- SELECTED PLAYER ---------- */}
        <section>
          {!selectedPlayer ? (
            <div className="surface muted p-10 text-center text-sm">
              Select a player to see their reserves.
            </div>
          ) : (
            <div className="surface p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    {selectedPlayer.name}
                  </h2>
                  <div className="muted text-sm">
                    {selectedPlayer.characters.join(', ')}
                  </div>
                </div>
                <span className="muted text-sm">
                  {selectedPlayer.received} of {selectedPlayer.total} received
                </span>
              </div>

              <div className="space-y-3">
                {playerRows.length === 0 && (
                  <div className="muted py-6 text-center text-sm">
                    Nothing to show with these filters.
                  </div>
                )}

                {playerRows.map(r => (
                  <div
                    key={r.id}
                    className="inset flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0">
                      <ItemLink name={r.item_name} id={r.item_id} />
                      <div className="muted mt-0.5 text-xs">
                        {r.character_name} · {r.class} · {r.raid} · {r.slot}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span
                          className="badge"
                          style={{
                            ['--c' as string]: priorityColor(r.priority),
                          }}
                        >
                          {r.priority}
                        </span>
                        <span
                          className="badge"
                          style={{ ['--c' as string]: statusColor(r.status) }}
                        >
                          {r.status || 'pending'}
                        </span>
                      </div>
                    </div>

                    <ReceivedControl row={r} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
