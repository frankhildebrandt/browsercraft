import type { BuiltScene } from './scene'
import { SceneStage } from './stage'

export interface CaptureOptions { width: number; height: number; view?: string }

/** Capture every selected view of a scene as a PNG with the renderer statistics of that frame. */
export function capture(built: BuiltScene, options: CaptureOptions) {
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
    // Populate the shadow map before the mirror pass samples it.
    for (const frame of [clock - .125, clock]) submerged = stage.draw(view, view.eye, view.target, frame)
    const png = stage.canvas.toDataURL('image/png')
    if (!png.startsWith('data:image/png;base64,')) throw new Error('Die WebGL-Aufnahme konnte nicht exportiert werden.')
    images.push({ name: view.name, submerged, ...stage.renderer.stats, png: png.slice(png.indexOf(',') + 1) })
  }
  return { report, images }
}
