'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Search, Undo2 } from 'lucide-react'
import { createClient } from '@/supabase/client'
import { type Priority } from '@/lib/config'

/* ---------------- TYPES ---------------- */

type Row = {
  id: string
  user_id: string
  discord_name: string
  character_name: string
  class: string
  raid: string
  item_name: string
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

type Tab = 'players' | 'items'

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

  const [tab, setTab] = useState<Tab>('players')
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
        setError(
          err instanceof Error ? err.message : 'Failed to load data',
        )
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

    const q = search.trim().toLowerCase()

    return [...map.values()]
      .filter(
        p =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.characters.some(c => c.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [rows, search])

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

  const itemGroups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const map = new Map<string, { name: string; rows: Row[] }>()

    for (const r of visibleRows) {
      if (
        q &&
        !r.item_name.toLowerCase().includes(q) &&
        !r.character_name.toLowerCase().includes(q) &&
        !cleanName(r.discord_name).toLowerCase().includes(q)
      ) {
        continue
      }

      const key = r.item_name.trim().toLowerCase()
      const g = map.get(key) || { name: r.item_name.trim(), rows: [] }
      g.rows.push(r)
      map.set(key, g)
    }

    return [...map.values()]
      .map(g => ({
        ...g,
        rows: g.rows.sort(
          (a, b) =>
            (PRIORITY_ORDER[a.priority] ?? 9) -
            (PRIORITY_ORDER[b.priority] ?? 9),
        ),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [visibleRows, search])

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

  /* ---------- UI pieces ---------- */

  function ReceivedControl({ row }: { row: Row }) {
    return row.received ? (
      <div className="flex items-center gap-2">
        <span className="badge" style={{ ['--c' as string]: 'var(--ok)' }}>
          <Check size={12} /> Received
          {row.received_at && ` · ${new Date(row.received_at).toLocaleDateString()}`}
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
          Look up a player&apos;s reserves, or an item&apos;s reservers, and
          mark what has been received.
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
        <div className="inline-flex rounded-lg bg-black/20 p-1">
          {(['players', 'items'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="nav-link"
              data-active={tab === t}
            >
              {t === 'players' ? 'By player' : 'By item'}
            </button>
          ))}
        </div>

        <div className="relative min-w-[14rem] flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--faint)]"
          />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              tab === 'players'
                ? 'Search player or character…'
                : 'Search item, player or character…'
            }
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

      {/* ---------------- BY PLAYER ---------------- */}
      {tab === 'players' && (
        <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="surface p-3">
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
                    <span className="block truncate font-semibold">
                      {p.name}
                    </span>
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
                        <div
                          className="font-semibold"
                          style={{ color: 'var(--accent-strong)' }}
                        >
                          {r.item_name}
                        </div>
                        <div className="muted mt-0.5 text-xs">
                          {r.character_name} · {r.class} · {r.raid} · {r.slot}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <span
                            className="badge"
                            style={{ ['--c' as string]: priorityColor(r.priority) }}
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
      )}

      {/* ---------------- BY ITEM ---------------- */}
      {tab === 'items' && (
        <div className="space-y-4">
          {itemGroups.length === 0 && (
            <div className="surface muted p-10 text-center text-sm">
              No reserves match.
            </div>
          )}

          {itemGroups.map(g => (
            <section key={g.name} className="surface p-5">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2
                  className="text-lg font-semibold"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  {g.name}
                </h2>
                <span className="muted text-xs">
                  {g.rows.length} reserve{g.rows.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="space-y-2">
                {g.rows.map(r => (
                  <div
                    key={r.id}
                    className="inset flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <button
                        onClick={() => {
                          setSelected(r.user_id)
                          setSearch('')
                          setTab('players')
                        }}
                        className="btn-link"
                      >
                        {cleanName(r.discord_name)}
                      </button>
                      <span className="muted text-xs">
                        {r.character_name} · {r.class} · {r.raid}
                      </span>
                      <span
                        className="badge"
                        style={{ ['--c' as string]: priorityColor(r.priority) }}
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

                    <ReceivedControl row={r} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  )
}
