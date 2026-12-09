'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

type Props = {
  title: string
  onClose: () => void
  children: React.ReactNode
  maxWidth?: string
}

export default function Modal({
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#02050f]/80 p-4 backdrop-blur-sm"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`surface fade-up relative max-h-[88vh] w-full overflow-y-auto p-6 sm:p-8 ${maxWidth}`}
        style={{ background: 'var(--panel)' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 rounded-md p-1 text-[var(--muted)] transition hover:bg-white/5 hover:text-white"
        >
          <X size={18} />
        </button>

        <h2 className="font-display mb-5 text-2xl font-semibold text-white">
          {title}
        </h2>

        {children}
      </div>
    </div>
  )
}
