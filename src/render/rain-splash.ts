/** Short, world-space droplets ejected from exposed impact points. */
export const rainSplash = (gridSize: number) => `
  if (splash) {
    vec2 root = cameraPosition.xz + mod(offset.xz * span.xz - cameraPosition.xz + span.xz * 0.5, span.xz) - span.xz * 0.5;
    vec2 rootUV = (floor(root) - origin + 0.5) / ${gridSize}.0;
    float top = texture2D(roof, rootUV).r;
    float tick = clock * mix(1.2, 2.2, offset.z) + offset.y * 57.13;
    float age = fract(tick);
    float t = age * 3.7;
    float angle = offset.y * 301.7 + floor(tick) * 2.37;
    vec2 scatter = vec2(cos(angle), sin(angle)) * mix(.09, .25, offset.x) + wind * .08;
    world = vec3(root.x + scatter.x * t, top + .023 + max(0.0, t * (1.0 - t)) * .66, root.y + scatter.y * t);
    relative = world - cameraPosition;
    ceiling = top - .2;
    life = (1.0 - smoothstep(.61, 1.0, t)) * smoothstep(.0, .075, t) *
      (1.0 - smoothstep(6.0, 13.0, length(relative)));
  }
`
