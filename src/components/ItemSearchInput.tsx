'use client'

import { useEffect, useRef, useState } from 'react'

type Suggestion = {
  id: number
  name: string
  quality: number
  icon: string | null
}

// poor, common, uncommon, rare, epic, legendary, artifact
const QUALITY_COLORS = [
  '#9d9d9d',
  '#ffffff',
  '#1eff00',
  '#4da3ff',
  '#c77dff',
  '#ff8000',
  '#e6cc80',
]

type Props = {
  value: string
  onChange: (value: string, id: number | null) => void
  placeholder?: string
}

export default function ItemSearchInput({
  value,
  onChange,
  placeholder = 'Item name',
}: Props) {
  const [results, setResults] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(-1)

  const boxRef = useRef<HTMLDivElement>(null)
  const skipNext = useRef(false)

  /* search as the player types (debounced) */
  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false
      return
    }

    const q = value.trim()
    if (q.length < 2) {
      setResults([])
      setOpen(false)
      return
    }

    const ctrl = new AbortController()

    const t = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/items/search?q=${encodeURIComponent(q)}`, {
          signal: ctrl.signal,
        })
        const data = await res.json()
        setResults(data.results ?? [])
        setActive(-1)
        setOpen(true)
        setLoading(false)
      } catch {
        // aborted, offline or not logged in: typing by hand still works
        if (!ctrl.signal.aborted) setLoading(false)
      }
    }, 250)

    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [value])

  /* close when clicking elsewhere */
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  function pick(s: Suggestion) {
    skipNext.current = true
    onChange(s.name, s.id)
    setOpen(false)
    setResults([])
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open || results.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive(a => (a + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(a => (a <= 0 ? results.length - 1 : a - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      pick(results[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <input
        value={value}
        onChange={e => onChange(e.target.value, null)}
        onFocus={() => results.length > 0 && setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label="Item"
        autoComplete="off"
        className="field"
      />

      {open && (
        <div className="surface thin-scroll absolute top-full right-0 left-0 z-30 mt-1 max-h-72 overflow-y-auto p-1 !bg-[#0d1730] shadow-xl">
          {results.length === 0 && !loading && (
            <div className="muted px-3 py-2 text-xs">
              No matches on Wowhead. You can still use the name you typed.
            </div>
          )}

          {results.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => pick(r)}
              onMouseEnter={() => setActive(i)}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm transition"
              style={{
                background: i === active ? 'rgba(157,184,255,0.14)' : undefined,
              }}
            >
              {r.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`https://wow.zamimg.com/images/wow/icons/small/${r.icon}.jpg`}
                  alt=""
                  width={20}
                  height={20}
                  className="rounded-sm"
                />
              ) : (
                <span className="h-5 w-5 rounded-sm bg-white/10" />
              )}
              <span
                className="truncate font-medium"
                style={{ color: QUALITY_COLORS[r.quality] ?? '#fff' }}
              >
                {r.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
