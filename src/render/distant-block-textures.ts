import type { MeshLambertMaterial, Texture } from 'three'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE } from '../world/tiles'
import { alpineRockShader } from './alpine-rock-palette'
import type { AlpineRockPalette } from './alpine-rock-palette'

/** Repeat one texture per block across merged faces, fading to the average once texels become too small. */
export function distantBlockTextures(material: MeshLambertMaterial, atlas: Texture, enabled: { value: boolean },
  rock: AlpineRockPalette, transition = false) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.uniforms.distantBlockAtlas = { value: atlas }
    shader.uniforms.showDistantBlockTextures = enabled
    Object.assign(shader.uniforms, rock.uniforms)
    shader.vertexShader = `
      attribute float constructionTile;
      attribute float constructionShade;
      varying vec2 distantBlockUV;
      varying vec2 distantBlockMaterial;
      ${transition ? 'attribute float textureWeight; varying float distantTextureWeight;' : ''}
    ` + shader.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      distantBlockUV = abs(normal.y) >= 0.5 ? position.xz : abs(normal.x) >= 0.5 ? position.zy : position.xy;
      distantBlockMaterial = vec2(constructionTile, constructionShade);
      ${transition ? 'distantTextureWeight = textureWeight;' : ''}
    `)
    shader.fragmentShader = alpineRockShader + `
      uniform sampler2D distantBlockAtlas;
      uniform bool showDistantBlockTextures;
      varying vec2 distantBlockUV;
      varying vec2 distantBlockMaterial;
      ${transition ? 'varying float distantTextureWeight;' : ''}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if (showDistantBlockTextures) {
        vec2 dx = dFdx(distantBlockUV), dy = dFdy(distantBlockUV);
        float detail = (1.0 - smoothstep(0.28, 0.9, max(length(dx), length(dy))))${transition ? ' * distantTextureWeight' : ''};
        if (detail > 0.0) {
          float tile = floor(distantBlockMaterial.x + 0.5);
          vec2 cell = vec2(mod(tile, ${ATLAS_TILES}.0), floor(tile / ${ATLAS_TILES}.0));
          vec2 pixel = cell * ${TILE_STRIDE}.0 + ${TILE_GUTTER}.0 + vec2(fract(distantBlockUV.x), 1.0 - fract(distantBlockUV.y)) * ${TILE_RESOLUTION}.0;
          vec2 atlasUV = vec2(pixel.x, ${ATLAS_SIZE}.0 - pixel.y) / ${ATLAS_SIZE}.0;
          float gradScale = ${TILE_RESOLUTION}.0 / ${ATLAS_SIZE}.0;
          vec4 texel = textureGrad(distantBlockAtlas, atlasUV, dx * gradScale, dy * gradScale);
          ${transition ? '' : 'if (detail > 0.5 && texel.a < 0.5) discard;'}
          diffuseColor.rgb = mix(diffuseColor.rgb, alpineRockColor(texel.rgb, cell) * distantBlockMaterial.y, detail);
        }
      }
    `)
  }
}
