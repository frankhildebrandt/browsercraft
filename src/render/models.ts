import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

let loader: Promise<GLTFLoader> | undefined

export function loadModel(url: string) {
  loader ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader())
  return loader.then(instance => instance.loadAsync(url))
}
