import type { ReactNode } from 'react';
export function PackingList({ items, className = '' }: {
    items: ReactNode[];
    className?: string;
}) {
    return (<ul className={`packing ${className}`}>
      {items.map((item, i) => (<li key={i}>
          <svg className="packing__tick" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="1" y="1" width="14" height="14"/>
            <path d="M4 8.4 6.8 11 12.2 5"/>
          </svg>
          <span>{item}</span>
        </li>))}
    </ul>);
}
