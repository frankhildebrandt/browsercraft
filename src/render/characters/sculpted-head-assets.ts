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

const headFile = (name: string) => mediaUrl(`characters/wegmensch-0-${name}`)

export const sculptedTexture = shared(async file => {
  const map = await new TextureLoader().loadAsync(headFile(file))
  map.colorSpace = NoColorSpace
  map.flipY = false
  return map
})

/** Each GLB contains one part in the same local sculpt coordinates, with the origin at the chin. */
export const sculptedPart = shared(async name => {
  const file = name.toLowerCase().replace('_', '-') + '.glb'
  const { scene } = await loadModel(headFile(file))
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectByProperty('isMesh', true)
  if (!(mesh instanceof Mesh)) throw new Error(`${file} enthält kein Modell für ${name}.`)
  const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  prepareHeroMorphs(geometry, 'human', name !== 'Kopf')
  return geometry
})
