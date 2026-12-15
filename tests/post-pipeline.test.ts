import { Color, PerspectiveCamera, Scene, Vector3 } from 'three'
import type { Mesh, ShaderMaterial, WebGLRenderer, WebGLRenderTarget } from 'three'
import { expect, test, vi } from 'vitest'
import { readGraphics } from '../src/render/graphics-quality'
import { PostPipeline } from '../src/render/post/post-pipeline'

/** Observe actual pass order and render-target lifetimes without requiring a GPU. */
function pipeline() {
  const post = new PostPipeline()
  const camera = new PerspectiveCamera()
  const scene = new Scene()
  const draws: { name: string; target: WebGLRenderTarget | null }[] = []
  let target: WebGLRenderTarget | null = null
  const gl = {
    capabilities: { maxSamples: 4 }, info: { autoReset: true },
    setRenderTarget(output: WebGLRenderTarget | null) { target = output },
    render(quad: Mesh) { draws.push({ name: (quad.material as ShaderMaterial).name, target }) },
  } as unknown as WebGLRenderer
  function configure(settings: Parameters<typeof readGraphics>[0]) {
    post.configure(gl, readGraphics(settings), scene, camera, 1920, 1080)
  }
  function draw() {
    draws.length = 0
    post.begin(gl, camera, {
      sun: { color: new Color(), strength: 1, direction: new Vector3(0, 0, -1) },
      shadow: null, mist: 0, time: 1, wetness: 0, lens: { rain: 0, frost: 0, underwater: 0 },
    })
    post.endWorld(gl, camera)
    post.finish(gl)
    return draws
  }
  return { configure, draw }
}

test('MSAA repairs invalid pixels once, and again when screen lighting modifies the result', () => {
  const { configure, draw } = pipeline()
  const repairs = () => draw().filter(pass => pass.name === 'Browsercraft sanitize').length
  configure({ antialiasing: 'msaa4' })
  expect(repairs()).toBe(1)
  configure({ antialiasing: 'msaa4', contactShadows: 'on' })
  expect(repairs()).toBe(2)
  configure({ contactShadows: 'on' })
  expect(repairs()).toBe(1)
})

test('changing effects or returning to the canvas releases inactive history and lighting buffers', () => {
  const { configure, draw } = pipeline()
  const effects = { antialiasing: 'taa', screenReflections: 'on', lightShafts: 'on', indirectLight: 'on',
    volumetricLight: 'on', lensFlare: 'on' }
  configure(effects)
  const histories = new Set<WebGLRenderTarget>()
  const reduced = new Set<WebGLRenderTarget>()
  for (let frame = 0; frame < 2; frame++) {
    for (const { name, target } of draw()) {
      if (name === 'Browsercraft temporal antialiasing') histories.add(target!)
      if (target && target.width < 1920) reduced.add(target)
    }
  }
  expect(histories.size).toBe(2)
  expect(reduced.size).toBe(9) // Reflection, two shafts, bounce, haze and four flare buffers.
  const released = new Set<WebGLRenderTarget>()
  for (const target of [...histories, ...reduced]) target.addEventListener('dispose', () => released.add(target))
  configure({ antialiasing: 'taa' })
  expect(released).toEqual(reduced)
  configure({})
  expect(released).toEqual(new Set([...reduced, ...histories]))
  configure(effects)
  for (const target of histories) expect([target.width, target.height]).toEqual([1920, 1080])
  for (const target of reduced) expect([480, 960]).toContain(target.width)
})

test('switching to FXAA frees the two SMAA targets even if grading remains active', () => {
  vi.stubGlobal('Image', class {})
  try {
    const { configure, draw } = pipeline()
    configure({ antialiasing: 'smaa' })
    const targets = draw().map(pass => pass.target).filter(target => target?.texture.name.startsWith('SMAAPass.'))
    expect(targets.map(target => target?.width)).toEqual([1920, 1920])
    configure({ antialiasing: 'fxaa', contrast: 1.1 })
    expect(targets.map(target => target?.width)).toEqual([1, 1])
    expect(draw().some(pass => pass.name === 'Browsercraft FXAA')).toBe(true)
  } finally {
    vi.unstubAllGlobals()
  }
})
