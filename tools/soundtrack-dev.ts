import type { Connect, Plugin } from 'vite'
import { isSoundtrackPath, serveSoundtrack } from '../server/soundtrack'
import { soundtrackObjects } from '../server/soundtrack-objects'

export function soundtrackDev(): Plugin {
  const install = ({ middlewares }: { middlewares: Connect.Server }) => {
    const store = soundtrackObjects(process.env)
    middlewares.use((request, response, next) => {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost')
      if (!isSoundtrackPath(pathname)) return next()
      void serveSoundtrack(store, pathname, request, response).catch(next)
    })
  }
  return {
    name: 'wuerfelwild-soundtrack',
    configureServer: install,
    configurePreviewServer: install,
  }
}
