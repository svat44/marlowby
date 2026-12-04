import { useEffect } from 'react'

const PULL = 4 // the most a button moves toward the pointer, in px

/**
 * The two pointer touches every page shares, run once from App:
 * - lamp light: the pointer position goes to --lamp-x / --lamp-y, and the ink sections paint a faint warm pool there (global.css);
 * - button pull: a primary button under the pointer leans up to 4px toward it.
 * Only with a fine pointer and motion allowed. Neither carries meaning, so nothing is lost without them.
 */
export default function PointerFx() {
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    let frame = 0
    let x = 0
    let y = 0
    let target: EventTarget | null = null
    let pulled: HTMLElement | null = null

    const release = () => {
      if (pulled) pulled.style.translate = ''
      pulled = null
    }

    const paint = () => {
      frame = 0
      root.style.setProperty('--lamp-x', `${x}px`)
      root.style.setProperty('--lamp-y', `${y}px`)

      const btn = target instanceof Element ? target.closest<HTMLElement>('.btn--primary') : null
      if (btn !== pulled) release()
      if (!btn || (btn as HTMLButtonElement).disabled) return
      const r = btn.getBoundingClientRect()
      const dx = ((x - (r.left + r.width / 2)) / (r.width / 2)) * PULL
      const dy = ((y - (r.top + r.height / 2)) / (r.height / 2)) * PULL * 0.6
      btn.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`
      pulled = btn
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      x = e.clientX
      y = e.clientY
      target = e.target
      if (!frame) frame = requestAnimationFrame(paint)
    }

    const onLeave = () => {
      release()
      root.style.removeProperty('--lamp-x')
      root.style.removeProperty('--lamp-y')
    }

    const start = () => {
      root.classList.add('has-lamp')
      window.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerleave', onLeave)
    }

    const stop = () => {
      root.classList.remove('has-lamp')
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(frame)
      frame = 0
      onLeave()
    }

    const sync = () => (fine.matches && !calm.matches ? start() : stop())
    sync()
    fine.addEventListener('change', sync)
    calm.addEventListener('change', sync)
    return () => {
      fine.removeEventListener('change', sync)
      calm.removeEventListener('change', sync)
      stop()
    }
  }, [])

  return null
}
