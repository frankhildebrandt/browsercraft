import { BoxGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { headwearPiece } from '../src/characters/headwear-catalog'
import { disposeHeroFigure, heroFigure } from '../src/render/characters/hero-figure'
import { aurochsHornOpening } from '../src/render/characters/hero-gear-horns'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

const hornCases = [0, 1].flatMap(presentation => [0, 3, 1, 6, 2, 8].map((hair, beard) => ({ presentation, hair, beard })))

test.each(hornCases)('the comb helmet follows the horn roots on ox $presentation with mane $hair and horns $beard', async ({ presentation, hair, beard }) => {
  const appearance = unequippedHero(5, presentation)
  Object.assign(appearance.features, { hair, beard })
  appearance.gear.head.piece = headwearPiece('crest')
  const hero = await heroFigure(appearance)
  const worn = hero.getObjectByName('Kammhelm') as Mesh
  const shell = new Mesh(worn.geometry, worn.material)
  const body = hero.getObjectByName('Heldenfigur') as Mesh
  const horn = new Mesh(body.geometry, new MeshBasicMaterial({ side: DoubleSide }))
  // Follow points on the same triangles from the authored horn into its selected morph.
  const sample = (start: Vector3, direction: Vector3) => {
    const hit = new Raycaster(start, direction, 0, .13).intersectObject(horn)[0]
    expect(hit?.face).toBeTruthy()
    const { a, b, c } = hit.face!, weights = hit.barycoord!
    const posed = (i: number) => Mesh.prototype.getVertexPosition.call(body, i, new Vector3())
    return posed(a).multiplyScalar(weights.x).addScaledVector(posed(b), weights.y).addScaledVector(posed(c), weights.z)
  }
  for (const side of [-1, 1]) {
    const sideWall = (point: Vector3) => new Raycaster(
      new Vector3(side * .48, point.y - 1.392, point.z), new Vector3(-side, 0, 0), 0, .48 - .075).intersectObject(shell)
    const center = new Vector3(side * .168, 1.665, .093)
    const top = sample(center, new Vector3(0, 1, 0)), bottom = sample(center, new Vector3(0, -1, 0))
    const front = sample(center, new Vector3(0, 0, 1)), back = sample(center, new Vector3(0, 0, -1))
    for (const fraction of [.25, .50, .75]) {
      expect(sideWall(bottom.clone().lerp(top, fraction))).toHaveLength(0)
      expect(sideWall(back.clone().lerp(front, fraction))).toHaveLength(0)
    }
    // The temple plate resumes 15 mm behind the back of the actual horn.
    back.z -= .015
    expect(sideWall(back).length).toBeGreaterThan(0)
  }
  horn.material.dispose()
  disposeHeroFigure(hero)
})

test('a missing or collapsed horn root produces no opening', () => {
  const geometry = new BoxGeometry(.06, .06, .06)
  const body = new SkinnedMesh(geometry)
  expect(aurochsHornOpening(body, 1.392)).toBeUndefined()
  const flat = geometry.clone().translate(.162, 1.665, .093)
  const points = flat.getAttribute('position')
  const collapsed = new Float32BufferAttribute(points.array.slice(), 3)
  for (let i = 0; i < collapsed.count; i++) collapsed.setY(i, 1.665)
  flat.morphAttributes.position = [collapsed]
  const folded = new SkinnedMesh(flat)
  folded.morphTargetInfluences![0] = 1
  expect(aurochsHornOpening(folded, 1.392)).toBeUndefined()
  geometry.dispose()
  flat.dispose()
})
