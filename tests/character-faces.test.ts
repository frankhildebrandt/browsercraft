import { Raycaster, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { characterHead } from '../src/render/characters/head'
import { portraitMeshes } from '../src/render/characters/portrait-mesh-data'

function profile(form: number, presentation: number, skin: number, brows: number, mouth: number) {
  const appearance = defaultAppearance()
  Object.assign(appearance.features, { head: form, presentation, skin, brows, mouth, hair: 0, beard: 0 })
  return characterHead(appearance)
}

test.each([[2, 1, 6, 0], [3, 0, 5, 3]])(
  'face %i has independent cheek, jaw and chin widths and a recessed eye socket', (form, presentation, skin, brows) => {
    const head = profile(form, presentation, skin, brows, 0)
    const { width, height, depth, surface } = head
    const cheek = surface.frontAt(width * .29, height * .445)
    const lowerCheek = surface.frontAt(width * .29, height * .309)
    const eyeX = width * (head.human?.eyeX ?? .22), eyeY = head.human?.eyeY ?? .58
    const socket = surface.frontAt(eyeX, height * eyeY)
    const brow = surface.frontAt(eyeX, height * (eyeY + .105))
    expect(cheek - lowerCheek).toBeGreaterThan(depth * .047)
    expect(brow - socket).toBeGreaterThan(depth * .039)

    const spanAt = (y: number) => {
      for (let i = 120; i > 0; i--) {
        const x = i / 200
        if (Number.isFinite(surface.frontAt(x * width, y * height, -Infinity))) return x
      }
      return 0
    }
    const cheekSpan = spanAt(.451)
    const jawSpan = spanAt(.193)
    const chinSpan = spanAt(.055)
    expect(cheekSpan).toBeGreaterThan(jawSpan)
    expect(jawSpan).toBeGreaterThan(chinSpan + .025)
    head.eyeMesh?.geometry.dispose()
  },
)

test('nose and lip meshes carry sculpted transitions, including distinct mouth poses', () => {
  expect(portraitMeshes.nose.points.length / 3).toBeGreaterThan(130)
  const forms = Object.entries(portraitMeshes).filter(([name]) => /^mouth[0-7]$/.test(name))
  expect(forms).toHaveLength(8)
  for (const [, mouth] of forms) {
    expect(mouth.points.length / 3).toBeGreaterThan(100)
    const depths = mouth.points.filter((_, i) => i % 3 === 2)
    expect(Math.max(...depths) - Math.min(...depths)).toBeGreaterThan(.3)
  }
  expect(forms[0][1].points).not.toEqual(forms[6][1].points)
})

test.each([[2, 1, 6], [3, 0, 5]])(
  'face %i preserves its dark skin and profile while brows and mouth change', (form, presentation, skin) => {
    const automatic = profile(form, presentation, skin, 0, 1)
    const fixed = profile(form, presentation, skin, 3, 6)
    const geometry = [automatic, fixed].map(head => head.mesh.mesh())
    expect(fixed.surface.frontAt(.05, .16)).toBe(automatic.surface.frontAt(.05, .16))
    expect(fixed.eyeMesh?.geometry.attributes.position.array).toEqual(automatic.eyeMesh?.geometry.attributes.position.array)
    expect(geometry[0].geometry.attributes.position.array).not.toEqual(geometry[1].geometry.attributes.position.array)

    const direction = new Vector3(-1, 0, -1).normalize()
    const approach = direction.clone().negate()
    const ray = new Raycaster()
    const targets = [[0, .425], [.28, .446], [.095, .216]].map(([u, v]) => {
      ray.set(new Vector3(automatic.width * u, automatic.height * v, 1), new Vector3(0, 0, -1))
      return ray.intersectObject(geometry[0])[0].point
    })
    const visible = targets.map(target => {
      ray.set(target.clone().addScaledVector(approach, 1), direction)
      const hit = ray.intersectObject(geometry[0])[0]
      expect(hit).toBeDefined()
      return hit.point
    })
    expect(targets[0].z - targets[1].z).toBeGreaterThan(.020)
    expect(visible[0].z).toBeGreaterThan(visible[1].z + .003)
    expect(visible[1].x).toBeGreaterThan(visible[2].x + .04)
    expect(visible[2].y).toBeLessThan(visible[0].y)
    expect(geometry[0].geometry.attributes.color.array[0]).toBeLessThan(.18)

    const appearance = defaultAppearance()
    Object.assign(appearance.features, { head: form, presentation, skin, brows: 3, mouth: 6 })
    expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
    geometry.forEach(mesh => mesh.geometry.dispose())
    automatic.eyeMesh?.geometry.dispose()
    fixed.eyeMesh?.geometry.dispose()
  },
)

test.each([[0, portraitMeshes.mouth0], [1, portraitMeshes.mouth1], [7, portraitMeshes.mouth7]] as const)(
  'lip pose %i shares its central seam with both lips', (_pose, { triangles }) => {
    const seam = new Set<number>()
    const skin = new Set<number>()
    for (let i = 0; i < triangles.length; i += 4) {
      const band = triangles[i + 3] === 4 ? seam : skin
      for (let j = 0; j < 3; j++) band.add(triangles[i + j])
    }
    expect(seam.size).toBeGreaterThan(20)
    expect([...seam].every(vertex => skin.has(vertex))).toBe(true)
  },
)
