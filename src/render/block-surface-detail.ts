import { TextureCache } from 'slop3.js/materials/cache'
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import type { Material } from 'three'
import { blockRegistry } from '../blocks/catalog'
import type { AudioMaterial } from '../blocks/block-audio'
import { ATLAS_TILES, faceTile } from '../world/tiles'
import { applyBlockDetail } from './block-detail-shader'
import { hiresFamilies } from './materials/hires-families'
import { hiresSide } from './materials/hires-layout'
import type { hiresPixels } from './materials/hires-pixels'
import type { DetailResolution } from './graphics-quality'
import { detailPixels, type DetailRequest } from './materials/detail-pixels'

const materialFamilies: Partial<Record<AudioMaterial, number>> = {
  stone: 1, wood: 2, earth: 3, mud: 3, gravel: 3, sand: 3, grass: 3, snow: 3,
}

function tileFamilies() {
  const families = new Uint8Array(ATLAS_TILES ** 2)
  for (const block of blockRegistry.types) {
    const family = materialFamilies[blockRegistry.audioById[block.id].material]
    if (!family || !block.solid || block.light || block.litLight || block.tree === 'canopy' || block.render === 'water') continue
    for (const face of [-1, 0, 1]) {
      const tile = faceTile(block.id, face)
      families[tile] ||= family
    }
  }
  return families
}

type DetailSource = { version: string } | { bake: typeof hiresPixels }
type Pixels = Uint8Array<ArrayBuffer>

const imageKey = (size: number, hires: boolean) => (hires ? 'hires' : 'grain') + size

/** Keep the small maps in RAM. The 1024 px HiRes atlas lives only as long as its active texture. */
export class BlockSurfaceDetail {
  private readonly images = new TextureCache<{ pixels: Pixels }>(30 * 1024 ** 2)
  private readonly blockDetail = { value: null as DataTexture | null }
  private readonly blockDetailSize = { value: 0 }
  onChange?: () => void
  private requested = ''
  private worker?: Worker
  private anisotropy = 4

  constructor(private readonly source: DetailSource) {}

  get texture() { return this.blockDetail.value }
  get resolution() { return this.blockDetailSize.value }
  get highResolution() { return (this.texture?.image.width ?? 0) > this.resolution }
  get pending() { return !!this.worker }

  select(size: DetailResolution, anisotropy: number, hires = false) {
    const key = imageKey(size, hires)
    this.anisotropy = anisotropy
    if (key !== this.requested) {
      this.requested = key
      this.request(size, hires)
    } else if (this.texture && this.texture.anisotropy !== anisotropy) {
      this.texture.anisotropy = anisotropy
      this.texture.needsUpdate = true
    }
    this.onChange?.()
  }

  private request(size: DetailResolution, hires: boolean) {
    this.stop()
    this.texture?.dispose()
    this.blockDetail.value = null
    this.blockDetailSize.value = 0
    if (!size) return
    const hit = this.images.get(this.requested)
    if (hit) return this.install(hit.pixels, size, hires)
    const families = hires ? hiresFamilies() : tileFamilies()
    const request = { size, tiles: ATLAS_TILES, families } satisfies DetailRequest
    if ('bake' in this.source) {
      const pixels = hires ? this.source.bake(size, ATLAS_TILES, families) : detailPixels(request)
      return this.install(pixels, size, hires)
    }
    try {
      const worker = this.worker = new Worker(new URL('./materials/detail-texture.worker.ts', import.meta.url), { type: 'module' })
      const finish = (pixels?: Pixels) => {
        if (this.worker !== worker) return
        this.stop()
        if (pixels instanceof Uint8Array && pixels.length === 4 * (hires ? hiresSide(size) : size) ** 2) {
          this.install(pixels, size, hires)
        } else this.fallback()
        this.onChange?.()
      }
      worker.onmessage = event => finish(event.data)
      worker.onerror = worker.onmessageerror = () => finish()
      worker.postMessage({ ...request, hires, version: this.source.version }, [families.buffer])
    } catch {
      this.stop()
      this.fallback()
    }
  }

  private stop() {
    this.worker?.terminate()
    this.worker = undefined
  }

  private fallback() {
    const pixels = detailPixels({ size: 256, tiles: ATLAS_TILES, families: tileFamilies() })
    this.install(pixels, 256, false)
  }

  private install(pixels: Pixels, size: number, hires: boolean) {
    this.images.set(imageKey(size, hires), { pixels })
    const side = hires ? hiresSide(size) : size
    const texture = new DataTexture(pixels, side, side)
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = this.anisotropy
    texture.needsUpdate = true
    this.blockDetail.value = texture
    this.blockDetailSize.value = size
  }

  apply(material: Material, pbr: boolean) {
    applyBlockDetail(material, pbr, this.blockDetail, this.blockDetailSize)
  }
}
