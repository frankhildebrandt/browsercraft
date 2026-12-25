import { afterEach, expect, test, vi } from 'vitest'
import { SampleBank } from '../src/game/sound/sample-bank'
import { SampleFiles } from '../src/game/sound/sample-files'
import { sampleUrl } from '../src/game/sound/samples'

afterEach(() => vi.unstubAllGlobals())

test('audio bytes can be prefetched before activation and decoded once on demand', async () => {
  const idle: (() => void)[] = []
  vi.stubGlobal('requestIdleCallback', (run: () => void) => idle.push(run))
  const files = new SampleFiles('')
  const bytes = new Uint8Array([1, 2, 3]).buffer
  const read = vi.spyOn(files, 'read').mockResolvedValue(bytes)
  const bank = new SampleBank(files)
  const buffer = { duration: .1 } as AudioBuffer
  const decodeAudioData = vi.fn().mockResolvedValue(buffer)
  bank.preload(true)
  idle.shift()!()
  await vi.waitFor(() => expect(idle).toHaveLength(1))
  expect(read).toHaveBeenCalledExactlyOnceWith('menu')
  expect(decodeAudioData).not.toHaveBeenCalled()
  bank.activate({ decodeAudioData } as unknown as AudioContext)
  idle.shift()!()
  const a = bank.load('menu'), b = bank.load('menu')
  expect(a).toBe(b)
  expect(await a).toBe(buffer)
  expect(decodeAudioData).toHaveBeenCalledExactlyOnceWith(bytes)
  expect(read).toHaveBeenCalledTimes(1)
  bank.preload(false)
  await vi.waitFor(() => expect(idle).toHaveLength(1))
  idle.shift()!()
  expect(read).toHaveBeenCalledTimes(1)
  expect(idle).toHaveLength(0)
})

test('on-demand audio decodes run in sequence and a failed decode cools down', async () => {
  const files = new SampleFiles('')
  const read = vi.spyOn(files, 'read').mockImplementation(async () => new ArrayBuffer(1))
  let rejectFirst!: (reason: Error) => void
  const first = new Promise<AudioBuffer>((_, reject) => { rejectFirst = reject })
  const second = { duration: .3 } as AudioBuffer
  const decodeAudioData = vi.fn().mockReturnValueOnce(first).mockResolvedValue(second)
  const bank = new SampleBank(files)
  bank.activate({ decodeAudioData } as unknown as AudioContext)
  const menu = bank.load('menu'), wind = bank.load('wind')
  await vi.waitFor(() => expect(decodeAudioData).toHaveBeenCalledTimes(1))
  rejectFirst(new Error('unreadable audio'))
  expect(await menu).toBeUndefined()
  expect(await wind).toBe(second)
  expect(await bank.load('menu')).toBeUndefined()
  expect(read).toHaveBeenCalledTimes(2)
  expect(decodeAudioData).toHaveBeenCalledTimes(2)
})

test('versioned audio bytes survive a new sample bank and a blocked cache falls back to HTTP', async () => {
  const stored = new Map<string, Response>()
  const open = vi.fn().mockResolvedValue({ match: async (url: string) => stored.get(url)?.clone(),
    put: async (url: string, response: Response) => { stored.set(url, response) } })
  const fetch = vi.fn().mockImplementation(async () => new Response(new Uint8Array([17, 21]), {
    headers: { 'content-type': 'audio/mpeg' },
  }))
  vi.stubGlobal('caches', { open, keys: async () => [] })
  vi.stubGlobal('fetch', fetch)
  const version = 'assets/media-test/'
  for (let page = 0; page < 2; page++) {
    const bytes = await new SampleFiles(version).read('menu')
    expect(new Uint8Array(bytes!)).toEqual(new Uint8Array([17, 21]))
  }
  expect(open).toHaveBeenCalledWith(`wuerfelwild-audio:${version}`)
  expect(fetch).toHaveBeenCalledExactlyOnceWith(sampleUrl('menu'), { cache: 'force-cache' })
  open.mockRejectedValue(new Error('storage disabled'))
  expect(await new SampleFiles(version).read('wind')).toBeDefined()
  expect(fetch).toHaveBeenLastCalledWith(sampleUrl('wind'), { cache: 'force-cache' })
})

test('late foley never echoes a hit and the next hit shares its position and pitch with the recording', async () => {
  const bank = new SampleBank()
  const body = { duration: .2 } as AudioBuffer, recording = { duration: .3 } as AudioBuffer, output = {} as AudioNode
  const get = vi.spyOn(bank, 'get').mockReturnValue(undefined)
  const load = vi.spyOn(bank, 'load').mockResolvedValue(recording)
  const play = vi.spyOn(bank, 'play').mockImplementation(() => {})
  const mix = { gain: .6, rate: .94, pan: -.5, cutoff: 500 }

  bank.layered(body, output, mix, 'blade')
  await Promise.resolve()
  expect(load).toHaveBeenCalledWith('blade')
  expect(play).toHaveBeenCalledExactlyOnceWith(body, output, mix)

  get.mockReturnValue(recording)
  play.mockClear()
  bank.layered(body, output, mix, 'blade')
  expect(play.mock.calls.map(([buffer]) => buffer)).toEqual([body, recording])
  for (const [, destination, layer] of play.mock.calls) {
    expect(destination).toBe(output)
    expect(layer).toEqual({ ...mix, gain: expect.any(Number) })
    expect(layer.gain).toBeGreaterThan(0)
    expect(layer.gain).toBeLessThan(mix.gain)
  }
})

test.each(['wolf', 'boar', 'bear', 'giant'] as const)('alternate both %s calls as they become available', async voice => {
  const files = new SampleFiles('')
  vi.spyOn(files, 'read').mockResolvedValue(new ArrayBuffer(1))
  const bank = new SampleBank(files)
  const decodeAudioData = vi.fn(async () => ({} as AudioBuffer))
  bank.activate({ decodeAudioData } as unknown as AudioContext)

  expect(bank.creature(voice)).toBeUndefined()
  const first = await bank.load(`${voice}-a`)
  expect(bank.creature(voice)).toBe(first)
  const second = await bank.load(`${voice}-b`)
  expect(new Set([bank.creature(voice), bank.creature(voice)])).toEqual(new Set([first, second]))
  expect(decodeAudioData).toHaveBeenCalledTimes(2)
})
