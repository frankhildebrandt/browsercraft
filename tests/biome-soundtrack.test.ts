import { afterEach, expect, test, vi } from 'vitest'
import { BiomeSoundtrack } from '../src/game/sound/biome-soundtrack'

const root = 'https://watchyt.example/wuerfelwild/api/soundtrack/'
const first = '01-0123456789abcdef', second = '02-fedcba9876543210'

class Media extends EventTarget {
  private source = ''
  crossOrigin: string | null = null
  paused = true
  get src() { return this.source }
  set src(value: string) {
    this.source = value
    this.paused = true
  }
  hasAttribute() { return Boolean(this.src) }
  removeAttribute() { this.src = '' }
  load() { this.paused = true }
  pause() { this.paused = true }
  async play() { this.paused = false }
}

function setup(staticBase?: string) {
  const media = new Media()
  return { media, player: new BiomeSoundtrack(media as unknown as HTMLAudioElement, new URL(root), staticBase) }
}

function catalog(...ids: string[]) { return Response.json({ tracks: ids.map(id => ({ id })) }) }

afterEach(() => vi.unstubAllGlobals())

test('plays the event slot once and leaves a pause before accepting another event', async () => {
  const request = vi.fn().mockResolvedValue(catalog(first, second))
  vi.stubGlobal('fetch', request)
  const { media, player } = setup()
  player.select('alpen', 'arrival')
  player.select('alpen', 'dawn')
  await vi.waitFor(() => expect(media.src).toBe(root + 'alpen/' + second + '.mp3'))
  expect(media.paused).toBe(false)
  expect(media.crossOrigin).toBeNull()
  expect(request.mock.calls[0][0].href).toBe(root + 'alpen')
  media.dispatchEvent(new Event('ended'))
  player.select('alpen', 'dawn')
  expect(media.paused).toBe(true)
  expect(media.src).toBe('')
  expect(request).toHaveBeenCalledTimes(1)
})

test('plays a track from a static catalog at the pinned revision with anonymous CORS', async () => {
  const base = 'https://raw.githubusercontent.com/example/music/1234567890'
  const request = vi.fn().mockResolvedValue(Response.json([{ id: first }, { id: second }]))
  vi.stubGlobal('fetch', request)
  const { media, player } = setup(base)
  player.select('alpen', 'arrival')
  expect(media.crossOrigin).toBe('anonymous')
  expect(request.mock.calls[0][0].href).toBe(base + '/alpen/catalog.json')
  await vi.waitFor(() => expect(media.src).toBe(base + '/alpen/' + second + '.mp3'))
  expect(media.paused).toBe(false)
})

test('a catalog from an island already left cannot change the active biome stream', async () => {
  let finishOld!: (response: Response) => void
  const request = vi.fn()
    .mockReturnValueOnce(new Promise<Response>(resolve => { finishOld = resolve }))
    .mockResolvedValueOnce(catalog(second))
  vi.stubGlobal('fetch', request)
  const { media, player } = setup()
  player.select('alpen', 'dawn')
  player.select('temperate', 'arrival')
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  finishOld(catalog(first))
  await vi.waitFor(() => expect(media.src).toBe(`${root}temperate/${second}.mp3`))
})
