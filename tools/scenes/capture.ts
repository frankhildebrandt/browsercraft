import { DefaultLoadingManager } from 'three'
import type { BuiltScene } from './scene'
import { SceneStage } from './stage'

export interface CaptureOptions { width: number; height: number; view?: string }

const SETTLE_TIMEOUT_MS = 20_000
let pending = 0
const { itemStart, itemEnd, itemError } = DefaultLoadingManager
DefaultLoadingManager.itemStart = url => { pending++; itemStart.call(DefaultLoadingManager, url) }
DefaultLoadingManager.itemEnd = url => { pending--; itemEnd.call(DefaultLoadingManager, url) }
DefaultLoadingManager.itemError = url => { itemError.call(DefaultLoadingManager, url) }

/** Wait until textures and models requested by the last frame have arrived, or give up after a while. */
async function settle() {
  const deadline = performance.now() + SETTLE_TIMEOUT_MS
  let quiet = 0
  while (quiet < 3 && performance.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 50))
    quiet = pending > 0 ? 0 : quiet + 1
  }
}

/** Capture every selected view of a scene as a PNG with the renderer statistics of that frame. */
export async function capture(built: BuiltScene, options: CaptureOptions) {
  const { views, report } = built
  if (options.view && !views.some(v => v.name === options.view)) {
    throw new Error(`Unbekannte Ansicht „${options.view}“. Verfügbar sind ${views.map(v => v.name).join(', ')}.`)
  }
  const stage = new SceneStage(built, options.width, options.height)
  const images = []
  for (const [index, view] of views.entries()) {
    if (options.view && view.name !== options.view) continue
    stage.prepare(view)
    const clock = stage.clock(view, index)
    let submerged = false
    stage.draw(view, view.eye, view.target, clock - .25)
    await settle()
    // Populate the shadow map before the mirror pass samples it.
    for (const frame of [clock - .125, clock]) submerged = stage.draw(view, view.eye, view.target, frame)
    const png = stage.canvas.toDataURL('image/png')
    if (!png.startsWith('data:image/png;base64,')) throw new Error('Die WebGL-Aufnahme konnte nicht exportiert werden.')
    images.push({ name: view.name, submerged, ...stage.renderer.stats, png: png.slice(png.indexOf(',') + 1) })
  }
  return { report, images }
}
