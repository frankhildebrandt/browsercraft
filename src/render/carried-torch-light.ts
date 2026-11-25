import { Color, Vector4 } from 'three'
import { torchLight } from '../blocks/definitions/basic/torch'
import { isSolid } from '../blocks/catalog'
import type { Pose } from '../game/player'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'

export const MAX_CARRIED_TORCHES = 4
export const CARRIED_TORCH_REACH = 12

export const carriedTorchShader = `
  uniform int carriedTorchCount;
  uniform vec4 carriedTorches[${MAX_CARRIED_TORCHES}];
  uniform vec3 carriedTorchColor;

  vec3 sampleCarriedTorches(vec3 position) {
    float strength = 0.0;
    for (int i = 0; i < ${MAX_CARRIED_TORCHES}; i++) {
      if (i >= carriedTorchCount) break;
      vec4 torch = carriedTorches[i];
      vec3 offset = torch.xyz - position;
      float squared = dot(offset, offset);
      float edge = 1.0 - smoothstep(0.0, ${CARRIED_TORCH_REACH ** 2}.0, squared);
      strength += torch.w * edge * edge / (1.0 + squared * 0.16);
    }
    return carriedTorchColor * strength;
  }
`

export class CarriedTorchLight {
  readonly uniforms = {
    carriedTorchCount: { value: 0 },
    carriedTorches: { value: Array.from({ length: MAX_CARRIED_TORCHES }, () => new Vector4()) },
    carriedTorchColor: { value: new Color(torchLight.color) },
  }

  set(positions: readonly Vec3[], now: number) {
    this.uniforms.carriedTorchCount.value = positions.length
    for (const [index, position] of positions.entries()) {
      const flicker = 1 + Math.sin(now * 13 + index * 1.9) * .09 + Math.sin(now * 7.1) * .05
      this.uniforms.carriedTorches.value[index].set(...position, torchLight.power * .44 * flicker)
    }
  }
}

/** Keep the carried flame outside nearby solid voxels and below low cave ceilings. */
export function carriedTorchPosition(world: World, { position: [x, y, z], yaw }: Pose): Vec3 | undefined {
  const height = y + 1.35
  if (world.submerged(x, height, z)) return undefined
  const offset: Vec3 = [x - Math.cos(yaw) * .30 - Math.sin(yaw) * .22, height, z + Math.sin(yaw) * .30 - Math.cos(yaw) * .22]
  return isSolid(world.read(Math.floor(offset[0]), Math.floor(offset[1]), Math.floor(offset[2]))) ? [x, height, z] : offset
}
