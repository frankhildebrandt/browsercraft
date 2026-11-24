import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ShaderChunk } from 'three'
import type { Material } from 'three'
import { blockRegistry } from '../blocks/catalog'
import type { AudioMaterial } from '../blocks/block-audio'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, faceTile } from '../world/tiles'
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

const sampling = /* glsl */ `
  uniform sampler2D blockDetail;
  uniform float blockDetailSize;

  float detailGrainValue(vec2 uv, vec2 dx, vec2 dy, int family) {
    vec3 grain = textureGrad(blockDetail, uv, dx, dy).rgb;
    return grain[family - 1] - 0.5;
  }
`

const surface = (pbr: boolean) => /* glsl */ `
  #include <map_fragment>
  ${pbr ? 'vec2 microNormal = vec2(0.0);' : ''}
  #ifdef USE_MAP
    if (blockDetailSize > 0.0) {
      vec2 atlasUV = vec2(vMapUv.x, 1.0 - vMapUv.y);
      ivec2 tile = ivec2(floor(atlasUV * ${ATLAS_TILES}.0));
      vec2 uv = (atlasUV * ${ATLAS_SIZE}.0 - vec2(tile) * ${TILE_STRIDE}.0 - ${TILE_GUTTER}.0) / ${TILE_RESOLUTION}.0;
      vec2 dx = dFdx(atlasUV) * ${(ATLAS_SIZE / TILE_RESOLUTION).toFixed(3)};
      vec2 dy = dFdy(atlasUV) * ${(ATLAS_SIZE / TILE_RESOLUTION).toFixed(3)};
      float weight = 1.0 - smoothstep(0.009, 0.045, max(length(dx), length(dy)));
      if (weight > 0.0) {
        int family = int(texelFetch(blockDetail, tile, 0).a * 255.0 + 0.5);
        if (family > 0 && family <= 3) {
          float grain = detailGrainValue(uv, dx, dy, family);
          diffuseColor.rgb *= 1.0 + grain * weight * 0.45;
          ${pbr ? `
            vec2 offset = vec2(1.0 / blockDetailSize, 0.0);
            float right = detailGrainValue(uv + offset, dx, dy, family);
            float upper = detailGrainValue(uv - offset.yx, dx, dy, family);
            microNormal = (vec2(grain - right, grain - upper)) * weight * 1.7;
          ` : ''}
        }
      }
    }
  #endif
`

const packedNormal = ShaderChunk.normal_fragment_maps.replace(
  'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
  `vec2 slope = packedBlockSurface.rg * 2.0 - 1.0;
   vec3 mapN = vec3(slope + microNormal, sqrt(max(0.0, 1.0 - dot(slope, slope))));`,
)

/** Share one optional detail texture without adding a sampler to the PBR texture budget. */
export class BlockSurfaceDetail {
  private readonly blockDetail = { value: null as DataTexture | null }
  private readonly blockDetailSize = { value: 0 }
  private requested: DetailResolution = 0
  private worker?: Worker
  private anisotropy = 4

  constructor(private readonly background: boolean) {}

  get resolution() { return this.blockDetailSize.value }

  select(size: DetailResolution, anisotropy: number) {
    this.anisotropy = anisotropy
    if (size === this.requested) {
      const texture = this.blockDetail.value
      if (texture && texture.anisotropy !== anisotropy) {
        texture.anisotropy = anisotropy
        texture.needsUpdate = true
      }
      return
    }
    this.requested = size
    this.worker?.terminate()
    this.worker = undefined
    this.blockDetail.value?.dispose()
    this.blockDetail.value = null
    this.blockDetailSize.value = 0
    if (!size) return
    const request = { size, tiles: ATLAS_TILES, families: tileFamilies() } satisfies DetailRequest
    if (!this.background || typeof Worker === 'undefined') {
      this.install(detailPixels(request), size)
      return
    }
    try {
      const worker = this.worker = new Worker(new URL('./materials/detail-texture.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<Uint8Array<ArrayBuffer>>) => {
        if (this.worker !== worker) return
        worker.terminate()
        this.worker = undefined
        this.install(data, size)
      }
      worker.onerror = worker.onmessageerror = () => {
        if (this.worker !== worker) return
        worker.terminate()
        this.worker = undefined
        this.fallback()
      }
      worker.postMessage(request, [request.families.buffer])
    } catch {
      this.worker?.terminate()
      this.worker = undefined
      this.fallback()
    }
  }

  private fallback() {
    const pixels = detailPixels({ size: 256, tiles: ATLAS_TILES, families: tileFamilies() })
    this.install(pixels, 256)
  }

  private install(pixels: Uint8Array<ArrayBuffer>, size: number) {
    const texture = new DataTexture(pixels, size, size)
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
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey.bind(material)
    material.customProgramCacheKey = () => `${key()}|block-detail-${pbr ? 'pbr' : 'classic'}`
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer)
      Object.assign(shader.uniforms, { blockDetail: this.blockDetail, blockDetailSize: this.blockDetailSize })
      shader.fragmentShader = sampling + shader.fragmentShader.replace('#include <map_fragment>', surface(pbr))
      if (pbr) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <roughnessmap_fragment>', `vec3 packedBlockSurface = texture2D(normalMap, vNormalMapUv).rgb;
            float roughnessFactor = roughness * packedBlockSurface.b;`)
          .replace('#include <normal_fragment_maps>', packedNormal)
      }
    }
  }
}
