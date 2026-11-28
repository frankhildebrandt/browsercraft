/**
 * Stylized strand highlight after Kajiya and Kay: the strands run down the head (view-space up projected
 * onto the surface), and the detail map shifts the band so it breaks into painted-looking clumps.
 * It follows the first directional light, so it fades with the sun instead of glowing at night.
 */
export const hairSheen = `
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 strandUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 strand = normalize(strandUp - normal * dot(normal, strandUp) + vec3(1e-4));
    float shift = (texture2D(map, vMapUv).g - 0.9) * 1.6;
    vec3 shifted = normalize(strand + normal * shift);
    vec3 halfway = normalize(directionalLights[0].direction + normalize(vViewPosition));
    float along = dot(shifted, halfway);
    float band = sqrt(max(0.0, 1.0 - along * along));
    float sheen = pow(band, 20.0) * 0.22 + pow(band, 6.0) * 0.06;
    float facing = max(dot(normal, directionalLights[0].direction), 0.0);
    reflectedLight.directSpecular += directionalLights[0].color * mix(vec3(1.0, 0.95, 0.85), diffuseColor.rgb * 2.5, 0.7) * sheen * facing;
  }
  #endif
`
