import { torchFlameGlsl, torchGlowGlsl } from 'slop3.js/webgl/torch-flame'
import { AdditiveBlending, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three'

export const TORCH_FLAME = 'Fackelflamme'
export const TORCH_GLOW = 'Fackelschein'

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
  ${torchFlameGlsl}
  void main() {
    gl_FragColor = s3TorchFlame(vUv, time, seed);
  }
`

const glowShader = `
  uniform float time;
  uniform float seed;
  varying vec2 vUv;
  ${torchGlowGlsl}
  void main() {
    gl_FragColor = s3TorchGlow(vUv, time, seed);
  }
`

function layer(width: number, height: number, lift: number, fragmentShader: string, seed: number, order: number) {
  const geometry = new PlaneGeometry(width, height).translate(0, height / 2 - lift, 0)
  const material = new ShaderMaterial({
    name: fragmentShader === flameShader ? TORCH_FLAME : TORCH_GLOW,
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
  flame.name = TORCH_FLAME
  const body = layer(.15, .27, .03, flameShader, seed, 2)
  body.onBeforeRender = () => { clock.value = performance.now() / 1000 }
  flame.add(layer(.46, .46, .14, glowShader, seed, 1), body)
  return flame
}
