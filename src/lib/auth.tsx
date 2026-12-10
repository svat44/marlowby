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
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [user, setUser] = useState<ApiUser | null>(null)

  useEffect(() => {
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
  }, [])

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

  const signOut = useCallback(async () => {
    try {
      await api.logout()
    } catch (e) {
      // a 401 means the session was already gone; any other failure leaves the cookie alive, so stay signed in
      if (!(e instanceof ApiError && e.status === 401)) return false
    }
    setUser(null)
    return true
  }, [])

  const value = useMemo(() => ({ status, user, signIn, register, signOut, setUser }), [status, user, signIn, register, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
