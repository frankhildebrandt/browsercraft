import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import type { Texture } from 'three'
import type { TntFuse } from '../game/tnt/explosives'
import { fuseFlash } from '../game/tnt/fuse'
import { Block } from '../world/block-ids'
import { faceTile } from '../world/tiles'
import { atlasRect } from './atlas-rect'

/** Face order of a three.js box and the block face direction each one shows. */
const BOX_FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const
/** The lit crate glows from within like embers through its seams, pulsing towards the blast. */
const EMBER = 0xff6a1e
const FLASH_GLOW = .42
const FLASH_SWELL = .025
const SPARK_SIZE = .09

interface Charge { readonly fuse: TntFuse; readonly body: Mesh<BoxGeometry, MeshLambertMaterial>; readonly spark: Mesh }

/** A unit cube whose faces show the TNT side, top and bottom tiles of the block atlas. */
function chargeGeometry() {
  const geometry = new BoxGeometry(1, 1, 1)
  const uv = geometry.getAttribute('uv')
  BOX_FACES.forEach(([dx, dy, dz], face) => {
    const [u0, v0, u1, v1] = atlasRect(faceTile(Block.Tnt, dy, dx, dz))
    for (let corner = face * 4; corner < face * 4 + 4; corner++) {
      uv.setXY(corner, u0 + uv.getX(corner) * (u1 - u0), v0 + uv.getY(corner) * (v1 - v0))
    }
  })
  return geometry
}

/**
 * The burning charges of the island: blasting crates at their former cells that glow ember-red ever faster towards the
 * blast, with a spark sputtering on the fuse socket. Each charge has its own material so the pulses keep their own rhythm.
 */
export class PrimedCharges {
  readonly object = new Group()
  private readonly geometry = chargeGeometry()
  private readonly sparkGeometry = new BoxGeometry(SPARK_SIZE, SPARK_SIZE, SPARK_SIZE)
  private readonly sparkMaterial = new MeshBasicMaterial({ color: 0xfff0b8, fog: false })
  private readonly charges = new Map<number, Charge>()

  constructor(private readonly map: Texture) {}

  add(fuse: TntFuse) {
    this.remove(fuse.id)
    const body = new Mesh(this.geometry, new MeshLambertMaterial({ map: this.map, emissive: EMBER, emissiveIntensity: 0 }))
    const spark = new Mesh(this.sparkGeometry, this.sparkMaterial)
    const [x, y, z] = fuse.cell
    body.position.set(x + .5, y + .5, z + .5)
    spark.position.set(x + .5, y + 1.04, z + .5)
    this.object.add(body, spark)
    this.charges.set(fuse.id, { fuse, body, spark })
  }

  remove(id: number) {
    const charge = this.charges.get(id)
    if (!charge) return
    this.object.remove(charge.body, charge.spark)
    charge.body.material.dispose()
    this.charges.delete(id)
  }

  clear() {
    for (const id of [...this.charges.keys()]) this.remove(id)
  }

  /** Pulse every charge for the island weather time `now`; `animation` makes the sparks flicker. */
  update(now: number, animation: number) {
    for (const { fuse, body, spark } of this.charges.values()) {
      const flash = fuseFlash(Math.max(0, fuse.detonateAt - now))
      body.material.emissiveIntensity = flash * FLASH_GLOW
      body.scale.setScalar(1 + flash * FLASH_SWELL)
      const flicker = .6 + .4 * Math.sin(animation * 47 + fuse.id * 1.7) * Math.sin(animation * 29 + fuse.id)
      spark.scale.setScalar(Math.max(.25, flicker))
      spark.position.y = fuse.cell[1] + 1.04 + flicker * .05
    }
  }
}
