import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * A client-side page change is silent by default: focus stays on the link that was used and screen readers
 * hear nothing. This moves focus to the new page and says its title.
 */
export default function RouteAnnouncer() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    document.getElementById('main')?.focus({ preventScroll: true })
    // each page sets its title in its own effect, so read it a moment later
    const timer = window.setTimeout(() => setMessage(document.title), 100)
    return () => window.clearTimeout(timer)
  }, [pathname])
  return <p className="visually-hidden" role="status">{message}</p>
}
