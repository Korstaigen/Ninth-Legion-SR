'use client'

import Modal from './Modal'
import { LOOT_RULES, LOOT_RULES_GOAL } from '@/lib/config'

export default function LootRulesModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Loot System" onClose={onClose} maxWidth="max-w-xl">
      <ul className="space-y-3 text-sm leading-relaxed text-[var(--muted)]">
        {LOOT_RULES.map(rule => (
          <li key={rule} className="flex gap-3">
            <span
              aria-hidden
              className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]"
            />
            <span>{rule}</span>
          </li>
        ))}
      </ul>

      <div className="divider my-5" />

      <p className="font-display text-center text-base text-white">
        {LOOT_RULES_GOAL}
      </p>

      <div className="mt-6 flex justify-center">
        <button type="button" onClick={onClose} className="btn btn-primary px-8">
          Understood
        </button>
      </div>
    </Modal>
  )
}
