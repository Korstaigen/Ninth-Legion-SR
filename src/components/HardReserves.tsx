'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { createClient } from '@/supabase/client'

type HR = {
  id: number
  item_name: string
  note: string | null
}

export default function HardReserves() {
  const supabase = createClient()

  const [rows, setRows] = useState<HR[]>([])
  const [isAdmin, setIsAdmin] = useState(false)

  const [item, setItem] = useState('')
  const [note, setNote] = useState('')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser()

    if (userData.user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', userData.user.id)
        .single()

      setIsAdmin(!!profile?.is_admin)
    }

    const { data } = await supabase
      .from('hard_reserves')
      .select('*')
      .order('created_at', { ascending: false })

    setRows((data as HR[]) || [])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows

    return rows.filter(
      r =>
        r.item_name.toLowerCase().includes(q) ||
        (r.note || '').toLowerCase().includes(q),
    )
  }, [rows, search])

  async function add() {
    if (!item.trim()) return

    await supabase.from('hard_reserves').insert({ item_name: item, note })

    setItem('')
    setNote('')
    load()
  }

  async function update(
    id: number,
    field: 'item_name' | 'note',
    value: string,
    previous: string,
  ) {
    if (value === previous) return

    await supabase
      .from('hard_reserves')
      .update({ [field]: value })
      .eq('id', id)

    load()
  }

  async function remove(id: number) {
    await supabase.from('hard_reserves').delete().eq('id', id)
    load()
  }

  return (
    <div className="surface p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-lg font-semibold text-white">
          Hard Reserves
        </h2>
        <span className="muted text-xs">{rows.length} items</span>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search
          size={15}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--faint)]"
        />
        <input
          type="text"
          placeholder="Search hard reserves…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="field field-sm !pl-9"
        />
      </div>

      {/* List */}
      <div className="thin-scroll -mr-2 max-h-[52vh] space-y-2.5 overflow-y-auto pr-2">
        {filteredRows.length === 0 && (
          <div className="muted py-6 text-center text-sm">No matches</div>
        )}

        {filteredRows.map(r => (
          <div key={r.id} className="inset p-3">
            {isAdmin ? (
              <input
                defaultValue={r.item_name}
                onBlur={e =>
                  update(r.id, 'item_name', e.target.value, r.item_name)
                }
                className="field field-sm font-semibold"
              />
            ) : (
              <div className="text-sm font-semibold text-white">
                {r.item_name}
              </div>
            )}

            {isAdmin ? (
              <textarea
                defaultValue={r.note || ''}
                onBlur={e =>
                  update(r.id, 'note', e.target.value, r.note || '')
                }
                className="field field-sm mt-1.5"
                rows={2}
              />
            ) : (
              <div className="muted mt-1 text-xs leading-relaxed">
                {r.note || '—'}
              </div>
            )}

            {isAdmin && (
              <button
                onClick={() => remove(r.id)}
                className="btn btn-tint tint-bad btn-sm mt-2"
              >
                Delete
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Add */}
      {isAdmin && (
        <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
          <input
            value={item}
            onChange={e => setItem(e.target.value)}
            placeholder="Item name"
            className="field field-sm"
          />

          <input
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="Note (optional)"
            className="field field-sm"
          />

          <button onClick={add} className="btn btn-primary btn-sm w-full">
            Add hard reserve
          </button>
        </div>
      )}
    </div>
  )
}
