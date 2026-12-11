import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, ApiError, type ApiUser, type Dashboard as ApiDashboard } from '../../lib/api'
import { GUIDES, type Guide } from './guides'
import { award, getStore, update, useStore } from './store'

/**
 * Which cities an account has opened, and its box missions.
 * Real accounts use the demo API (codes are checked and stored on the server). The local demo explorer,
 * who signed in without a server, keeps the same thing in this browser and accepts the sample codes.
 */

export type Mission = { id: number; title: string; detail: string; done: boolean }
export type CityState = { guide: Guide; owned: boolean; openedAt: number | null; missions: Mission[] }
export type Claimed = { city: CityState; xp: number }

type Coll = {
  mode: 'server' | 'local'
  status: 'loading' | 'ready' | 'error'
  error: string
  cities: CityState[]
  ownedCount: number
  city: (slug: string | undefined) => CityState | undefined
  claim: (code: string) => Promise<Claimed>
  setMission: (slug: string, id: number, done: boolean) => Promise<void>
  retry: () => void
}

/** The same four missions the demo API seeds for every city. */
const LOCAL_MISSIONS = [
  { id: 1, title: 'Open the box together', detail: 'Unpack it slowly and read the city card before you touch anything else.' },
  { id: 2, title: 'Taste one thing', detail: 'Pick one food or drink item from the box and try it. Where do you think it comes from?' },
  { id: 3, title: 'Find it on a map', detail: 'Look up the city’s neighborhoods and locate where one item in the box was made.' },
  { id: 4, title: 'Share a piece', detail: 'Give one item to someone and tell them what city it came from.' },
]

export const UNLOCK_XP = 150
export const MISSION_XP = 40

/** "chicago demo" → "CHICAGO-DEMO": spaces become dashes, letters are capitals. */
export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, '-')

const Ctx = createContext<Coll | null>(null)
export function useCollection() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCollection must be used inside <CollectionProvider>')
  return c
}

export function CollectionProvider({ user, children }: { user: ApiUser; children: ReactNode }) {
  const mode: Coll['mode'] = user.id === 0 ? 'local' : 'server'
  const store = useStore()
  const [server, setServer] = useState<ApiDashboard | null>(null)
  const [status, setStatus] = useState<Coll['status']>(mode === 'local' ? 'ready' : 'loading')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const serverRef = useRef(server)
  serverRef.current = server

  useEffect(() => {
    if (mode === 'local') return
    let live = true
    setStatus('loading')
    api
      .dashboard()
      .then((d) => {
        if (!live) return
        setServer(d)
        setStatus('ready')
      })
      .catch((e) => {
        if (!live) return
        setError(e instanceof ApiError ? e.message : 'Your cities could not be loaded.')
        setStatus('error')
      })
    return () => {
      live = false
    }
  }, [mode, attempt])

  const cities = useMemo<CityState[]>(() => {
    return GUIDES.map((guide) => {
      if (mode === 'local') {
        const openedAt = store.owned[guide.slug] ?? null
        const done = new Set(store.missions[guide.slug] ?? [])
        return { guide, owned: openedAt !== null, openedAt, missions: LOCAL_MISSIONS.map((m) => ({ ...m, done: done.has(m.id) })) }
      }
      const row = server?.cities.find((c) => c.slug === guide.slug)
      return {
        guide,
        owned: !!row,
        openedAt: row?.claimedAt ? Date.parse(row.claimedAt) : row ? Date.now() : null,
        missions: row ? row.challenges.map((c) => ({ id: c.id, title: c.title, detail: c.detail, done: c.done })) : [],
      }
    })
  }, [mode, server, store.owned, store.missions])

  const citiesRef = useRef(cities)
  citiesRef.current = cities

  const claim = useCallback(
    async (raw: string): Promise<Claimed> => {
      const code = normalizeCode(raw)
      if (!code) throw new Error('Enter the code from your box card.')
      let slug: string | undefined
      if (mode === 'local') {
        slug = GUIDES.find((g) => `${g.slug.toUpperCase()}-DEMO` === code)?.slug
        if (!slug) throw new Error('That code isn’t valid. Check the card under the lid and try again.')
        if (getStore().owned[slug]) throw new Error('You already have this city.')
        const s = slug
        update((d) => { d.owned[s] = Date.now() })
      } else {
        const before = new Set(serverRef.current?.cities.map((c) => c.slug) ?? [])
        let next: ApiDashboard
        try {
          next = await api.claim(code)
        } catch (e) {
          throw new Error(e instanceof ApiError ? e.message : 'That code could not be checked. Try again.')
        }
        setServer(next)
        slug = next.cities.find((c) => !before.has(c.slug))?.slug ?? next.cities[next.cities.length - 1]?.slug
      }
      const guide = GUIDES.find((g) => g.slug === slug)
      if (!guide) throw new Error('That code opened a city this app doesn’t know yet.')
      const xp = award(UNLOCK_XP, `Opened ${guide.name}`, `unlock:${guide.slug}`)
      const city = { guide, owned: true, openedAt: Date.now(), missions: [] }
      return { city, xp }
    },
    [mode],
  )

  const setMission = useCallback(
    async (slug: string, id: number, done: boolean) => {
      if (mode === 'local') {
        update((d) => {
          const list = new Set(d.missions[slug] ?? [])
          if (done) list.add(id)
          else list.delete(id)
          d.missions[slug] = [...list]
        })
        return
      }
      const prev = serverRef.current
      if (prev) {
        // show it straight away; the server answer replaces it
        setServer({ ...prev, cities: prev.cities.map((c) => (c.slug !== slug ? c : { ...c, challenges: c.challenges.map((ch) => (ch.id === id ? { ...ch, done } : ch)) })) })
      }
      try {
        setServer(await api.setProgress(id, done))
      } catch (e) {
        setServer(prev)
        throw new Error(e instanceof ApiError ? e.message : 'That change could not be saved.')
      }
    },
    [mode],
  )

  const value = useMemo<Coll>(
    () => ({
      mode,
      status,
      error,
      cities,
      ownedCount: cities.filter((c) => c.owned).length,
      city: (slug) => citiesRef.current.find((c) => c.guide.slug === slug),
      claim,
      setMission,
      retry: () => setAttempt((n) => n + 1),
    }),
    [mode, status, error, cities, claim, setMission],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** How much of a city has been explored, 0 to 1: missions, places, box items and quiz answers all count. */
export function explored(city: CityState, s: ReturnType<typeof getStore>) {
  if (!city.owned) return 0
  const g = city.guide
  const missions = city.missions.filter((m) => m.done).length
  const places = (s.visited[g.slug] ?? []).length
  const tried = (s.tried[g.slug] ?? []).length
  const quiz = s.quiz[g.slug] ?? 0
  const total = Math.max(1, city.missions.length || 4) + g.spots.length + g.products.length + g.quiz.length
  return Math.min(1, (missions + places + tried + quiz) / total)
}
