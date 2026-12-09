import { itemUrl } from '@/lib/wowhead'

type Props = {
  name: string
  id?: number | null
  className?: string
}

/** Item name that opens its Wowhead page in a new tab. */
export default function ItemLink({ name, id, className = '' }: Props) {
  return (
    <a
      href={itemUrl(name, id)}
      target="_blank"
      rel="noopener noreferrer"
      className={`font-semibold text-[var(--accent-strong)] underline-offset-2 hover:underline ${className}`}
    >
      {name}
    </a>
  )
}
