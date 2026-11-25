import { afterEach, expect, test, vi } from 'vitest'
import { BiomeSoundtrack } from '../src/game/sound/biome-soundtrack'

const root = 'https://watchyt.example/wuerfelwild/api/soundtrack/'
const first = '01-0123456789abcdef', second = '02-fedcba9876543210'

class Media extends EventTarget {
  private source = ''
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

function setup() {
  const media = new Media()
  return { media, player: new BiomeSoundtrack(media as unknown as HTMLAudioElement, new URL(root)) }
}

function catalog(...ids: string[]) { return Response.json({ tracks: ids.map(id => ({ id })) }) }

afterEach(() => vi.unstubAllGlobals())

test('plays a different track on completion and resumes the same stream after pause', async () => {
  const request = vi.fn().mockResolvedValue(catalog(first, second))
  vi.stubGlobal('fetch', request)
  const { media, player } = setup()
  player.select('alpen')
  player.select('alpen')
  await vi.waitFor(() => expect(media.paused).toBe(false))
  expect(request).toHaveBeenCalledTimes(1)
  expect(request.mock.calls[0][0].href).toBe(root + 'alpen')
  const previous = media.src
  expect(previous).toMatch(/\/alpen\/0[12]-[a-f0-9]{16}\.mp3$/)
  player.pause()
  expect(media.paused).toBe(true)
  player.select('alpen')
  expect(media.paused).toBe(false)
  expect(media.src).toBe(previous)
  media.dispatchEvent(new Event('ended'))
  expect(media.src).not.toBe(previous)
  expect(request).toHaveBeenCalledTimes(1)
})

test('a catalog from an island already left cannot change the active biome stream', async () => {
  let finishOld!: (response: Response) => void
  const request = vi.fn()
    .mockReturnValueOnce(new Promise<Response>(resolve => { finishOld = resolve }))
    .mockResolvedValueOnce(catalog(second))
  vi.stubGlobal('fetch', request)
  const { media, player } = setup()
  player.select('alpen')
  player.select('temperate')
  expect(request.mock.calls[0][1].signal.aborted).toBe(true)
  finishOld(catalog(first))
  await vi.waitFor(() => expect(media.src).toBe(`${root}temperate/${second}.mp3`))
})
