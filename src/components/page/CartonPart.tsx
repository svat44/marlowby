import { useId } from 'react'

/**
 * Two crops of one matched photograph, registered to the same 1280 × 680 plane.
 * The cap translates 480 source pixels down to seat on the base. Consumers move
 * the entire plane, never independently stretch or resize the lid.
 */
export function CartonPart({ part, className }: { part: 'base' | 'lid'; className?: string }) {
  const clip = useId().replace(/:/g, '')
  return <svg className={className} viewBox="0 560 1280 680" width="1280" height="680" aria-hidden="true" focusable="false">
    {part === 'lid' && <defs><clipPath id={clip}><rect width="1280" height="560" /></clipPath></defs>}
    <g transform={part === 'lid' ? 'translate(0 480)' : undefined} clipPath={part === 'lid' ? `url(#${clip})` : undefined}>
      <image href="/media/editorial/box-pair-v2.webp" width="1280" height="1280" />
    </g>
  </svg>
}
