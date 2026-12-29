import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from 'three'
import type { ShaderMaterial } from 'three'
import type { LinerFrame } from '../../game/liner-track'
import type { LinerModel, WaterlineRow } from '../../world/liner-model'
import type { LinerMooring } from '../../world/liner-port'
import { OCEAN_SURFACE, WATERLINE } from '../../world/ocean'
import { BOW, LENGTH } from '../../world/prefabs/island/parts/titanic/frame'
import { WATER_LAYER } from '../reflection'
import { voyageGrain } from '../voyage-fade'
import { FunnelSmoke } from './funnel-smoke'
import { TerrainGeometry } from 'slop3.js/three/terrain-geometry'

/** Optical depth of the dredged basin under the keel, as the water shader counts it. */
const BASIN_DEPTH = 13
/** How far the foam lies above the calm water plane, clear of its ripples. */
const FOAM_LIFT = .12
const FOAM_OPACITY = .85
const WAKE_LENGTH = 300
const BOW_WAVE_LENGTH = 170
/** How far the water of the berth reaches under the sea around it, so no seam opens at the edge of the hull. */
const BASIN_SKIRT = 1
const BASIN_DROP = .03
/** Share of the smoke she makes lying still; the rest comes with her speed. */
const BANKED_FIRES = .3
/** Share of her own speed that the smoke trails astern, against winds between 0 and 1. */
const SLIPSTREAM = .9
const STERN = BOW + LENGTH

/** A foam streak: dense and narrow at the top, wide and thin towards the bottom, soft at the edges. */
function foamTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 256
  const context = canvas.getContext('2d')!
  for (let y = 0; y < canvas.height; y++) {
    const run = y / (canvas.height - 1)
    const half = canvas.width * (.16 + .34 * run)
    const strength = (1 - run) ** 1.4 * Math.min(1, run * 14)
    const across = context.createLinearGradient(canvas.width / 2 - half, 0, canvas.width / 2 + half, 0)
    across.addColorStop(0, 'rgba(255,255,255,0)')
    across.addColorStop(.3, `rgba(255,255,255,${strength})`)
    across.addColorStop(.5, `rgba(255,255,255,${strength * .55})`)
    across.addColorStop(.7, `rgba(255,255,255,${strength})`)
    across.addColorStop(1, 'rgba(255,255,255,0)')
    context.fillStyle = across
    context.fillRect(0, y, canvas.width, 1)
  }
  return new CanvasTexture(canvas)
}

