import { compressPixels, expandPixels, TextureStore } from 'slop3.js/materials/cache'
import { partBytes, type AtlasPixels } from './atlas'

/** Compressed size limit of one part. */
const PART_BUDGET = 24 * 1024 ** 2
type PackedAtlas = { [K in keyof AtlasPixels]: Uint8Array<ArrayBuffer> }

/** Keeps the finished maps of one atlas part. Pass a `revision` that changes with the tile recipes. */
export class AtlasStore {
  private readonly store: TextureStore<PackedAtlas>
  private readonly bytes: ReturnType<typeof partBytes>

  constructor(part: number, parts: number, private readonly revision: string) {
    this.store = new TextureStore(`browsercraft/blocks/${part}-${parts}`, PART_BUDGET)
    this.bytes = partBytes(part, parts)
  }

  /** Compress sequentially so only one raw channel needs compression buffers at a time. */
  async save(pixels: AtlasPixels) {
    try {
      return await this.store.save(this.revision, {
        color: await compressPixels(pixels.color), normal: await compressPixels(pixels.normal),
        emissive: await compressPixels(pixels.emissive), palette: await compressPixels(pixels.palette),
      })
    } catch {
      return false
    }
  }

  /** Require a complete, correctly sized part. One damaged channel invalidates it. */
  async load(): Promise<AtlasPixels | undefined> {
    try {
      const packed = await this.store.load(this.revision)
      if (!packed) return
      const [color, normal, emissive, palette] = await Promise.all([
        expandPixels(packed.color, this.bytes.channel), expandPixels(packed.normal, this.bytes.channel),
        expandPixels(packed.emissive, this.bytes.channel), expandPixels(packed.palette, this.bytes.palette),
      ])
      return { color: new Uint8ClampedArray(color.buffer), normal: new Uint8ClampedArray(normal.buffer),
        emissive: new Uint8ClampedArray(emissive.buffer), palette }
    } catch {
      return
    }
  }
}
