import GuildForm from '@/components/GuildForm'
import HardReserves from '@/components/HardReserves'

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <div className="eyebrow mb-2">Loot Council</div>
        <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">
          Submit your priorities
        </h1>
        <p className="muted mt-2 max-w-2xl text-sm">
          Pick the items you want from each raid. Officers review every request
          before it reaches the priority list.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <GuildForm />

        <aside className="lg:sticky lg:top-24">
          <HardReserves />
        </aside>
      </div>
    </main>
  )
}
