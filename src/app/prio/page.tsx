'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/supabase/client'
import { PRIORITIES, type Priority } from '@/lib/config'

/* ---------------- TYPES ---------------- */

type LootRow = {
  id: string

  user_id: string
  discord_name: string

  character_name: string
  class: string
  raid: string
  item_name: string
  slot: string
  priority: Priority

  created_at: string

  status?: 'approved' | 'rejected' | 'pending' | null
  approved?: boolean | null

  reviewed_by?: string | null

  user_note?: string | null
  admin_note?: string | null
  locked?: boolean | null
}

/** Grouped request */
type LootGroup = {
  key: string
  user_id: string
  discord_name: string
  character_name: string
  class: string
  raid: string
  created_at: string
  rows: LootRow[]
}

/* ---------------- COMPONENT ---------------- */

export default function PrioPage() {
  const supabase = createClient()

  const [rows, setRows] = useState<LootRow[]>([])

  /* Filters */
  const [filterRaid, setFilterRaid] = useState('All')
  const [filterClass, setFilterClass] = useState('All')
  const [filterSlot, setFilterSlot] = useState('All')
  const [filterPriority, setFilterPriority] = useState('All')
  const [filterTime, setFilterTime] = useState<'new' | 'old'>('new')

  const [isAdmin, setIsAdmin] = useState(false)
  const [adminName, setAdminName] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /* -------------------------------- */
  /* LOAD DATA */
  /* -------------------------------- */

  async function loadData() {
    setLoading(true)
    setError(null)

    try {
      const { data: userData } = await supabase.auth.getUser()

      let admin = false
      let name = ''

      if (userData.user) {
        name =
          userData.user.user_metadata?.preferred_username ||
          userData.user.user_metadata?.full_name ||
          userData.user.user_metadata?.name ||
          'Admin'

        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', userData.user.id)
          .single()

        admin = Boolean(profile?.is_admin)

        setIsAdmin(admin)
        setAdminName(name.split('#')[0])
      }

      let query = supabase
        .from('loot_requests')
        .select('*')
        .order('created_at', { ascending: false })

      /* Non-admins only see reviewed */
      if (!admin) {
        query = query.in('status', ['approved', 'rejected'])
      }

      const { data, error } = await query

      if (error) throw error

      setRows((data as LootRow[]) || [])
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to load data')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  /* -------------------------------- */
  /* FILTER + GROUP LOGIC */
  /* -------------------------------- */

  const groupedData = useMemo<LootGroup[]>(() => {
    let result = [...rows]

    if (filterRaid !== 'All') {
      result = result.filter(r => r.raid === filterRaid)
    }

    if (filterClass !== 'All') {
      result = result.filter(r => r.class === filterClass)
    }

    if (filterSlot !== 'All') {
      result = result.filter(r => r.slot === filterSlot)
    }

    if (filterPriority !== 'All') {
      result = result.filter(r => r.priority === filterPriority)
    }

    /* Group by user + raid + timestamp bucket */
    const map = new Map<string, LootGroup>()

    for (const row of result) {
      // Grouping key: user + raid + minute bucket
      // Assumes multi-item requests are created close in time
      const bucket = new Date(row.created_at)
      bucket.setSeconds(0, 0)

      const key = `${row.user_id}-${row.raid}-${bucket.toISOString()}`

      if (!map.has(key)) {
        map.set(key, {
          key,
          user_id: row.user_id,
          discord_name: row.discord_name,
          character_name: row.character_name,
          class: row.class,
          raid: row.raid,
          created_at: row.created_at,
          rows: [row],
        })
      } else {
        map.get(key)!.rows.push(row)
      }
    }

    let groups = Array.from(map.values())

    groups.sort((a, b) => {
      const da = new Date(a.created_at).getTime()
      const db = new Date(b.created_at).getTime()

      return filterTime === 'new' ? db - da : da - db
    })

    return groups
  }, [rows, filterRaid, filterClass, filterSlot, filterPriority, filterTime])

  /* -------------------------------- */
  /* HELPERS */
  /* -------------------------------- */

  function getPriorityColor(priority: Priority) {
    if (priority === 'HR') return 'var(--lock)'
    if (priority === 'High') return 'var(--bad)'
    if (priority === 'Medium') return 'var(--warn)'
    return 'var(--ok)'
  }

  function isGroupLocked(group: LootGroup) {
    return group.rows.every(r => r.locked)
  }

  /* -------------------------------- */
  /* ADMIN ACTIONS */
  /* -------------------------------- */

  async function updateRow(id: string, updates: Partial<LootRow>) {
    const { error } = await supabase
      .from('loot_requests')
      .update(updates)
      .eq('id', id)

    if (!error) await loadData()
  }

  async function updateStatus(id: string, status: 'approved' | 'rejected') {
    const { error } = await supabase
      .from('loot_requests')
      .update({
        status,
        reviewed_by: adminName,
      })
      .eq('id', id)

    if (!error) await loadData()
  }

  async function updateGroupStatus(
    group: LootGroup,
    status: 'approved' | 'rejected'
  ) {
    const ids = group.rows.map(r => r.id)

    const { error } = await supabase
      .from('loot_requests')
      .update({
        status,
        reviewed_by: adminName,
      })
      .in('id', ids)

    if (!error) await loadData()
  }

  async function toggleLockGroup(group: LootGroup) {
    const locked = isGroupLocked(group)
    const ids = group.rows.map(r => r.id)

    const { error } = await supabase
      .from('loot_requests')
      .update({ locked: !locked })
      .in('id', ids)

    if (!error) await loadData()
  }

  async function deleteRequest(id: string) {
    const { error } = await supabase
      .from('loot_requests')
      .delete()
      .eq('id', id)

    if (!error) await loadData()
  }

  async function updatePriority(id: string, value: Priority) {
    await updateRow(id, {
      priority: value,
    })
  }

  /* -------------------------------- */
  /* UI */
  /* -------------------------------- */

  if (loading) {
    return (
      <main className="muted flex min-h-[60vh] items-center justify-center text-sm">
        Loading priorities…
      </main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p style={{ color: 'var(--bad)' }}>{error}</p>
      </main>
    )
  }

  const filterClass_ = 'field field-sm'

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <div className="eyebrow mb-2">Loot Council</div>
        <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">
          Raid Priority Overview
        </h1>
        <p className="muted mt-2 text-sm">
          {isAdmin
            ? 'Review, adjust and lock submitted priorities.'
            : 'Reviewed priorities from all raiders.'}
        </p>
      </div>

      {/* Filters */}
      <div className="surface mb-6 grid grid-cols-2 gap-3 p-4 md:grid-cols-5">
        <select value={filterRaid} onChange={e => setFilterRaid(e.target.value)} className={filterClass_} aria-label="Raid">
          <option>All</option>
          {[...new Set(rows.map(r => r.raid))].map(r => (
            <option key={r}>{r}</option>
          ))}
        </select>

        <select value={filterClass} onChange={e => setFilterClass(e.target.value)} className={filterClass_} aria-label="Class">
          <option>All</option>
          {[...new Set(rows.map(r => r.class))].map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select value={filterSlot} onChange={e => setFilterSlot(e.target.value)} className={filterClass_} aria-label="Slot">
          <option>All</option>
          {[...new Set(rows.map(r => r.slot))].map(s => (
            <option key={s}>{s}</option>
          ))}
        </select>

        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className={filterClass_} aria-label="Priority">
          <option>All</option>
          {PRIORITIES.map(p => (
            <option key={p}>{p}</option>
          ))}
        </select>

        <select value={filterTime} onChange={e => setFilterTime(e.target.value as 'new' | 'old')} className={filterClass_} aria-label="Sort">
          <option value="new">Newest</option>
          <option value="old">Oldest</option>
        </select>
      </div>

      {/* Results */}
      <div className="space-y-5">
        {groupedData.length === 0 && (
          <div className="muted surface p-10 text-center text-sm">
            No priorities match these filters.
          </div>
        )}

        {groupedData.map(group => (
          <section
            key={group.key}
            className={`surface p-5 sm:p-6 ${isGroupLocked(group) ? 'opacity-75' : ''}`}
          >
            {/* GROUP HEADER */}
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-semibold text-white">
                    {group.character_name}
                  </h2>
                  {isGroupLocked(group) && (
                    <span className="badge" style={{ ['--c' as string]: 'var(--lock)' }}>
                      Locked
                    </span>
                  )}
                </div>

                <div className="muted mt-0.5 text-sm">
                  {group.class} · {group.raid}
                  <span className="text-[var(--faint)]"> · {group.rows.length} item{group.rows.length === 1 ? '' : 's'}</span>
                </div>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => updateGroupStatus(group, 'approved')} className="btn btn-tint tint-ok btn-sm">
                    Approve all
                  </button>
                  <button onClick={() => updateGroupStatus(group, 'rejected')} className="btn btn-tint tint-warn btn-sm">
                    Reject all
                  </button>
                  <button onClick={() => toggleLockGroup(group)} className="btn btn-tint tint-lock btn-sm">
                    {isGroupLocked(group) ? 'Unlock all' : 'Lock all'}
                  </button>
                </div>
              )}
            </div>

            {/* ITEMS */}
            <div className="space-y-3">
              {group.rows.map(row => (
                <div key={row.id} className="inset p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm">
                        <span className="muted">Item</span>{' '}
                        <span className="font-semibold" style={{ color: 'var(--accent-strong)' }}>
                          {row.item_name}
                        </span>
                      </div>
                      <div className="muted mt-0.5 text-xs">Slot: {row.slot}</div>
                    </div>

                    {row.status === 'approved' && (
                      <span className="badge" style={{ ['--c' as string]: 'var(--ok)' }}>
                        Approved by {row.reviewed_by}
                      </span>
                    )}
                    {row.status === 'rejected' && (
                      <span className="badge" style={{ ['--c' as string]: 'var(--bad)' }}>
                        Rejected by {row.reviewed_by}
                      </span>
                    )}
                  </div>

                  {/* PRIORITY */}
                  <div className="mt-3 flex items-center gap-2 text-sm">
                    <span className="muted">Priority</span>

                    {isAdmin && !row.locked ? (
                      <select
                        value={row.priority}
                        onChange={e => updatePriority(row.id, e.target.value as Priority)}
                        className="field field-sm !w-auto"
                      >
                        {PRIORITIES.map(p => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="badge" style={{ ['--c' as string]: getPriorityColor(row.priority) }}>
                        {row.priority}
                      </span>
                    )}
                  </div>

                  {/* NOTES */}
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <div className="label">User comment</div>
                      <div className="field min-h-[2.75rem] !border-transparent !bg-white/[0.03] text-[var(--muted)]">
                        {row.user_note || '—'}
                      </div>
                    </div>

                    <div>
                      <div className="label">Admin note</div>

                      {!isAdmin || row.locked ? (
                        <div className="field min-h-[2.75rem] !border-transparent !bg-white/[0.03] text-[var(--muted)]">
                          {row.admin_note || '—'}
                        </div>
                      ) : (
                        <textarea
                          defaultValue={row.admin_note || ''}
                          onBlur={e =>
                            updateRow(row.id, { admin_note: e.target.value })
                          }
                          className="field"
                          rows={2}
                        />
                      )}
                    </div>
                  </div>

                  {/* ITEM ADMIN CONTROLS */}
                  {isAdmin && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => updateStatus(row.id, 'approved')} className="btn btn-tint tint-ok btn-sm">
                        Approve
                      </button>
                      <button onClick={() => updateStatus(row.id, 'rejected')} className="btn btn-tint tint-warn btn-sm">
                        Reject
                      </button>
                      <button onClick={() => updateRow(row.id, { locked: !row.locked })} className="btn btn-tint tint-lock btn-sm">
                        {row.locked ? 'Unlock' : 'Lock'}
                      </button>
                      <button onClick={() => deleteRequest(row.id)} className="btn btn-tint tint-bad btn-sm">
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
