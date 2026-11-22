import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'

export function makeAtmosphere() {
  return {
    topColor: { value: new Color() },
    horizon: { value: new Color() },
    sunDirection: { value: new Vector3() },
    daylight: { value: 1 },
    clock: { value: 0 },
  }
}

export const skyLight = `
  uniform vec3 topColor;
  uniform vec3 horizon;
  uniform vec3 sunDirection;
  uniform float daylight;

  vec3 skyRadiance(vec3 ray) {
    float height = max(ray.y, 0.0);
    float facing = max(dot(ray, sunDirection), 0.0);
    float sunAboveHorizon = smoothstep(-0.09, 0.18, sunDirection.y);
    vec3 air = mix(horizon, topColor, pow(height, 0.46));
    air += vec3(0.44, 0.23, 0.09) * pow(facing, 9.0) * sunAboveHorizon;
    air += vec3(1.0, 0.71, 0.41) * pow(facing, 65.0) * sunAboveHorizon * 0.27;
    return air;
  }
`

const skyFragment = `
  ${skyLight}
  uniform float clock;
  uniform bool detailed;
  varying vec3 vDirection;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
      mix(hash(i + vec2(0,1)), hash(i + 1.0), f.x), f.y);
  }

  float cloudShape(vec2 p) {
    mat2 swirl = mat2(1.7, -1.18, 1.18, 1.7);
    return noise(p) * 0.54 + noise(swirl * p + 8.2) * 0.28
      + noise(swirl * swirl * p - 3.4) * 0.12 + noise(p * 7.93) * 0.06;
  }

  void main() {
    vec3 ray = normalize(vDirection);
    float height = max(ray.y, 0.0);
    vec3 color = skyRadiance(ray);
    float facing = dot(ray, sunDirection);
    float sunDisk = smoothstep(0.99956, 0.99970, facing) * smoothstep(-0.04, 0.04, sunDirection.y);
    color += vec3(5.8, 4.15, 2.52) * sunDisk;
    float moonDisk = smoothstep(0.99970, 0.99980, dot(ray, -sunDirection)) * (1.0 - daylight);
    color += vec3(0.52, 0.66, 0.86) * moonDisk;

    vec2 stars = ray.xz / (1.0 + abs(ray.y)) * 258.0;
    float star = smoothstep(0.987, 1.0, hash(floor(stars))) *
      (1.0 - smoothstep(0.01, 0.23, length(fract(stars) - 0.5)));
    color += vec3(0.45, 0.59, 0.78) * star * (1.0 - daylight) * smoothstep(0.05, 0.41, height);

    if (ray.y > 0.015) {
      vec2 drift = vec2(clock * 0.010, -clock * 0.004);
      vec2 p = ray.xz * 1.8 / (height + 0.09) + cameraPosition.xz * 0.022 + drift + vec2(2.5, 5.7);
      float density = cloudShape(p);
      float cloud = smoothstep(0.49, 0.69, density) * smoothstep(0.015, 0.17, height);
      if (cloud > 0.01) {
        float lighting = detailed ? clamp(0.6 + (density - cloudShape(p + sunDirection.xz * 0.24)) * 3.8, 0.0, 1.0) : 0.7;
        vec3 rim = mix(vec3(0.64, 0.76, 0.89), vec3(1.13, 0.88, 0.65), pow(max(facing, 0.0), 6.0));
        vec3 litCloud = mix(vec3(0.33, 0.43, 0.55), rim, lighting);
        vec3 darkCloud = vec3(0.038, 0.058, 0.085) * (0.7 + 0.3 * lighting);
        color = mix(color, mix(darkCloud, litCloud, daylight), cloud * 0.94);
      }
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function makeSky(atmosphere: ReturnType<typeof makeAtmosphere>) {
  const material = new ShaderMaterial({
    name: 'Würfelwild atmosphere',
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false,
    uniforms: { ...atmosphere, detailed: { value: true } },
  })
  const sky = new Mesh(new SphereGeometry(145, 24, 16), material)
  sky.frustumCulled = false
  sky.renderOrder = -100
  return sky
}
