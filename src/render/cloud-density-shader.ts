export const cloudDensityShader = /* glsl */ `
  uniform highp sampler3D cloudNoise;

  vec2 cloudNoiseProfile(vec3 p) {
    float broad = texture(cloudNoise, (p + 14.0) / 64.0).r;
    float fine = texture(cloudNoise, (p * 2.85 - 6.7) / 64.0).r;
    return vec2(broad, broad * .69 + fine * .31);
  }

  float cloudDensity(vec2 profile, float height, float cover) {
    float shape = smoothstep(0.0, .22, height) * (1.0 - smoothstep(.45 + profile.x * .22, 1.0, height));
    float lower = mix(.75, .23, cover);
    return smoothstep(lower, lower + .19, profile.y) * shape;
  }
`
