import type { Node } from 'three/webgpu'
import { cameraPosition, output, positionWorld, renderGroup, screenCoordinate, uniform, wgslFn } from 'three/tsl'
import { groundMistWgsl } from 'slop3.js/webgpu/ground-mist'
import type { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { HEIGHT } from '../../../world/grid'
import { OCEAN_SURFACE } from '../../../world/ocean'
import type { GroundMist } from '../../ground-mist'
import { PRECIPITATION_GRID } from '../../precipitation'
import { dataTexture, renderFloat } from 'slop3.js/three/render-uniforms'

export const mistWgsl = groundMistWgsl({ grid: PRECIPITATION_GRID, ceiling: HEIGHT, waterline: OCEAN_SURFACE })
const mist = wgslFn<Node[]>(mistWgsl)

export function groundMistNode({ uniforms: u }: GroundMist, shadows: DirectionalShadows, color: Node<'vec4'> = output) {
  const pattern = dataTexture(u.groundMistPattern.value)
  return mist(color, cameraPosition, positionWorld, screenCoordinate.xy,
    dataTexture(u.groundMistFloor.value), pattern, pattern, uniform(u.groundMistOrigin.value).setGroup(renderGroup),
    uniform(u.groundMistDrift.value).setGroup(renderGroup), uniform(u.groundMistColor.value).setGroup(renderGroup),
    renderFloat(() => u.groundMistAmount.value), renderFloat(() => u.groundMistSteps.value),
    renderFloat(() => u.volumeFogSteps.value), renderFloat(() => u.volumeFogExposure.value),
    uniform(u.volumeLightDirection.value).setGroup(renderGroup), uniform(u.volumeSunColor.value).setGroup(renderGroup),
    renderFloat(() => u.volumeSunStrength.value), dataTexture(shadows.depth), uniform(shadows.matrix).setGroup(renderGroup),
    renderFloat(() => Number(shadows.enabled)))
}
