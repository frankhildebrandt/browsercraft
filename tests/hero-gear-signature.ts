import { createHash } from 'node:crypto'
import { Mesh } from 'three'
import type { Appearance } from '../src/characters/appearance'
import type { GearSlot } from '../src/characters/wardrobe'
import { disposeHeroFigure, heroFigure } from '../src/render/characters/hero-figure'

/** Compare actual wearable surfaces by slot, including embroidery, edge material and secondary pieces. */
export async function gearSignatures(appearance: Appearance) {
  const figure = await heroFigure(appearance)
  const surfaces = new Map<GearSlot, ReturnType<typeof createHash>>()
  try {
    figure.traverse(object => {
      if (!(object instanceof Mesh) || !object.userData.gearSlot) return
      const slot = object.userData.gearSlot as GearSlot
      const geometry = object.geometry
      geometry.computeBoundingSphere()
      const radius = geometry.boundingSphere.radius
      if (!Number.isFinite(radius) || radius <= 0) throw new Error(`Empty or invalid surface for ${slot}`)
      const hash = surfaces.get(slot) ?? createHash('sha256')
      for (const material of [object.material].flat()) hash.update(material.name)
      for (const name of ['position', 'color']) hash.update(geometry.getAttribute(name).array)
      surfaces.set(slot, hash)
    })
    return new Map([...surfaces].map(([slot, hash]) => [slot, hash.digest('hex')]))
  } finally {
    disposeHeroFigure(figure)
  }
}
