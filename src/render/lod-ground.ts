import { DataTexture, LinearFilter, RGFormat, RGBAFormat, Vector2 } from 'three'
import type { Material } from 'three'
import { blocks } from '../blocks/catalog'
import { decorativeBlocks } from '../blocks/definitions/decoration/catalog'
import { forageBlocks } from '../blocks/definitions/forage/catalog'
import { geologicalBlocks } from '../blocks/definitions/geology/catalog'
import { terrainBlocks } from '../blocks/definitions/terrain/catalog'
import { FloraBlock } from '../blocks/families/flora-block'
import { Block } from '../world/block-ids'
import { MIN_Y } from '../world/grid'
import type { TerrainAppearance } from '../world/terrain-appearance'
import { ATLAS_TILES, faceTile, forageTile } from '../world/tiles'
import type { LodCoverage } from './lod-coverage'
import { detailGrainShader, detailRangeShader } from './detail-range'
import type { DetailRange } from './detail-range'
import { TerrainRayShadows } from './terrain-ray-shadows'

function materialColors(palette: Uint8Array) {
  const pixels = new Uint8Array(ATLAS_TILES ** 2 * 4)
  for (let i = 0; i < palette.length / 3; i++) pixels.set(palette.subarray(i * 3, i * 3 + 3), i * 4)
  const natural = [Block.Meadow, Block.Earth, Block.Stone, Block.Sand, Block.Log, Block.Leaves,
    ...terrainBlocks.map(({ id }) => id), ...geologicalBlocks.map(({ id }) => id)]
  for (const id of natural) {
    const block = blocks[id]
    if (block.light) continue
    for (const face of [-1, 0, 1]) pixels[faceTile(id, face) * 4 + 3] = block.tree ? 128 : 255
  }
  for (const plant of decorativeBlocks) {
    if (!(plant instanceof FloraBlock) || plant.aquatic) continue
    for (const face of [-1, 0, 1]) pixels[faceTile(plant.id, face) * 4 + 3] = 64
  }
  for (const plant of forageBlocks) pixels[forageTile(plant.id) * 4 + 3] = 64
  const texture = new DataTexture(pixels, ATLAS_TILES, ATLAS_TILES, RGBAFormat)
  texture.needsUpdate = true
  return texture
}

const sampling = (detail: boolean) => /* glsl */ `
  varying vec3 lodPosition;
  uniform bool lodGroundActive;
  uniform sampler2D lodEdge;
  uniform sampler2D lodAlbedo;
  uniform sampler2D lodElevation;
  ${detail ? 'uniform vec2 islandSize; uniform vec2 islandOrigin;' : ''}
  uniform vec2 lodSamples;
  uniform float lodSpacing;

  float surfaceHeight(vec2 uv) {
    return dot(texture2D(lodElevation, uv).rg, vec2(255.0, 65280.0)) ${MIN_Y < 0 ? '-' : '+'} ${Math.abs(MIN_Y)}.0;
  }

  vec3 surfaceNormal(vec2 uv) {
    vec2 pixel = 1.0 / lodSamples;
    float dx = surfaceHeight(uv + vec2(pixel.x, 0.0)) - surfaceHeight(uv - vec2(pixel.x, 0.0));
    float dz = surfaceHeight(uv + vec2(0.0, pixel.y)) - surfaceHeight(uv - vec2(0.0, pixel.y));
    return normalize(mat3(viewMatrix) * vec3(-dx, 2.0 * lodSpacing, -dz));
  }

  float terrainEdge(vec2 uv) {
    return 1.0 - smoothstep(0.04, 0.88, abs(texture2D(lodEdge, uv).r * 2.0 - 1.0));
  }
`

/** Give both meshes the same albedo and gentle slope lighting at the join. */
export class LodGround {
  private readonly uniforms
  readonly rayShadows: TerrainRayShadows

  constructor(coverage: LodCoverage, palette: Uint8Array, private readonly detail: DetailRange) {
    this.uniforms = {
      lodGroundActive: { value: false }, lodEdge: coverage.edge, ...coverage.projection,
      lodSamples: { value: new Vector2(1, 1) }, lodSpacing: { value: 1 }, lodAlbedo: { value: null as DataTexture | null }, lodElevation: { value: null as DataTexture | null },
      lodVoxelColors: { value: materialColors(palette) },
    }
    const { lodElevation, islandOrigin, islandSize, lodSamples, lodSpacing } = this.uniforms
    this.rayShadows = new TerrainRayShadows({ lodElevation, rayMapOrigin: islandOrigin,
      rayMapSize: islandSize, rayMapSamples: lodSamples, rayMapSpacing: lodSpacing })
  }

