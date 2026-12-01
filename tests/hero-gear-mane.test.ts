import { DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, Raycaster, ShaderLib, Vector3 } from 'three'
import type { Vector4, WebGLRenderer } from 'three'
import { expect, test } from 'vitest'
import { headwearCatalog, headwearPiece } from '../src/characters/headwear-catalog'
import { disposeHeroFigure, heroFigure } from '../src/render/characters/hero-figure'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

const cuts = [0, 1].flatMap(presentation => (['brim', 'crest'] as const).map(kind => ({ presentation, kind })))

test.each(cuts)('the $kind tucks the mane from brow to nape at its actual rim on ox $presentation', async ({ presentation, kind }) => {
  const appearance = unequippedHero(5, presentation)
  appearance.features.hair = 3
  const piece = headwearPiece(kind)
  appearance.gear.head.piece = piece
  const hero = await heroFigure(appearance)
  const body = hero.getObjectByName('Heldenfigur') as Mesh
  const worn = hero.getObjectByName(headwearCatalog[piece - 1].name) as Mesh
  const shell = new Mesh(worn.geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const shader = { ...ShaderLib.standard, uniforms: { ...ShaderLib.standard.uniforms } }
  try {
    const material = body.material as MeshStandardMaterial
    material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer)
    const rim = shader.uniforms.crownRim?.value as Vector4
    expect(rim).toBeDefined()
    const middle = (rim.x + rim.z) / 2
    for (const [direction, height] of [[1, rim.y], [-1, rim.w]]) {
      const covered = (offset: number) => {
        const origin = new Vector3(.003, height - 1.392 + offset, middle - direction * .5)
        const ray = new Raycaster(origin, new Vector3(0, 0, direction))
        return ray.intersectObject(shell).some(hit => direction * (middle - hit.point.z) > .05)
      }
      expect(covered(.005)).toBe(true)
      expect(covered(-.005)).toBe(false)
    }
  } finally {
    shell.material.dispose()
    disposeHeroFigure(hero)
  }
})
