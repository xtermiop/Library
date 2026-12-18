import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, initStorage } from './db'
import { reportError, startLifecycleSaving } from './autosave'
import { SaveNotice } from './components/Dialog'
import Shelf from './screens/Shelf'
import NewBook from './screens/NewBook'
import Opening from './screens/Opening'
import Write from './screens/Write'
import Settings from './screens/Settings'

const THEME_META_COLOR = { light: '#F3EDE3', dark: '#1A1612' }

// Tiny state router: shelf -> new -> opening -> write <-> settings
export default function App() {
  const [route, setRoute] = useState({ name: 'shelf' })
  const [ready, setReady] = useState(false)
  const settings = useLiveQuery(() => db.settings.get('main'), [])
  const themePref = settings?.theme === 'light' || settings?.theme === 'dark' ? settings.theme : 'system'

  useEffect(() => {
    initStorage().catch(reportError).finally(() => setReady(true))
    return startLifecycleSaving()
  }, [])

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved = themePref === 'system' ? (mq?.matches ? 'dark' : 'light') : themePref
      document.documentElement.dataset.theme = resolved
      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', THEME_META_COLOR[resolved])
    }
    apply()
    if (themePref !== 'system' || !mq) return
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [themePref])

  if (!ready) return null

  const go = (name, extra = {}) => setRoute({ name, ...extra })

  return (
    <>
      <SaveNotice />
      {route.name === 'shelf' && (
        <Shelf onNew={() => go('new')} onOpen={(bookId) => go('opening', { bookId })} />
      )}
      {route.name === 'new' && (
        <NewBook onCancel={() => go('shelf')} onCreated={(bookId) => go('opening', { bookId })} />
      )}
      {route.name === 'opening' && (
        <Opening
          key={route.bookId}
          bookId={route.bookId}
          onDone={() => go('write', { bookId: route.bookId })}
          onSettings={() => go('settings', { bookId: route.bookId })}
          onShelf={() => go('shelf')}
        />
      )}
      {route.name === 'write' && (
        <Write
          key={route.bookId}
          bookId={route.bookId}
          onShelf={() => go('shelf')}
          onSettings={() => go('settings', { bookId: route.bookId })}
        />
      )}
      {route.name === 'settings' && (
        <Settings
          bookId={route.bookId}
          onBack={() => go('write', { bookId: route.bookId })}
          onDeleted={() => go('shelf')}
          onDuplicated={() => go('shelf')}
        />
      )}
    </>
  )
}
