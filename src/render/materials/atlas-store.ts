import { compressPixels, expandPixels, TextureStore } from 'slop3.js/materials/cache'
import type { AtlasPixels } from './atlas'

type PackedAtlas = { [K in keyof AtlasPixels]: Uint8Array<ArrayBuffer> }
export interface AtlasRequest { version: string; pixels: AtlasPixels }

const store = new TextureStore<PackedAtlas>('browsercraft/blocks', 96 * 1024 ** 2)

/** Compress sequentially so only one raw channel needs compression buffers at a time. */
export async function saveAtlas({ version, pixels }: AtlasRequest) {
  try {
    return await store.save(version, {
      color: await compressPixels(pixels.color), normal: await compressPixels(pixels.normal),
      emissive: await compressPixels(pixels.emissive), palette: await compressPixels(pixels.palette),
    })
  } catch {
    return false
  }
}

/** Require a complete, correctly sized release. A damaged channel invalidates the entire atlas. */
export async function readAtlas(version: string, channelBytes: number, paletteBytes: number): Promise<AtlasPixels | undefined> {
  const packed = await store.load(version)
  if (!packed) return
  try {
    return {
      color: new Uint8ClampedArray((await expandPixels(packed.color, channelBytes)).buffer),
      normal: new Uint8ClampedArray((await expandPixels(packed.normal, channelBytes)).buffer),
      emissive: new Uint8ClampedArray((await expandPixels(packed.emissive, channelBytes)).buffer),
      palette: await expandPixels(packed.palette, paletteBytes),
    }
  } catch {
    return
  }
}
