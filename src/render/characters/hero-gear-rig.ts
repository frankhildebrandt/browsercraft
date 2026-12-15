import { BindBounds } from 'slop3.js/three/bind-bounds'
import { Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { Bone, Object3D, SkinnedMesh } from 'three'
import type { Appearance } from '../../characters/appearance'
import { folk } from '../../characters/catalog'
import type { GearSlot } from '../../characters/wardrobe'

const equipmentMeshes = new WeakSet<Mesh>()

/** Equipment cuts own their buffers. Their finish materials are shared with the wardrobe. */
export function ownHeroGear(part: Object3D) {
  part.traverse(child => { if (child instanceof Mesh) equipmentMeshes.add(child) })
}

export function disposeHeroGear(mesh: Mesh) {
  if (!equipmentMeshes.has(mesh)) return false
  mesh.geometry.dispose()
  return true
}

export class HeroGearRig extends BindBounds {
  readonly anatomy

  constructor(readonly appearance: Appearance, readonly body: SkinnedMesh, readonly joints: Bone) {
    super(body)
    this.anatomy = folk[appearance.features.folk].anatomy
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
