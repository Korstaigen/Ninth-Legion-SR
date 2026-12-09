'use client'

import { useEffect } from 'react'
import { createClient } from '@/supabase/client'
import Logo from '@/components/Logo'
import { GUILD } from '@/lib/config'

export default function LoginPage() {
  useEffect(() => {
    const supabase = createClient()

    supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: {
        redirectTo: 'https://thirtyseven-s-project1.vercel.app/auth/callback',
      },
    })
  }, [])

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo className="h-24 w-24 text-white" />
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-[0.14em] text-white uppercase">
          {GUILD.name}
        </h1>
        <p className="muted mt-2 text-sm">Redirecting to Discord…</p>
      </div>
    </main>
  )
}
