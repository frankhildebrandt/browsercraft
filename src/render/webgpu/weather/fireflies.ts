import type { Node } from 'three/webgpu'
import { cameraPosition, normalWorldGeometry, positionWorld, renderGroup, uniform, vec3, wgslFn } from 'three/tsl'
import { swarmGlowWgsl } from 'slop3.js/webgpu/firefly-light'
import { FIREFLY_RANGE } from '../../firefly-clusters'
import { PRECIPITATION_GRID, type Precipitation } from '../../precipitation'
import { dataTexture, renderFloat } from 'slop3.js/three/render-uniforms'

export const glowWgsl = swarmGlowWgsl({ grid: PRECIPITATION_GRID, range: FIREFLY_RANGE })
const glow = wgslFn<Node[]>(glowWgsl)

export function fireflyLight({ ground, fireflies }: Precipitation) {
  const u = fireflies.uniforms
  return vec3(glow(positionWorld, normalWorldGeometry, cameraPosition, uniform(u.fireflyOrigin.value).setGroup(renderGroup),
    renderFloat(() => u.fireflyClock.value), renderFloat(() => u.fireflyGlowStrength.value), dataTexture(ground.mistFloor.value)))
}
