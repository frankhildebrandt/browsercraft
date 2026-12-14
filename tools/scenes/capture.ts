import { DefaultLoadingManager } from 'three'
import type { BuiltScene } from './scene'
import { editorView } from './editor-view'
import { SceneStage } from './stage'
import { checkTerrain } from './terrain'

export interface CaptureOptions { width: number; height: number; view?: string; webgpu?: boolean; nativeTerrain?: boolean }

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
  let stage: SceneStage | undefined
  const images = []
  for (const [index, view] of views.entries()) {
    if (options.view && view.name !== options.view) continue
    if (view.editor) {
      if (options.webgpu) throw new Error('Der Figureneditor unterstützt nur WebGL 2. Wähle eine Weltansicht mit --view.')
      const png = await editorView(view, options.width, options.height)
      images.push({ name: view.name, width: options.width, height: options.height, editor: true, png: png.slice(png.indexOf(',') + 1) })
      continue
    }
    stage ??= new SceneStage(built, options.width, options.height)
    stage.prepare(view)
    if (options.webgpu && stage.renderer.engine !== 'webgpu') {
      await stage.renderer.useWebGpu(error => { throw error }, { nativeTerrain: options.nativeTerrain })
    }
    const clock = stage.clock(view, index)
    if (view.poseTime !== undefined) stage.renderer.setPeers([])
    const warmup = view.poseTime === undefined ? view : { ...view, motionStep: 0 }
    const posed = view.poseTime === undefined ? view : { ...view, motionStep: view.poseTime / 2 }
    let submerged = false
    stage.draw(warmup, view.eye, view.target, clock - .25)
    await settle()
    // Populate the shadow map before the mirror pass samples it.
    for (const frame of [clock - .125, clock]) submerged = stage.draw(posed, view.eye, view.target, frame)
    const nativeTerrain = checkTerrain(stage.renderer, options.nativeTerrain)
    const png = stage.renderer.output.toDataURL('image/png')
    if (!png.startsWith('data:image/png;base64,')) throw new Error('Die Aufnahme konnte nicht exportiert werden.')
    images.push({ name: view.name, submerged, ...stage.renderer.stats, nativeTerrain, png: png.slice(png.indexOf(',') + 1) })
  }
  return { report, images }
}