  setActive(active: boolean) { this.uniforms.lodGroundActive.value = active && this.uniforms.lodAlbedo.value !== null }

  setAppearance(appearance?: TerrainAppearance) {
    const { lodAlbedo, lodElevation, lodSamples, lodSpacing } = this.uniforms
    lodAlbedo.value?.dispose()
    lodElevation.value?.dispose()
    lodAlbedo.value = lodElevation.value = null
    this.setActive(false)
    if (!appearance) return
    const { side, rows, spacing, albedo, elevation } = appearance
    lodSamples.value.set(side, rows)
    lodSpacing.value = spacing
    lodAlbedo.value = new DataTexture(albedo, side, rows, RGBAFormat)
    lodElevation.value = new DataTexture(elevation, side, rows, RGFormat)
    for (const texture of [lodAlbedo.value, lodElevation.value]) {
      texture.minFilter = texture.magFilter = LinearFilter
      texture.needsUpdate = true
    }
  }

  apply(material: Material, detail: boolean) {
    const previous = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      previous.call(material, shader, renderer)
      Object.assign(shader.uniforms, this.uniforms)
      if (detail) Object.assign(shader.uniforms, this.detail.uniforms)
      shader.vertexShader = 'varying vec3 lodPosition;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        lodPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `)
      shader.fragmentShader = sampling(detail) + (detail ? `${detailRangeShader}\n${detailGrainShader}\nuniform sampler2D lodVoxelColors;\n` : '') + shader.fragmentShader
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          float groundBlend = 0.0;
          float reliefBlend = 0.0;
          vec2 groundUV = vec2(0.0);
          if (lodGroundActive${detail ? ' && voxelDaylight > 0.35' : ''}) {
            vec2 islandLocal = lodPosition.xz - islandOrigin;
            vec2 mapUV = islandLocal / islandSize;
            float streamEdge = terrainEdge(mapUV);
            float cameraDistance = distance(detailEye, lodPosition);
            float rangeOffset = cameraDistance - detailRadius;
            float sphereEdge = detailTransitionWeight(abs(rangeOffset));
            ${detail ? `
              float fade = detailFade(cameraDistance);
              float edge = max(max(streamEdge, sphereEdge), fade);
            ` : `
              float covered = texture2D(chunkCoverage, mapUV).r;
              float edge = max(streamEdge * detailTransitionWeight(rangeOffset), sphereEdge * covered);
            `}
            if (edge > 0.0) {
              groundUV = (islandLocal / lodSpacing + 0.5) / lodSamples;
              ${detail ? `
                float distanceFade = smoothstep(16.0, 32.0, cameraDistance);
                vec2 atlasCell = floor(vec2(vMapUv.x, 1.0 - vMapUv.y) * ${ATLAS_TILES}.0);
                vec4 appearance = texture2D(lodVoxelColors, (atlasCell + 0.5) / ${ATLAS_TILES}.0);
                if (appearance.a > 0.75) {
                  float difference = abs(surfaceHeight(groundUV) - lodPosition.y);
                  float matchesTerrain = 1.0 - smoothstep(20.0, 44.0, difference);
                  float terrainFade = fade * matchesTerrain;
                  if (terrainFade > 0.0 && detailGrain() < terrainFade) discard;
                  float surfaceBlend = edge * distanceFade * (1.0 - smoothstep(2.0, 14.0, difference));
                  groundBlend = max(sqrt(fade) * matchesTerrain, surfaceBlend);
                  reliefBlend = groundBlend;
                } else if (appearance.a > 0.4) {
                  if (fade > 0.0 && detailGrain() < fade) discard;
                  reliefBlend = 0.75 * edge * distanceFade;
                  diffuseColor.rgb = mix(diffuseColor.rgb, appearance.rgb * vColor.rgb, reliefBlend);
                } else if (appearance.a > 0.0) {
                  if (detailGrain() < max(fade, streamEdge * distanceFade)) discard;
                }
              ` : 'groundBlend = edge;'}
              if (groundBlend > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(lodAlbedo, groundUV).rgb, groundBlend * ${detail ? '0.64' : '0.94'});
            }
          }
        `)
        .replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          ${detail ? 'if (reliefBlend > 0.0) normal = normalize(mix(normal, nonPerturbedNormal, reliefBlend));' : ''}
          if (groundBlend > 0.0) normal = normalize(mix(normal, surfaceNormal(groundUV), groundBlend * 0.86));
        `)
      if (detail) shader.fragmentShader = shader.fragmentShader
        .replace('directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity,',
          'directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity * (1.0 - reliefBlend),')
        .replace('#include <transmission_fragment>', `
          #include <transmission_fragment>
          totalSpecular *= 1.0 - reliefBlend;
        `)
    }
  }
}
