import { strandSheenGlsl } from 'slop3.js/webgl/strand-sheen'

/** Use the first directional light and the painted detail map to highlight selected atlas regions. */
export function withHairSheen(fragment: string, mask = 'true', strength = 1) {
  return fragment
    .replace('#include <common>', `#include <common>\n${strandSheenGlsl}`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        if (${mask}) {
          vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          vec3 sheen = s3StrandSheen(normal, up, normalize(vViewPosition), directionalLights[0].direction,
            texture2D(map, vMapUv).g, diffuseColor.rgb, directionalLights[0].color);
          reflectedLight.directSpecular += sheen * ${strength.toFixed(2)};
        }
      #endif`)
}
