/** Inner and outer angular radius in degrees of the primary rainbow around the antisolar point; red lies outside. */
export const RAINBOW_PRIMARY = [40.2, 42.4] as const
/** Inner and outer angular radius in degrees of the fainter secondary bow; its colours are reversed. */
export const RAINBOW_SECONDARY = [50.5, 53.8] as const

const degrees = (value: number) => value.toFixed(1)

/** Angular radius in degrees of the ice-crystal halo around the sun, where its sun dogs sit too. */
export const SUN_HALO = 22

/**
 * GLSL sky light of sun showers, ice-crystal haze and sheet lightning. Needs `sunDirection`, `lightningHeading`,
 * `stormFlash` and `cloudiness` in scope. `rainbowLight` adds a primary bow with red outside, a brighter disc inside it and a reversed secondary bow;
 * `sunHalo` draws a 22° ring with a red inner rim and two sun dogs beside the sun while diamond dust glitters;
 * `sheetGlow` lights a cloud bank on the horizon from inside instead of drawing a bolt.
 */
export const weatherSkyShader = `
  uniform float rainbow;
  uniform float sheetLightning;
  uniform float halo;

  // Spectral colour from violet (0) to red (1), dimmed towards both ends.
  vec3 rainbowSpectrum(float red) {
    float hue = (1.0 - red) * .76;
    vec3 color = clamp(abs(fract(hue + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
    return color * sqrt(max(sin(red * 3.14159), 0.0));
  }

  // Position across a bow from its inner (0) to its outer (1) rim, and a soft mask that is 0 outside it.
  vec2 bowBand(float angle, float inner, float outer, float soft) {
    float across = (angle - inner) / (outer - inner);
    float edge = soft / (outer - inner);
    return vec2(across, smoothstep(0.0, edge, across) * smoothstep(0.0, edge, 1.0 - across));
  }

  vec3 rainbowLight(vec3 ray) {
    if (rainbow < .01 || ray.y < -.02) return vec3(0.0);
    float angle = degrees(acos(clamp(dot(ray, -sunDirection), -1.0, 1.0)));
    float soft = max(.25, fwidth(angle) * 1.5);
    vec2 primary = bowBand(angle, ${degrees(RAINBOW_PRIMARY[0])}, ${degrees(RAINBOW_PRIMARY[1])}, soft);
    vec2 secondary = bowBand(angle, ${degrees(RAINBOW_SECONDARY[0])}, ${degrees(RAINBOW_SECONDARY[1])}, soft);
    vec3 bow = rainbowSpectrum(primary.x) * primary.y * .5 + rainbowSpectrum(1.0 - secondary.x) * secondary.y * .17;
    float inside = (1.0 - smoothstep(${degrees(RAINBOW_PRIMARY[0] - 3)}, ${degrees(RAINBOW_PRIMARY[0])}, angle)) * .04;
    float foot = smoothstep(-.02, .05, ray.y) * (1.0 - smoothstep(.5, .95, ray.y) * .55);
    return (bow + vec3(inside)) * rainbow * foot;
  }

  vec3 sunHalo(vec3 ray) {
    float sunUp = smoothstep(-.02, .1, sunDirection.y);
    if (halo * sunUp < .01) return vec3(0.0);
    float angle = degrees(acos(clamp(dot(ray, sunDirection), -1.0, 1.0)));
    float ring = smoothstep(${SUN_HALO - .8}, ${SUN_HALO}.0, angle) * exp(-max(angle - ${SUN_HALO}.0, 0.0) * .8);
    vec3 color = mix(vec3(1.0, .5, .3), vec3(.92, .96, 1.05), smoothstep(${SUN_HALO}.0, ${SUN_HALO + 1.5}, angle)) * ring * .17;
    float level = exp(-pow((ray.y - sunDirection.y) * 16.0, 2.0));
    float dogs = exp(-pow((angle - ${SUN_HALO + .6}) * 1.2, 2.0)) * level;
    return (color + vec3(1.15, .92, .74) * dogs * .42) * halo * sunUp;
  }

  vec3 sheetGlow(vec3 ray) {
    if (sheetLightning < .01 || stormFlash < .01) return vec3(0.0);
    float forward = dot(normalize(ray.xz + vec2(1e-4)), lightningHeading);
    float bank = exp(-max(ray.y, 0.0) * 7.5) * smoothstep(-.02, .04, ray.y);
    float spread = smoothstep(-.1, .85, forward);
    return vec3(.86, .66, 1.12) * bank * spread * (.35 + cloudiness) * stormFlash * sheetLightning * 2.2;
  }
`
