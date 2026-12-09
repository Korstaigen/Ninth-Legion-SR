'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import {
  ClipboardList,
  Home,
  ListChecks,
  ScrollText,
  Shield,
  Users,
} from 'lucide-react'
import { createClient } from '@/supabase/client'
import { GUILD } from '@/lib/config'
import Logo from './Logo'
import LootRulesModal from './LootRulesModal'
import AdminAccessModal from './AdminAccessModal'

const NAV = [
  { href: '/', label: 'Submit', icon: Home },
  { href: '/prio', label: 'Raid Priorities', icon: ClipboardList },
  { href: '/myprio', label: 'My Priorities', icon: ListChecks },
]

export default function AppHeader() {
  const supabase = createClient()
  const pathname = usePathname()

  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [showRules, setShowRules] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)

  useEffect(() => {
    async function loadUser() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) return

      setUser(data.user)

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', data.user.id)
        .single()

      setIsAdmin(!!profile?.is_admin)
    }

    loadUser()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const rawName: string = user?.user_metadata?.name || 'User'
  const name = rawName.split('#')[0]
  const avatar: string | undefined = user?.user_metadata?.avatar_url

  const links = isAdmin
    ? [...NAV, { href: '/profiles', label: 'Profiles', icon: Users }]
    : NAV

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[#060b1a]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3">
            <Logo className="h-9 w-9 text-white" />
            <div className="leading-none">
              <div className="font-display text-lg font-semibold tracking-[0.12em] text-white uppercase">
                {GUILD.name}
              </div>
              <div className="mt-1 text-[0.62rem] tracking-[0.22em] text-[var(--muted)] uppercase">
                {GUILD.tagline}
              </div>
            </div>
          </Link>

          {user && (
            <>
              {/* Nav */}
              <nav className="order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto md:order-none md:mx-0 md:w-auto md:flex-1">
                {links.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="nav-link"
                    data-active={pathname === href}
                  >
                    <Icon size={15} />
                    {label}
                  </Link>
                ))}

                <button
                  type="button"
                  onClick={() => setShowRules(true)}
                  className="nav-link"
                >
                  <ScrollText size={15} />
                  Loot System
                </button>
              </nav>

              {/* User */}
              <div className="ml-auto flex items-center gap-3">
                {!isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowAdmin(true)}
                    className="btn btn-ghost btn-sm"
                  >
                    <Shield size={13} />
                    Admin access
                  </button>
                )}

                <div className="flex items-center gap-2.5">
                  {avatar && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatar}
                      alt=""
                      className="h-9 w-9 rounded-full ring-1 ring-[var(--line-strong)]"
                    />
                  )}
                  <div className="hidden leading-tight sm:block">
                    <div className="text-sm font-semibold text-white">
                      {name}
                    </div>
                    <div
                      className="text-[0.7rem]"
                      style={{
                        color: isAdmin ? 'var(--lock)' : 'var(--muted)',
                      }}
                    >
                      {isAdmin ? 'Admin' : 'Member'}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {showRules && <LootRulesModal onClose={() => setShowRules(false)} />}
      {showAdmin && <AdminAccessModal onClose={() => setShowAdmin(false)} />}
    </>
  )
}
