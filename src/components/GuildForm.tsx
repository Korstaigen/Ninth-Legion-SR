'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, X } from 'lucide-react'
import { createClient } from '@/supabase/client'
import { CLASSES, RAIDS, SLOTS } from '@/lib/config'
import ItemSearchInput from './ItemSearchInput'

/* ---------------- TYPES ---------------- */

type FormPriority = 'Low-OS' | 'Medium-MS' | 'High-SR' | 'HR'

type ItemEntry = {
  item: string
  itemId: number | null
  slot: string
  priority: FormPriority
  note: string
}

type RaidEntry = {
  raid: string
  items: ItemEntry[]
}

type Notice = { type: 'error' | 'success'; text: string } | null

/* ---------------- HELPERS ---------------- */

const emptyItem = (): ItemEntry => ({
  item: '',
  itemId: null,
  slot: '',
  priority: 'Medium-MS',
  note: '',
})

const emptyRaid = (): RaidEntry => ({
  raid: RAIDS[0],
  items: [emptyItem()],
})

/* ---------------- COMPONENT ---------------- */

export default function GuildForm() {
  const supabase = createClient()

  const [isAdmin, setIsAdmin] = useState(false)

  const [characterName, setCharacterName] = useState('')
  const [playerClass, setPlayerClass] = useState('')

  const [multiRaid, setMultiRaid] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)

  const [raids, setRaids] = useState<RaidEntry[]>([emptyRaid()])

  /* ---------------- LOAD DATA ---------------- */

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser()

      if (userData.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', userData.user.id)
          .single()

        setIsAdmin(!!profile?.is_admin)
      }
    }

    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---------------- RAID CONTROLS ---------------- */

  function toggleMultiRaid() {
    setMultiRaid(prev => {
      setRaids(prev ? [emptyRaid()] : [emptyRaid(), emptyRaid()])
      return !prev
    })
  }

  function addRaid() {
    if (raids.length >= 8) return
    setRaids(prev => [...prev, emptyRaid()])
  }

  function removeRaid(index: number) {
    setRaids(prev => prev.filter((_, i) => i !== index))
  }

  function updateRaid(index: number, value: string) {
    setRaids(prev =>
      prev.map((r, i) =>
        i === index ? { ...r, raid: value, items: [emptyItem()] } : r,
      ),
    )
  }

  /* ---------------- ITEM CONTROLS ---------------- */

  function addItem(raidIndex: number) {
    setRaids(prev =>
      prev.map((r, i) =>
        i === raidIndex ? { ...r, items: [...r.items, emptyItem()] } : r,
      ),
    )
  }

  function removeItem(raidIndex: number, itemIndex: number) {
    setRaids(prev =>
      prev.map((r, i) =>
        i === raidIndex
          ? { ...r, items: r.items.filter((_, j) => j !== itemIndex) }
          : r,
      ),
    )
  }

  function patchItem(
    raidIndex: number,
    itemIndex: number,
    patch: Partial<ItemEntry>,
  ) {
    setRaids(prev =>
      prev.map((r, i) =>
        i === raidIndex
          ? {
              ...r,
              items: r.items.map((it, j) =>
                j === itemIndex ? { ...it, ...patch } : it,
              ),
            }
          : r,
      ),
    )
  }

  /* ---------------- SUBMIT ---------------- */

  async function submitRequests() {
    setLoading(true)
    setNotice(null)

    const fail = (text: string) => {
      setNotice({ type: 'error', text })
      setLoading(false)
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return fail('Not logged in')

    if (!characterName.trim() || !playerClass) {
      return fail('Fill in character name and class')
    }

    const discordName =
      user.user_metadata?.preferred_username ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      'Unknown'

    const rows: Record<string, unknown>[] = []

    for (const raid of raids) {
      for (const item of raid.items) {
        const name = item.item.trim()

        if (!name || !item.slot) continue

        if (!isAdmin && item.priority === 'HR') {
          return fail('Only admins may use HR')
        }

        const normalizedPriority = item.priority
          .replace('-OS', '')
          .replace('-MS', '')
          .replace('-SR', '')

        rows.push({
          user_id: user.id,
          discord_name: discordName,

          character_name: characterName.trim(),
          class: playerClass,
          raid: raid.raid,
          item_name: name,
          item_id: item.itemId,
          slot: item.slot,

          priority: normalizedPriority,

          status: 'pending',
          approved: false,

          user_note: item.note || null,
          admin_note: null,
          reviewed_by: null,
          locked: false,
        })
      }
    }

    if (!rows.length) return fail('Add at least one item and choose its slot')

    const { error } = await supabase.from('loot_requests').insert(rows)

    if (error) {
      console.error(error)
      return fail(error.message)
    }

    setNotice({ type: 'success', text: 'Priorities submitted for review.' })
    setLoading(false)
  }

  /* ---------------- UI ---------------- */

  return (
    <section className="surface p-6 sm:p-8">
      <form
        className="space-y-6"
        onSubmit={e => {
          e.preventDefault()
          submitRequests()
        }}
      >
        {/* Character */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="character">
              Character name
            </label>
            <input
              id="character"
              placeholder="e.g. Maximus"
              value={characterName}
              onChange={e => setCharacterName(e.target.value)}
              className="field"
            />
          </div>

          <div>
            <label className="label" htmlFor="class">
              Class
            </label>
            <select
              id="class"
              value={playerClass}
              onChange={e => setPlayerClass(e.target.value)}
              className="field"
            >
              <option value="">Select class</option>
              {CLASSES.map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Multi raid */}
        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="check"
              checked={multiRaid}
              onChange={toggleMultiRaid}
            />
            Enable multi-raid
          </label>

          {multiRaid && raids.length < 8 && (
            <button type="button" onClick={addRaid} className="btn-link">
              + Add raid
            </button>
          )}
        </div>

        <div className="divider" />

        {/* Raid blocks */}
        <div className="space-y-5">
          {raids.map((raidBlock, raidIndex) => (
            <div key={raidIndex} className="inset p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <select
                  value={raidBlock.raid}
                  onChange={e => updateRaid(raidIndex, e.target.value)}
                  className="field field-sm font-display !w-auto min-w-[14rem] text-[0.95rem] font-semibold"
                  aria-label="Raid"
                >
                  {RAIDS.map(r => (
                    <option key={r}>{r}</option>
                  ))}
                </select>

                {multiRaid && raids.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRaid(raidIndex)}
                    className="btn btn-tint tint-bad btn-sm"
                  >
                    Remove raid
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {raidBlock.items.map((row, itemIndex) => (
                  <div
                    key={itemIndex}
                    className="space-y-2 border-l-2 border-[var(--line-strong)] pl-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_170px_140px_auto]">
                      <ItemSearchInput
                        value={row.item}
                        onChange={(v, id) =>
                          patchItem(raidIndex, itemIndex, {
                            item: v,
                            itemId: id,
                          })
                        }
                      />

                      <select
                        value={row.slot}
                        onChange={e =>
                          patchItem(raidIndex, itemIndex, {
                            slot: e.target.value,
                          })
                        }
                        aria-label="Slot"
                        className="field"
                      >
                        <option value="">Slot</option>
                        {SLOTS.map(s => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>

                      <select
                        value={row.priority}
                        onChange={e =>
                          patchItem(raidIndex, itemIndex, {
                            priority: e.target.value as FormPriority,
                          })
                        }
                        aria-label="Priority"
                        className="field"
                      >
                        <option>Low-OS</option>
                        <option>Medium-MS</option>
                        <option>High-SR</option>
                        {isAdmin && <option>HR</option>}
                      </select>

                      <button
                        type="button"
                        onClick={() => removeItem(raidIndex, itemIndex)}
                        aria-label="Remove item"
                        className="btn btn-ghost px-2.5 text-[var(--muted)] hover:text-[var(--bad)]"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <textarea
                      value={row.note}
                      onChange={e =>
                        patchItem(raidIndex, itemIndex, {
                          note: e.target.value,
                        })
                      }
                      placeholder="Comment (optional)"
                      className="field field-sm"
                      rows={2}
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addItem(raidIndex)}
                  className="btn-link inline-flex items-center gap-1"
                >
                  <Plus size={14} /> Add item
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Feedback */}
        {notice && (
          <div
            role="status"
            className="inset px-4 py-3 text-sm"
            style={{
              color: notice.type === 'success' ? 'var(--ok)' : 'var(--bad)',
              borderColor:
                notice.type === 'success'
                  ? 'color-mix(in srgb, var(--ok) 35%, transparent)'
                  : 'color-mix(in srgb, var(--bad) 35%, transparent)',
            }}
          >
            {notice.text}{' '}
            {notice.type === 'success' && (
              <Link href="/myprio" className="underline underline-offset-2">
                View my priorities
              </Link>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary w-full py-3 text-[0.95rem]"
        >
          {loading ? 'Submitting…' : 'Submit priorities'}
        </button>
      </form>
    </section>
  )
}
