import { useEffect, type CSSProperties } from 'react'
import { useLocation } from 'react-router-dom'
import '../styles/interactions.css'

const entrances = '.plans__label,.past__card,.city-discoveries h2,.experience-editorial__finale h2,.page__h2,.auth__title,.city-editorial__header h1'
const tiltCards = '.plans__label,.past__card,.stamp,.pstamp,.badge'

export function MarlowbyMotion() {
  const { pathname } = useLocation()
  useEffect(() => {
    const root = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const quiet = () => reduced.matches || root.classList.contains('dash-reduced') || root.dataset.motionInput === 'keyboard'
    const ease = getComputedStyle(root).getPropertyValue('--ease-out').trim()
    const running = new Map<Element, Animation>()
    const play = (el: Element, frames: Keyframe[], duration = 220) => {
      if (quiet()) return
      running.get(el)?.cancel()
      const animation = el.animate(frames, { duration, easing: ease })
      running.set(el, animation)
      animation.onfinish = () => { if (running.get(el) === animation) running.delete(el) }
    }
    const seen = new WeakSet<Element>()
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return
        observer.unobserve(target)
        play(target, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], 500)
      })
    }, { threshold: 0.15 })
    const scan = (node: Element) => {
      const targets = [...node.querySelectorAll(entrances), ...(node.matches(entrances) ? [node] : [])]
      targets.forEach(el => { if (!seen.has(el)) { seen.add(el); observer.observe(el) } })
    }
    scan(document.body)
    const changes = new MutationObserver(records => {
      records.forEach(record => {
        if (record.type === 'childList') record.addedNodes.forEach(node => { if (node instanceof Element) scan(node) })
        else if (record.target instanceof HTMLElement && record.target.getAttribute('aria-invalid') === 'true') {
          play(record.target, [{ translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '0 0' }])
        }
      })
    })
    changes.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-invalid'] })
    let card: HTMLElement | null = null
    let frame = 0
    const reset = () => {
      cancelAnimationFrame(frame)
      if (card) card.style.removeProperty('transform')
      card = null
    }
    const keyboard = () => {
      root.dataset.motionInput = 'keyboard'
      reset()
      running.forEach(animation => animation.cancel())
      running.clear()
    }
    const pointer = () => { root.dataset.motionInput = 'pointer' }
    const move = (event: PointerEvent) => {
      if (!fine.matches || quiet() || root.classList.contains('dash-theme')) { reset(); return }
      const next = (event.target as Element).closest<HTMLElement>(tiltCards)
      if (next !== card) { reset(); card = next }
      if (!card) return
      const target = card, rect = target.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
      const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1))
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { target.style.transform = `perspective(900px) rotateX(${-y * 3}deg) rotateY(${x * 3}deg)` })
    }
    document.addEventListener('keydown', keyboard, true)
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', reset)
    window.addEventListener('blur', reset)
    reduced.addEventListener('change', keyboard)
    return () => {
      observer.disconnect(); changes.disconnect(); reset()
      running.forEach(animation => animation.cancel())
      document.removeEventListener('keydown', keyboard, true)
      document.removeEventListener('pointerdown', pointer, true)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', reset)
      window.removeEventListener('blur', reset)
      reduced.removeEventListener('change', keyboard)
    }
  }, [pathname])
  return null
}

export function BoxConfetti() {
  return <div className="box-confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--piece-x': `${Math.cos(i * 2.4) * 155}px`, '--piece-y': `${-70 - (i % 5) * 24}px`, '--piece-turn': `${i % 2 ? 180 : -150}deg`, '--piece-delay': `${i % 3 * 40}ms` } as CSSProperties}/>)}</div>
}

export function BoxSkeleton() {
  return <div className="box-skeleton" role="status" aria-label="Loading your boxes" aria-busy="true"><span className="visually-hidden">Loading your boxes…</span><div className="box-skeleton__heading" aria-hidden="true"/><div className="box-skeleton__hero" aria-hidden="true"/><div className="box-skeleton__cards" aria-hidden="true"><i/><i/><i/></div></div>
}
