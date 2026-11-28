import { AdditiveBlending, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three'

const clock = { value: 0 }

const billboard = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    center.xy += position.xy * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * center;
  }
`

const flameShader = `
  uniform float time;
  uniform float seed;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
  }

  void main() {
    float t = time + seed;
    float y = vUv.y;
    float n = noise(vec2(vUv.x * 4.0, y * 3.0 - t * 3.1)) * 0.6 + noise(vec2(vUv.x * 9.0 + 3.7, y * 7.0 - t * 5.3)) * 0.4;
    float x = (vUv.x - 0.5) * 2.0 + (n - 0.5) * 0.55 * y + sin(t * 2.3 + y * 3.1) * 0.08 * y;
    float width = smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.12, 0.95, y + (n - 0.5) * 0.38));
    float body = 1.0 - smoothstep(width * 0.45, width + 0.02, abs(x));
    float core = 1.0 - smoothstep(0.0, width * 0.5, abs(x) + y * 0.42);
    vec3 color = mix(vec3(0.95, 0.24, 0.04), vec3(1.0, 0.66, 0.22), body);
    color = mix(color, vec3(1.0, 0.93, 0.72), core);
    float alpha = body * (1.0 - smoothstep(0.5, 1.0, y) * 0.5);
    gl_FragColor = vec4(color * 1.7, alpha);
  }
`

const glowShader = `
  uniform float time;
  uniform float seed;
  varying vec2 vUv;
  void main() {
    float flicker = 0.86 + sin(time * 13.0 + seed) * 0.06 + sin(time * 7.3 + seed * 2.0) * 0.08;
    float falloff = exp(-dot(vUv - vec2(0.5, 0.42), vUv - vec2(0.5, 0.42)) * 16.0);
    gl_FragColor = vec4(vec3(1.0, 0.55, 0.2), falloff * 0.32 * flicker);
  }
`

function layer(width: number, height: number, lift: number, fragmentShader: string, seed: number, order: number) {
  const geometry = new PlaneGeometry(width, height).translate(0, height / 2 - lift, 0)
  const material = new ShaderMaterial({
    uniforms: { time: clock, seed: { value: seed } }, vertexShader: billboard, fragmentShader,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  })
  const mesh = new Mesh(geometry, material)
  mesh.renderOrder = order
  mesh.frustumCulled = false
  return mesh
}

/**
 * Billboarded torch flame with a soft halo; the flame body is shaped and animated in the shader.
 * `seed` desynchronizes neighbouring torches.
 */
export function torchFlame(seed = 0) {
  const flame = new Group()
  flame.name = 'Fackelflamme'
  const body = layer(.15, .27, .03, flameShader, seed, 2)
  body.onBeforeRender = () => { clock.value = performance.now() / 1000 }
  flame.add(layer(.46, .46, .14, glowShader, seed, 1), body)
  return flame
}
