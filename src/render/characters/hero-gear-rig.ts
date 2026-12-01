import { Box3, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { Bone, BufferGeometry, Object3D, SkinnedMesh } from 'three'
import type { Appearance } from '../../characters/appearance'
import { folk } from '../../characters/catalog'
import type { GearSlot } from '../../characters/wardrobe'

const verticesByJoint = new WeakMap<BufferGeometry, Map<number, number[]>>()
const equipmentMeshes = new WeakSet<Mesh>()

function dominantJoints(geometry: BufferGeometry) {
  let groups = verticesByJoint.get(geometry)
  if (groups) return groups
  const indices = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight')
  groups = new Map<number, number[]>()
  for (let vertex = 0; vertex < indices.count; vertex++) {
    let strongest = 0
    for (let i = 1; i < weights.itemSize; i++) {
      if (weights.getComponent(vertex, i) > weights.getComponent(vertex, strongest)) strongest = i
    }
    const joint = indices.getComponent(vertex, strongest)
    const group = groups.get(joint)
    if (group) group.push(vertex)
    else groups.set(joint, [vertex])
  }
  verticesByJoint.set(geometry, groups)
  return groups
}

/** Equipment cuts own their buffers. Their finish materials are shared with the wardrobe. */
export function ownHeroGear(part: Object3D) {
  part.traverse(child => { if (child instanceof Mesh) equipmentMeshes.add(child) })
}

export function disposeHeroGear(mesh: Mesh) {
  if (!equipmentMeshes.has(mesh)) return false
  mesh.geometry.dispose()
  return true
}

/** Sample facial morphs once in bind space. Measuring the base mesh alone would size every helmet alike. */
function fittedPositions(body: SkinnedMesh) {
  const position = body.geometry.getAttribute('position')
  if (!body.morphTargetInfluences?.some(weight => weight !== 0)) return position
  const fitted = new Float32BufferAttribute(new Float32Array(position.count * 3), 3)
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    Mesh.prototype.getVertexPosition.call(body, i, point)
    fitted.setXYZ(i, point.x, point.y, point.z)
  }
  return fitted
}

export class HeroGearRig {
  readonly anatomy
  private readonly positions

  constructor(readonly appearance: Appearance, readonly body: SkinnedMesh, readonly joints: Bone) {
    this.anatomy = folk[appearance.features.folk].anatomy
    this.positions = fittedPositions(body)
  }

  /** Measure a rest-space slice of the body, excluding vertices primarily bound to other limbs. */
  bounds(joints: readonly string[], bottom: number, top: number, accepts?: (x: number, y: number, z: number) => boolean) {
    const { geometry, skeleton } = this.body
    const groups = dominantJoints(geometry)
    const box = new Box3(), point = new Vector3()
    for (const name of joints) {
      const index = skeleton.bones.findIndex(bone => bone.name === name)
      for (const vertex of groups.get(index) ?? []) {
        point.fromBufferAttribute(this.positions, vertex)
        if (point.y < bottom || point.y > top || (accepts && !accepts(point.x, point.y, point.z))) continue
        box.expandByPoint(point)
      }
    }
    return box.isEmpty() ? undefined : box
  }

  /** Omit base-shirt paint inside the closed chest cut, leaving its collar, sleeves and hem visible. */
  coverShirt(bottom: number, top: number, halfWidth: number) {
    const material = this.body.material
    if (!(material instanceof MeshStandardMaterial)) return
    const previous = material.onBeforeCompile.bind(material)
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-covered-shirt'
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer)
      shader.uniforms.shirtCover = { value: new Vector3(bottom, top, halfWidth) }
      shader.vertexShader = 'varying vec2 shirtRest;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nshirtRest = position.xy;')
      shader.fragmentShader = 'uniform vec3 shirtCover;\nvarying vec2 shirtRest;\n' + shader.fragmentShader
        .replace('#include <alphatest_fragment>', `
          #include <alphatest_fragment>
          if (weights.b > 0.5 && shirtRest.y > shirtCover.x && shirtRest.y < shirtCover.y
              && abs(shirtRest.x) < shirtCover.z) discard;
        `)
    }
  }

  /** Mount a piece in its joint's local frame so animations and body scaling carry it along. */
  mount(slot: GearSlot, joint: string, part: Object3D) {
    const parent = this.joints.getObjectByName(joint)
    if (!parent) throw new Error(`Ausrüstungsplatz ${slot} benötigt das Gelenk ${joint}.`)
    part.userData.gearSlot = slot
    ownHeroGear(part)
    parent.add(part)
  }
}
