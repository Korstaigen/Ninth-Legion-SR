'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/supabase/client'
import { PRIORITIES, type Priority } from '@/lib/config'
import { useRouter } from 'next/navigation'

/* ---------------- TYPES ---------------- */

type LootRow = {
  id: string
  user_id: string
  character_name: string
  class: string
  raid: string
  item_name: string
  slot: string
  priority: Priority
  created_at: string

  status?: 'approved' | 'rejected' | 'pending' | null
  reviewed_by?: string | null
  user_note?: string | null
  admin_note?: string | null
  locked?: boolean | null
}

type LootGroup = {
  key: string
  raid: string
  character_name: string
  class: string
  created_at: string
  rows: LootRow[]
}

/* ---------------- COMPONENT ---------------- */

export default function MyPrioritiesPage() {
  const supabase = createClient()
  const router = useRouter()

  const [rows, setRows] = useState<LootRow[]>([])
  const [isAdmin, setIsAdmin] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /* -------------------------------- */
  /* LOAD DATA */
  /* -------------------------------- */

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError(null)

    try {
      const { data: auth } = await supabase.auth.getUser()

      if (!auth.user) {
        router.push('/login')
        return
      }

      // Check admin
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', auth.user.id)
        .single()

      setIsAdmin(!!profile?.is_admin)

      const { data, error } = await supabase
        .from('loot_requests')
        .select('*')
        .eq('user_id', auth.user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      setRows((data as LootRow[]) || [])
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to load data')
    }

    setLoading(false)
  }

  /* -------------------------------- */
  /* GROUP LOGIC */
  /* -------------------------------- */

  const groupedData = useMemo<LootGroup[]>(() => {
    const map = new Map<string, LootGroup>()

    for (const row of rows) {
      const bucket = new Date(row.created_at)
      bucket.setSeconds(0, 0)

      const key = `${row.user_id}-${row.raid}-${bucket.toISOString()}`

      if (!map.has(key)) {
        map.set(key, {
          key,
          raid: row.raid,
          character_name: row.character_name,
          class: row.class,
          created_at: row.created_at,
          rows: [row],
        })
      } else {
        map.get(key)!.rows.push(row)
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      return (
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
      )
    })
  }, [rows])

  /* -------------------------------- */
  /* HELPERS */
  /* -------------------------------- */

  function getStatus(group: LootGroup) {
    if (group.rows.every(r => r.locked)) return 'Locked'

    if (group.rows.every(r => r.status === 'approved')) return 'Approved'

    if (group.rows.every(r => r.status === 'rejected')) return 'Rejected'

    if (group.rows.some(r => r.status === 'pending' || !r.status))
      return 'Pending'

    return 'Mixed'
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'Approved':
        return 'var(--ok)'
      case 'Rejected':
        return 'var(--bad)'
      case 'Locked':
        return 'var(--lock)'
      case 'Pending':
        return 'var(--warn)'
      default:
        return 'var(--muted)'
    }
  }

  // Users + admins can edit unless locked
  function canEdit(row: LootRow) {
    return !row.locked
  }

  /* -------------------------------- */
  /* LOCAL STATE SYNC */
  /* -------------------------------- */

  function updateLocalRow(id: string, updates: Partial<LootRow>) {
    setRows(prev =>
      prev.map(r => (r.id === id ? { ...r, ...updates } : r))
    )
  }

  /* -------------------------------- */
  /* USER ACTIONS */
  /* -------------------------------- */

  // Resubmit (also saves priority for users)
  async function resubmitRow(row: LootRow) {
    const { error } = await supabase
      .from('loot_requests')
      .update({
        status: 'pending',
        reviewed_by: null,
        locked: false,
        priority: row.priority, // ensure pending priority is saved
      })
      .eq('id', row.id)

    if (!error) await loadData()
  }

  // Users + admins: comment saves instantly
  async function saveUserNote(id: string, note: string) {
    updateLocalRow(id, { user_note: note })

    const { error } = await supabase
      .from('loot_requests')
      .update({ user_note: note })
      .eq('id', id)

    if (error) console.error(error)
  }

  // Admin: saves immediately
  // User: only local change (requires resubmit)
  async function savePriority(id: string, priority: Priority) {
    updateLocalRow(id, { priority })

    if (!isAdmin) return

    const { error } = await supabase
      .from('loot_requests')
      .update({ priority })
      .eq('id', id)

    if (error) console.error(error)
  }

  /* -------------------------------- */
  /* UI */
  /* -------------------------------- */

  if (loading) {
    return (
      <main className="muted flex min-h-[60vh] items-center justify-center text-sm">
        Loading your priorities…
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

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <div className="eyebrow mb-2">Your requests</div>
        <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">
          My Loot Priorities
        </h1>
      </div>

      <div className="space-y-5">
        {groupedData.length === 0 && (
          <div className="muted surface p-10 text-center text-sm">
            You have not submitted any requests yet.
          </div>
        )}

        {groupedData.map(group => {
          const status = getStatus(group)

          return (
            <section key={group.key} className="surface p-5 sm:p-6">
              {/* GROUP HEADER */}
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    {group.character_name}
                  </h2>

                  <div className="muted mt-0.5 text-sm">
                    {group.class} · {group.raid}
                    <span className="text-[var(--faint)]"> · {group.rows.length} item{group.rows.length === 1 ? '' : 's'}</span>
                  </div>
                </div>

                <span className="badge" style={{ ['--c' as string]: getStatusColor(status) }}>
                  {status}
                </span>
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
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                      <span className="muted">Priority</span>

                      {canEdit(row) ? (
                        <select
                          value={row.priority}
                          onChange={e => savePriority(row.id, e.target.value as Priority)}
                          className="field field-sm !w-auto"
                        >
                          {PRIORITIES.map(p => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-semibold text-white">{row.priority}</span>
                      )}

                      {!isAdmin && canEdit(row) && (
                        <span className="text-xs" style={{ color: 'var(--warn)' }}>
                          Requires resubmit
                        </span>
                      )}
                    </div>

                    {/* NOTES */}
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <div className="label">Your comment</div>

                        {canEdit(row) ? (
                          <textarea
                            value={row.user_note || ''}
                            onChange={e => saveUserNote(row.id, e.target.value)}
                            rows={2}
                            className="field"
                          />
                        ) : (
                          <div className="field min-h-[2.75rem] !border-transparent !bg-white/[0.03] text-[var(--muted)]">
                            {row.user_note || '—'}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="label">Admin note</div>
                        <div className="field min-h-[2.75rem] !border-transparent !bg-white/[0.03] text-[var(--muted)]">
                          {row.admin_note || '—'}
                        </div>
                      </div>
                    </div>

                    {/* RESUBMIT */}
                    {!isAdmin && canEdit(row) && (
                      <div className="mt-4 flex justify-end">
                        <button onClick={() => resubmitRow(row)} className="btn btn-primary btn-sm">
                          Resubmit for review
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </main>
  )
}
