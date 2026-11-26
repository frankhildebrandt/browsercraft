export type FilmLook = 'off' | 'analog' | 'tealOrange' | 'bleach' | 'nordic'

/**
 * Display-space color looks as GLSL bodies of `vec3 filmLook(vec3 color)`, applied after the tone curve. Each look
 * is a few analytic operations, so it needs no lookup texture.
 */
const looks: Record<FilmLook, string> = {
  off: 'return color;',
  analog: /* glsl */ `
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(vec3(luma), color, 0.9);
    color += vec3(0.025, 0.018, 0.0) * (1.0 - luma) + vec3(0.03, 0.012, -0.02) * luma;
    color = mix(color, color * color * (3.0 - 2.0 * color), 0.35);
    return color * vec3(1.02, 1.0, 0.95) + 0.015;`,
  tealOrange: /* glsl */ `
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    vec3 shadows = mix(color, vec3(0.0, 0.32, 0.38) * (luma * 1.6 + 0.05), 0.32 * (1.0 - luma));
    vec3 split = mix(shadows, vec3(1.0, 0.62, 0.32) * (luma * 1.2 + 0.08), 0.26 * luma);
    float graded = dot(split, vec3(0.2126, 0.7152, 0.0722));
    return mix(vec3(graded), split, 1.12);`,
  bleach: /* glsl */ `
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    vec3 overlay = mix(2.0 * color * luma, 1.0 - 2.0 * (1.0 - color) * (1.0 - luma), step(0.5, vec3(luma)));
    return mix(color, mix(vec3(luma), overlay, 0.55), 0.65);`,
  nordic: /* glsl */ `
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(vec3(luma), color, 0.72) * vec3(0.93, 0.99, 1.07);
    return color * 0.95 + vec3(0.03, 0.04, 0.06) * (1.0 - luma);`,
}

/** GLSL for `vec3 filmLook(vec3 color)` in display space. */
export function filmLookShader(look: FilmLook) {
  return `vec3 filmLook(vec3 color) {\n${looks[look]}\n}`
}
