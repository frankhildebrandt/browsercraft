import { field, shade } from 'slop3.js/materials/patterns'
import type { DecorationFace } from './expedition-finishes'

/** Cut a pale fork or a bridge into an iron-red tally band, edged with two linen stitches. */
export function housemark({ u, v, color, id }: DecorationFace, fork: boolean) {
  const x = Math.abs(u - .5)
  const grain = (field(u, v, 28, 4, id) - .5) * 32
  const band = v > .14 && v < .86 && x < .38
  const carving = fork
    ? (x < .038 && v > .45 && v < .77) || (x < .25 && Math.abs(v - (.53 - x)) < .045)
    : (Math.abs(x - .21) < .038 && v > .40 && v < .71) || (x < .25 && Math.abs(v - .40) < .037)
  const binding = Math.abs(Math.abs(v - .5) - .38) < .025
  return { color: shade(carving || binding ? [247, 215, 145] : band ? [100, 46, 37] : color, grain),
    height: carving ? .23 : binding ? .70 : .54, roughness: .88 }
}
