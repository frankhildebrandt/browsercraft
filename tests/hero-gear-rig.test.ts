import { Bone, BoxGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Skeleton, SkinnedMesh, Uint16BufferAttribute } from 'three'
import { expect, test, vi } from 'vitest'
import { defaultAppearance } from '../src/characters/appearance'
import { HeroGearRig, disposeHeroGear } from '../src/render/characters/hero-gear-rig'

function rig() {
  const waist = new Bone(), arm = new Bone()
  waist.name = 'Koerper'
  arm.name = 'Arm_right'
  arm.position.set(.4, 1.28, 0)
  waist.add(arm)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([
    -.2, 1.01, -.13, .22, 1.04, .15, .41, 1.05, .01, .7, 1.24, .12,
  ], 3))
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute([1,0,0,0, 0,1,0,0, 0,1,0,0, 1,0,0,0], 4))
  geometry.setAttribute('skinWeight', new Float32BufferAttribute([.1,.9,0,0, 1,0,0,0, .1,.9,0,0, 1,0,0,0], 4))
  const body = new SkinnedMesh(geometry)
  body.bind(new Skeleton([waist, arm]))
  return new HeroGearRig(defaultAppearance(), body, waist)
}

test('garment measurements use the dominant joint and the actual unscaled rest mesh', () => {
  const fit = rig()
  fit.body.scale.setScalar(2)
  const chest = fit.bounds(['Koerper'], 1, 1.1)!
  expect(chest.min.x).toBeCloseTo(-.2)
  expect(chest.max.x).toBeCloseTo(.22)
  expect(fit.bounds(['Arm_right'], 1, 1.1)!.max.x).toBeCloseTo(.41)
  expect(fit.bounds(['Koerper'], 1, 1.1, x => x > 0)!.min.x).toBeCloseTo(.22)
  expect(fit.bounds(['Arm_right'], 1.4, 1.6)).toBeUndefined()
})

test('equipment belongs to its slot and joint, and shares its finish across figures', () => {
  const fit = rig()
  const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
  const geometry = vi.spyOn(mesh.geometry, 'dispose'), finish = vi.spyOn(mesh.material, 'dispose')
  fit.mount('leftShoulder', 'Arm_right', mesh)
  expect(mesh.parent?.name).toBe('Arm_right')
  expect(mesh.userData.gearSlot).toBe('leftShoulder')
  expect(disposeHeroGear(mesh)).toBe(true)
  expect(geometry).toHaveBeenCalledOnce()
  expect(finish).not.toHaveBeenCalled()
  expect(disposeHeroGear(fit.body)).toBe(false)
})

test('only painted shirt fragments within the fitted chest piece are masked', () => {
  const fit = rig()
  const material = new MeshStandardMaterial()
  fit.body.material = material
  const uncovered = material.customProgramCacheKey()
  fit.coverShirt(.99, 1.24, .16)
  type Compile = Parameters<MeshStandardMaterial['onBeforeCompile']>
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <alphatest_fragment>' } as Compile[0]
  material.onBeforeCompile(shader, {} as Compile[1])
  expect(shader.uniforms.shirtCover.value.toArray()).toEqual([.99, 1.24, .16])
  expect(shader.fragmentShader).toContain('weights.b > 0.5')
  expect(material.customProgramCacheKey()).not.toBe(uncovered)
})

test('measures the selected skull width while leaving the geometry shared by another hero intact', () => {
  const first = rig()
  const geometry = first.body.geometry
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [new Float32BufferAttribute([-.3, 0, 0, .3, 0, 0, 0, 0, 0, 0, 0, 0], 3)]
  first.body.updateMorphTargets()
  first.body.morphTargetInfluences![0] = 1
  const dressed = new HeroGearRig(first.appearance, first.body, first.joints)
  const measured = dressed.bounds(['Koerper'], 1, 1.1)!
  expect(measured.min.x).toBeCloseTo(-.5)
  expect(measured.max.x).toBeCloseTo(.52)
  expect(geometry.getAttribute('position').getX(0)).toBeCloseTo(-.2)
})
