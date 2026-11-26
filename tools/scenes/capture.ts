import { SIMULATION_STEP } from '../../src/game/island-simulation'
import { readGraphics } from '../../src/render/graphics-quality'
import { Renderer } from '../../src/render/renderer'
import { columnKey } from '../../src/world/grid'
import { meshColumn } from '../../src/world/mesher'
import { meshLayers } from '../../src/world/mesh/priority'
import { islandOverview } from '../../src/world/terrain-overview'
import { MESH_NEIGHBORS } from '../../src/world/water-level'
import { IslandWeather } from '../../src/world/weather'
import type { World } from '../../src/world/world'
import type { BuiltScene } from './scene'

function uploadColumns(renderer: Renderer, world: World, eyeY?: number) {
  const snapshots = new Map(Array.from(world.columns, ([key, { x, z }]) => [key, world.meshData(x, z)!]))
  const depth: (() => void)[] = []
  for (const [key, { x, z }] of world.columns) {
    const data = snapshots.get(key)!
    const neighbors = MESH_NEIGHBORS.map(([dx, dz]) => snapshots.get(columnKey(x + dx, z + dz)))
    const plan = eyeY === undefined ? undefined : meshLayers(data, neighbors, eyeY)
    renderer.setColumn(x, z, meshColumn(data, neighbors, x, z, world.width, plan?.surface, world.depth))
    if (plan?.depth.length) depth.push(() => renderer.appendColumn(x, z, meshColumn(data, neighbors, x, z, world.width, plan.depth, world.depth)))
  }
  return () => { for (const append of depth.splice(0)) append() }
}

export interface CaptureOptions { width: number; height: number; view?: string }

/** Keep one atlas, WebGL context and set of chunk meshes for all cameras. */
export function capture({ scene, views, report, lod, detailDistance }: BuiltScene, options: CaptureOptions) {
  if (options.view && !views.some(v => v.name === options.view)) {
    throw new Error(`Unbekannte Ansicht „${options.view}“. Verfügbar sind ${views.map(v => v.name).join(', ')}.`)
  }
  const { world } = scene
  const canvas = document.createElement('canvas')
  canvas.style.width = options.width + 'px'
  canvas.style.height = options.height + 'px'
  document.body.append(canvas)
  const renderer = new Renderer(canvas, lod ? (world, palette, quality) => islandOverview(world.terrain, palette, quality) : undefined)
  renderer.setMooring(world.dock.moored)
  if (lod) {
    renderer.setLodQuality(lod)
    renderer.setIsland(world)
  }
  const weather = new IslandWeather(world.seed, world.terrain.biome)
  const images = []
  let previewRadius: number | undefined
  let uploaded: 'surface' | 'complete' | undefined
  let complete: (() => void) | undefined
  for (const [index, view] of views.entries()) {
    if (options.view && view.name !== options.view) continue
    const { eye, target, time = 108 } = view
    if (previewRadius !== view.previewRadius) {
      previewRadius = view.previewRadius
      renderer.setIsland(previewRadius === undefined && lod ? world : undefined, previewRadius)
    }
    renderer.setMetro(view.metro ? world.terrain.metro?.network : undefined)
    renderer.resize(readGraphics(view.graphics ?? {}), detailDistance)
    const stage = view.meshStage ?? 'complete'
    if (uploaded && (stage === 'overview' || stage === 'surface' && uploaded === 'complete')) {
      for (const { x, z } of world.columns.values()) renderer.removeColumn(x, z)
      uploaded = undefined
    }
    if (stage !== 'overview' && !uploaded) {
      complete = uploadColumns(renderer, world, stage === 'surface' ? eye[1] : undefined)
      uploaded = stage
    }
    if (stage === 'complete' && uploaded === 'surface') {
      complete?.()
      uploaded = stage
    }
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2]
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz))
    const submerged = world.submerged(...eye)
    weather.setOverride(view.weather === undefined ? 'clear' : view.weather)
    weather.skyOverride = view.sky ?? null
    weather.effectOverride = view.effect ?? null
    const clock = view.weatherTime ?? 4 + scene.ticks * SIMULATION_STEP + index
    const conditions = weather.sample(clock, time)
    const moment = { time, weatherTime: clock, windTravel: [conditions.east * clock, conditions.south * clock] as [number, number] }
    renderer.clouds.setStreets(scene.simulation.flightAir.streets(eye, moment, conditions), eye)
    renderer.updateFireSources(world, scene.simulation.fire)
    // Populate the shadow map before the mirror pass samples it.
    for (const frame of [clock - .125, clock]) renderer.render(eye, yaw, pitch, time, frame, submerged, 0, conditions, world)
    const png = canvas.toDataURL('image/png')
    if (!png.startsWith('data:image/png;base64,')) throw new Error('Die WebGL-Aufnahme konnte nicht exportiert werden.')
    images.push({ name: view.name, submerged, ...renderer.stats, png: png.slice(png.indexOf(',') + 1) })
  }
  return { report, images }
}
