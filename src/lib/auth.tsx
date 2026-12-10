import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, type ApiUser } from './api'

/** 'offline' means there is no API (static hosting, or the Flask server isn't running): the site falls back to its local demo. */
type Status = 'loading' | 'ready' | 'offline'

type AuthValue = {
  status: Status
  user: ApiUser | null
  signIn: (identifier: string, password: string, remember: boolean) => Promise<ApiUser>
  register: (username: string, email: string, password: string) => Promise<ApiUser>
  /** false when the server could not be reached, so the visitor is still signed in */
  signOut: () => Promise<boolean>
  setUser: (user: ApiUser | null) => void
  /** Demo sign-in: no server, no password check. Remembers a local explorer in localStorage. */
  demoSignIn: (email?: string) => ApiUser
}

const DEMO_KEY = 'marlowby:demo-user'

function readDemoUser(): ApiUser | null {
  try {
    const raw = window.localStorage.getItem(DEMO_KEY)
    return raw ? (JSON.parse(raw) as ApiUser) : null
  } catch {
    return null
  }
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const stored = useMemo(readDemoUser, [])
  const [status, setStatus] = useState<Status>(stored ? 'ready' : 'loading')
  const [user, setUser] = useState<ApiUser | null>(stored)

  useEffect(() => {
    if (stored) return // a local demo explorer is signed in: no server needed
    let live = true
    api
      .me()
      .then((r) => {
        if (!live) return
        setUser(r.user)
        setStatus('ready')
      })
      .catch((e) => live && setStatus(e instanceof ApiError && !e.offline ? 'ready' : 'offline'))
    return () => {
      live = false
    }
  }, [stored])

  useEffect(() => {
    const expired = () => setUser(null)
    window.addEventListener('marlowby:expired', expired)
    return () => window.removeEventListener('marlowby:expired', expired)
  }, [])

  const signIn = useCallback(async (identifier: string, password: string, remember: boolean) => {
    const { user } = await api.login({ identifier, password, remember })
    setUser(user)
    return user
  }, [])

  const register = useCallback(async (username: string, email: string, password: string) => {
    const { user } = await api.register({ username, email, password })
    setUser(user)
    return user
  }, [])

  const demoSignIn = useCallback((email?: string) => {
    const demo: ApiUser = { id: 0, username: 'explorer', email: email?.trim() || 'explorer@marlowby.demo', fullName: 'Explorer', status: 'active', planId: 'explorer' }
    try {
      window.localStorage.setItem(DEMO_KEY, JSON.stringify(demo))
    } catch {
      /* private mode: the session just lasts until reload */
    }
    setUser(demo)
    setStatus('ready')
    return demo
  }, [])

  const signOut = useCallback(async () => {
    if (readDemoUser()) {
      try {
        window.localStorage.removeItem(DEMO_KEY)
      } catch {
        /* ignore */
      }
      setUser(null)
      return true
    }
    try {
      await api.logout()
    } catch (e) {
      // a 401 means the session was already gone; any other failure leaves the cookie alive, so stay signed in
      if (!(e instanceof ApiError && e.status === 401)) return false
    }
    setUser(null)
    return true
  }, [])

  const value = useMemo(() => ({ status, user, signIn, register, signOut, setUser, demoSignIn }), [status, user, signIn, register, signOut, demoSignIn])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