/** Still water over the rows of cells that she and her lighters filled, in the frame of the moored ship. */
function basinSurface(rows: readonly WaterlineRow[]) {
  const positions: number[] = [], index: number[] = []
  const level = OCEAN_SURFACE - WATERLINE - BASIN_DROP
  for (const [z, port, starboard] of rows) {
    const first = positions.length / 3
    const left = port - .5 - BASIN_SKIRT, right = starboard + .5 + BASIN_SKIRT
    positions.push(left, level, z + .5, right, level, z + .5, right, level, z - .5, left, level, z - .5)
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const corners = positions.length / 3
  const surface = new BufferGeometry()
  surface.setAttribute('position', new Float32BufferAttribute(positions, 3))
  surface.setAttribute('normal', new Float32BufferAttribute(Array.from({ length: corners }, () => [0, 1, 0]).flat(), 3))
  surface.setAttribute('waterDepth', new Float32BufferAttribute(new Float32Array(corners).fill(BASIN_DEPTH), 1))
  surface.setAttribute('waterFlow', new Float32BufferAttribute(new Float32Array(corners * 3), 3))
  surface.setAttribute('waterSwell', new Float32BufferAttribute(new Float32Array(corners), 1))
  surface.setAttribute('skylight', new Float32BufferAttribute(new Float32Array(corners).fill(1), 1))
  surface.setIndex(index)
  return surface
}

/**
 * The ocean liner under way: a model of her outside that leaves the berth in place of the moored ship, with smoke
 * trailing from three funnels, a bow wave and a wake, and the water that closes over the place she left.
 */
export class PassageShip {
  /** The ship, placed and turned by her frame. */
  readonly object = new Group()
  /** Water over her empty berth. */
  readonly basin: Mesh
  private readonly hull = new Group()
  private readonly wake = new Group()
  private readonly smoke = new FunnelSmoke()
  private readonly afloat = { value: 1 }
  private readonly foam = new MeshBasicMaterial({ map: foamTexture(), color: 0xf2fffa, transparent: true, opacity: 0, depthWrite: false })
  private readonly panes = new MeshLambertMaterial({ color: 0x1a2931, transparent: true, opacity: .86 })
  private launched = false

  /** `plating` textures her like the blocks she is built of; `water` is the sea she leaves behind in her berth. */
  constructor(private readonly plating: MeshLambertMaterial, water: ShaderMaterial) {
    plating.onBeforeCompile = shader => {
      shader.uniforms.linerAfloat = this.afloat
      shader.fragmentShader = 'uniform float linerAfloat;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        if (linerAfloat < 1.0 && ${voyageGrain} < 1.0 - linerAfloat) discard;
      `)
    }
    this.basin = new Mesh(new BufferGeometry(), water)
    this.basin.layers.set(WATER_LAYER)
    this.basin.visible = this.object.visible = false
    this.hull.position.set(-.5, 0, -.5)
    this.streak(0, STERN - 30, 76, WAKE_LENGTH, 0)
    for (const side of [-1, 1]) this.streak(side * 3, BOW, 40, BOW_WAVE_LENGTH, side * .34)
    this.object.add(this.hull, this.wake)
  }

  /** A foam streak that starts at local (`x`, `z`) and trails aft, swung out by `sheer` radians. */
  private streak(x: number, z: number, width: number, length: number, sheer: number) {
    const arm = new Group()
    arm.position.set(x, 0, z)
    arm.rotation.y = sheer
    const foam = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.foam)
    foam.scale.set(width, 1, length)
    foam.position.z = length / 2
    foam.renderOrder = 2
    arm.add(foam)
    this.wake.add(arm)
  }

  /** Build her from a model, or lay her up without one. */
  launch(model?: LinerModel) {
    for (const part of [...this.hull.children] as Mesh[]) {
      this.hull.remove(part)
      part.geometry.dispose()
    }
    this.basin.geometry.dispose()
    this.basin.geometry = model ? basinSurface([...model.waterline, ...model.alongside]) : new BufferGeometry()
    this.launched = Boolean(model)
    if (!model) return
    if (model.land) this.hull.add(new Mesh(new TerrainGeometry(model.land), this.plating))
    if (model.glass) this.hull.add(new Mesh(new TerrainGeometry(model.glass), this.panes))
    for (const [x, y, z] of model.funnels) this.hull.add(this.smoke.plume(x + .5, y, z + .5))
  }

  /**
   * Place her for one frame and return how far she has taken the place of the moored ship. `mooring` is the berth
   * on the island in sight, whose water closes while she is away; `haze` thins her smoke as the sea mist does her hull.
   */
  update(frame: LinerFrame | undefined, mooring: LinerMooring | undefined, clock: number, daylight: number,
    east: number, south: number, haze: number) {
    const afloat = this.launched && frame ? frame.afloat : 0
    this.object.visible = afloat > 0
    this.basin.visible = afloat > 0 && mooring !== undefined
    if (!frame || !afloat) return 0
    const { position, heading, way } = frame
    this.object.position.set(...position)
    this.object.rotation.y = heading
    this.afloat.value = afloat
    this.panes.visible = afloat > .5
    this.foam.opacity = FOAM_OPACITY * way * afloat
    this.wake.position.y = OCEAN_SURFACE - position[1] + FOAM_LIFT
    if (mooring) {
      this.basin.position.set(...mooring.position)
      this.basin.rotation.y = mooring.heading
    }
    const windEast = east + Math.sin(heading) * way * SLIPSTREAM, windSouth = south + Math.cos(heading) * way * SLIPSTREAM
    this.smoke.update(clock, daylight, windEast * Math.cos(heading) - windSouth * Math.sin(heading),
      windEast * Math.sin(heading) + windSouth * Math.cos(heading), afloat * (1 - haze) ** 1.5 * (BANKED_FIRES + (1 - BANKED_FIRES) * way))
    return afloat
  }
}
