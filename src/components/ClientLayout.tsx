'use client'

import { useEffect, useState } from 'react'
import AppHeader from './AppHeader'
import Logo from './Logo'
import LootRulesModal from './LootRulesModal'
import { GUILD } from '@/lib/config'

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    const accepted = localStorage.getItem('loot_rules_accepted')

    if (!accepted) {
      setShowModal(true)
    }
  }, [])

  function closeModal() {
    localStorage.setItem('loot_rules_accepted', 'true')
    setShowModal(false)
  }

  return (
    <>
      {/* Faint eagle watermark */}
      <Logo className="pointer-events-none fixed top-1/2 left-1/2 -z-0 h-[min(90vh,820px)] w-[min(90vh,820px)] -translate-x-1/2 -translate-y-1/2 text-white opacity-[0.025]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <AppHeader />

        <div className="flex-1">{children}</div>

        <footer className="py-6 text-center text-[0.7rem] tracking-[0.18em] text-[var(--faint)] uppercase select-none">
          {GUILD.name} · {GUILD.credit}
        </footer>
      </div>

      {showModal && <LootRulesModal onClose={closeModal} />}
    </>
  )
}
