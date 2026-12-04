import type { ReactNode } from 'react'

/**
 * What's in a box, written the way a packing slip is: each line ticked off as it went in. The ticks are drawn,
 * not form checkboxes, and hidden from screen readers; the list reads as a plain list.
 */
export function PackingList({ items, className = '' }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={`packing ${className}`}>
      {items.map((item, i) => (
        <li key={i}>
          <svg className="packing__tick" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="1" y="1" width="14" height="14" />
            <path d="M4 8.4 6.8 11 12.2 5" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}
