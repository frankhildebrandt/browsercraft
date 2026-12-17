import { torchFlame as billboard } from 'slop3.js/three/torch'

export const TORCH_FLAME = 'Fackelflamme'
export const TORCH_GLOW = 'Fackelschein'

const clock = { value: 0 }

export function torchFlame(seed = 0) {
  const flame = billboard(seed, clock, TORCH_FLAME, TORCH_GLOW)
  flame.children[1].onBeforeRender = () => { clock.value = performance.now() / 1000 }
  return flame
}
