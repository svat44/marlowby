/*
 * Starts the homepage's live-room thread (roomThread.tsx). Messages from the page that arrive while the room's
 * code is still loading are held, then passed on in order.
 *
 * In development, React's hot-reload helper expects a page `window` as it loads. It isn't part of the built
 * site, so in development only, it is lent a stand-in for the moment the room's code loads, then it is taken back.
 */
import type { ToRoom } from './roomMessages'

const scope = self as unknown as { window?: unknown; $RefreshReg$?: unknown; $RefreshSig$?: unknown }
const lend = import.meta.env.DEV && !('window' in scope)
if (lend) scope.window = self
// the helper's per-component bookkeeping; hot reload is not used in this thread, so these do nothing
if (import.meta.env.DEV) {
  scope.$RefreshReg$ ??= () => {}
  scope.$RefreshSig$ ??= () => (type: unknown) => type
}

const waiting: ToRoom[] = []
let handle: ((m: ToRoom) => void) | null = null
self.onmessage = (event: MessageEvent<ToRoom>) => (handle ? handle(event.data) : waiting.push(event.data))

import('./roomThread')
  .then((room) => {
    handle = room.handle
    waiting.splice(0).forEach(room.handle)
  })
  .catch((e) => postMessage({ type: 'error', message: String(e?.message ?? e) }))
  .finally(() => {
    if (lend) delete scope.window
  })
