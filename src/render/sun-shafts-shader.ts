import { cloudDensityShader } from './cloud-density-shader'

export const sunShaftsShader = /* glsl */ `
  ${cloudDensityShader}
  uniform vec2 skyOrigin;
  uniform vec2 cloudDrift;
  uniform vec3 solarCloudDeck;
  uniform vec3 worldSunDirection;

  float cloudLightAt(vec3 point, vec3 sun) {
    float deckY = solarCloudDeck.x + solarCloudDeck.y * .48;
    float height = deckY - point.y;
    if (height <= 0.0) return 0.0;
    vec2 sampleXZ = point.xz + sun.xz * (height / max(.16, sun.y));
    vec2 noiseXZ = (sampleXZ + skyOrigin - cameraPosition.xz - cloudDrift) / 218.0;
    vec2 profile = s3CloudProfile(cloudNoise, vec3(noiseXZ.x, .48 * 1.02 + .23, noiseXZ.y));
    return 1.0 - smoothstep(.008, .36, s3CloudDensity(profile, .48, solarCloudDeck.z));
  }

  vec3 sunShafts(vec3 ray) {
    float facing = dot(ray, worldSunDirection);
    float cover = solarCloudDeck.z;
    float solarHeight = worldSunDirection.y;
    float light = visibleSunFraction(solarHeight) * (1.0 - solarVeil) * (1.0 - smoothstep(.40, .85, weatherMist));
    float openings = smoothstep(.12, .44, cover) * (1.0 - smoothstep(.66, .93, cover));
    float cone = smoothstep(.67, .88, facing);
    float deckY = solarCloudDeck.x + solarCloudDeck.y * .48;
    if (cone <= .0 || light * openings < .006 || cameraPosition.y >= deckY) return vec3(0.0);

    // Integrate the lit air below the same animated cloud deck drawn by the cloud volumes.
    int steps = weatherDetail > 1.0 ? 6 : weatherDetail > 0.0 ? 5 : 3;
    float travel = min(1530.0, (deckY - cameraPosition.y) / max(.02, ray.y));
    float illuminated = 0.0;
    for (int sampleIndex = 0; sampleIndex < 6; sampleIndex++) {
      if (sampleIndex >= steps) break;
      float along = (float(sampleIndex) + .58) / float(steps);
      vec3 point = cameraPosition + ray * travel * (.22 + along * .78);
      illuminated += cloudLightAt(point, worldSunDirection);
    }
    vec3 radial = ray - worldSunDirection * facing;
    float radius = length(radial);
    vec3 flank = 440.0 * radial / max(.03, radius);
    vec3 fork = cameraPosition + worldSunDirection * 850.0 + flank;
    fork.y = min(fork.y, deckY - 28.0);
    float gap = cloudLightAt(fork, worldSunDirection);
    float beam = pow(clamp(illuminated / float(steps), 0.0, 1.0), 3.7);
    beam *= mix(1.0, mix(.21, 1.0, gap), smoothstep(.04, .22, radius));
    float airPath = smoothstep(15.0, 660.0, travel);
    float twilight = lowSun(solarHeight);
    float scattering = pow(max(0.0, facing), 5.5) * cone * airPath * light * openings;
    return mix(vec3(.69, .56, .39), vec3(1.39, .57, .18), twilight) * beam * scattering * mix(.20, 1.04, twilight);
  }
`
