'use client'

import { useState } from 'react'
import Modal from './Modal'
import { createClient } from '@/supabase/client'

export default function AdminAccessModal({
  onClose,
}: {
  onClose: () => void
}) {
  const supabase = createClient()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!password) return

    setBusy(true)
    setError(null)

    const { data, error } = await supabase.rpc('become_admin', {
      input_password: password,
    })

    if (error || !data) {
      setError('Invalid password')
      setBusy(false)
      return
    }

    // Other components read admin status on load, so reload to refresh them.
    window.location.reload()
  }

  return (
    <Modal title="Admin Access" onClose={onClose} maxWidth="max-w-sm">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="admin-password">
            Admin password
          </label>
          <input
            id="admin-password"
            type="password"
            autoFocus
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="field"
          />
        </div>

        {error && (
          <p className="text-sm" style={{ color: 'var(--bad)' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !password}
          className="btn btn-primary w-full"
        >
          {busy ? 'Checking\u2026' : 'Unlock'}
        </button>
      </form>
    </Modal>
  )
}
