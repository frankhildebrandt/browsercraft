const PLANET_RADIUS = 6_371_000
export const SUN_DISK_RADIUS = .027

export function seaHorizon(heightAboveSea: number) {
  return -Math.sqrt(2 * Math.max(0, heightAboveSea) / PLANET_RADIUS)
}

export const solarHorizonShader = /* glsl */ `
  uniform float seaHorizon;
  const float sunDiskRadius = ${SUN_DISK_RADIUS};

  float lowSun(float elevation) {
    return 1.0 - smoothstep(.015, .43, elevation);
  }

  float visibleSunFraction(float elevation) {
    return smoothstep(seaHorizon - sunDiskRadius, seaHorizon + sunDiskRadius, elevation);
  }

  float distantSeaMask(float elevation) {
    return 1.0 - smoothstep(seaHorizon - .0013, seaHorizon + .0013, elevation);
  }
`
