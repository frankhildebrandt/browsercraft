import { Mesh, NoColorSpace, TextureLoader } from 'three'
import { mediaUrl } from '../../update/version'
import { loadModel } from '../models'
import { prepareHeroMorphs } from './hero-morphs'

/** Reuse in-flight downloads and shared resources; a failed request can be retried. */
function shared<T>(load: (key: string) => Promise<T>) {
  const pending = new Map<string, Promise<T>>()
  return (key: string) => {
    let resource = pending.get(key)
    if (!resource) {
      resource = load(key).catch(error => { pending.delete(key); throw error })
      pending.set(key, resource)
    }
    return resource
  }
}

const texture = shared(async file => {
  const map = await new TextureLoader().loadAsync(file)
  map.colorSpace = NoColorSpace
  map.flipY = false
  return map
})

/** Each GLB contains one part in the same local sculpt coordinates, with the origin at the chin. */
const part = shared(async file => {
  const { scene } = await loadModel(file)
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectByProperty('isMesh', true)
  if (!(mesh instanceof Mesh)) throw new Error(`${file} enthält kein Kopfteil.`)
  const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  prepareHeroMorphs(geometry, 'human', !file.endsWith('-kopf.glb'))
  return geometry
})

/** The two sculpts share local landmarks; each presentation owns its meshes, UVs and atlases. */
export function sculptedHeadAssets(presentation: number) {
  const file = (suffix: string) => mediaUrl(`characters/wegmensch-${presentation}-${suffix}`)
  return {
    texture: (suffix: string) => texture(file(suffix)),
    part: (name: string) => part(file(name.toLowerCase().replace('_', '-') + '.glb')),
  }
}
