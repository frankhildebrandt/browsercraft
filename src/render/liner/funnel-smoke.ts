import { billboardQuads } from 'slop3.js/geometry/billboards'
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector2 } from 'three'
import { hashAt } from '../../world/noise'

export const FUNNEL_SMOKE = 'Schornsteinrauch'

const PUFFS = 40

const vertexShader = `
  attribute vec2 corner;
  attribute vec2 puff;
  uniform float smokeClock;
  uniform vec2 smokeWind;
  varying vec2 vCorner;
  varying float vAge;
  varying float vSeed;

  void main() {
    float age = fract(smokeClock * .034 + puff.x);
    float rise = 1.0 - exp(-age * 2.4);
    float carried = age * age * 74.0 + age * 9.0;
    vec3 sway = vec3(sin(puff.y * 41.0 + age * 5.0), 0.0, cos(puff.y * 29.0 + age * 4.0)) * age * 3.4;
    vec3 centre = vec3(smokeWind.x * carried, rise * 30.0 + age * 9.0, smokeWind.y * carried) + sway;
    vec4 view = modelViewMatrix * vec4(centre, 1.0);
    float turn = puff.y * 6.2832 + age * (puff.y - .5) * 2.6;
    vec2 spun = vec2(corner.x * cos(turn) - corner.y * sin(turn), corner.x * sin(turn) + corner.y * cos(turn));
    view.xy += spun * mix(2.1, 15.0, sqrt(age));
    gl_Position = projectionMatrix * view;
    vCorner = corner;
    vAge = age;
    vSeed = puff.y;
  }
`

const fragmentShader = `
  uniform float smokeClock;
  uniform float smokeLight;
  uniform float smokeDensity;
  varying vec2 vCorner;
  varying float vAge;
  varying float vSeed;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y);
  }

  void main() {
    vec2 p = vCorner * 1.7 + vSeed * 19.0;
    float billow = noise(p + smokeClock * .11) * .62 + noise(p * 2.3 - smokeClock * .17) * .38;
    float edge = length(vCorner) + (billow - .5) * .62;
    float body = 1.0 - smoothstep(.36, 1.0, edge);
    float life = smoothstep(0.0, .05, vAge) * (1.0 - smoothstep(.5, 1.0, vAge));
    vec3 soot = mix(vec3(.055, .05, .048), vec3(.44, .43, .42), smoothstep(0.0, .8, vAge));
    float lit = .55 + .45 * smoothstep(-.6, .7, vCorner.y + (billow - .5));
    gl_FragColor = vec4(soot * lit * smokeLight, body * life * mix(.8, .3, vAge) * smokeDensity);
  }
`

function puffs() {
  const { corners, phases, indices } = billboardQuads(PUFFS, i => hashAt(i, 7, 0, 1912), .7)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(PUFFS * 12), 3))
  geometry.setAttribute('corner', new BufferAttribute(corners, 2))
  geometry.setAttribute('puff', new BufferAttribute(phases, 2))
  geometry.setIndex(new BufferAttribute(indices, 1))
  return geometry
}

/**
 * Coal smoke of a funnel under steam. Every puff is a camera-facing quad whose rise, drift, growth and billowing
 * edge are computed in the shader from one clock, so a plume costs one draw call and no per-frame uploads.
 */
export class FunnelSmoke {
  private readonly uniforms = {
    smokeClock: { value: 0 }, smokeWind: { value: new Vector2(.2, .1) }, smokeLight: { value: 1 }, smokeDensity: { value: 1 },
  }
  private readonly material = new ShaderMaterial({
    name: FUNNEL_SMOKE, uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
  })

  /** A plume rising from the layer-local point. */
  plume(x: number, y: number, z: number) {
    const mesh = new Mesh(puffs(), this.material)
    mesh.name = FUNNEL_SMOKE
    mesh.position.set(x, y, z)
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    return mesh
  }

  /** Whether the plumes show at all. */
  set rising(visible: boolean) { this.material.visible = visible }

  /** Lean the plumes with the wind; even in a calm the harbour draught carries them a little. `density` thins them. */
  update(time: number, daylight: number, east: number, south: number, density = 1) {
    const strength = Math.hypot(east, south)
    const lean = Math.min(1, Math.max(.22, strength)) / (strength || 1)
    this.uniforms.smokeClock.value = time
    this.uniforms.smokeWind.value.set(strength ? east * lean : .2, strength ? south * lean : .1)
    this.uniforms.smokeLight.value = .1 + .9 * daylight
    this.uniforms.smokeDensity.value = density
  }
}
