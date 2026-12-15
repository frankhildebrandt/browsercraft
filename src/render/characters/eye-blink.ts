import { blinkClosure as closure, blinkTrack } from 'slop3.js/animation/blink'
import { Mesh } from 'three'
import type { Object3D } from 'three'
import type { Appearance } from '../../characters/appearance'

const timing = { closing: .1, hold: .022, opening: .22 }
const period = 15.72
const sample = blinkTrack(period, [2.21, 5.67, 8.31, 12.43], timing)

export const blinkClosure = (elapsed: number) => closure(elapsed, timing)

export function blinkOffset({ folk, head, eyes }: Appearance['features']) {
  return .030 * folk + .021 * head + .024 * eyes
}

/** A repeatable facial clock keeps the same blink when locomotion clips crossfade. */
export function followBlink(root: Object3D, offset = 0) {
  const eye = root.getObjectByName('Augenlider') ?? root.getObjectByName('Modellierter Kopf') ?? root.getObjectByName('Heldenfigur')
  if (!(eye instanceof Mesh) || !eye.morphTargetInfluences) return
  const weights = eye.morphTargetInfluences
  const blink = eye.morphTargetDictionary?.blink
  if (eye.name !== 'Augenlider' && blink === undefined) return
  function close(amount: number) {
    if (blink !== undefined) weights[blink] = amount
    else {
      weights[0] = 1 - Math.abs(2 * amount - 1)
      weights[1] = Math.max(0, 2 * amount - 1)
    }
  }
  const cover = root.getObjectByName('Kiemendeckel')
  const gillWeights = cover instanceof Mesh ? cover.morphTargetInfluences : undefined
  let breath = 0
  let clock = offset
  return {
    advance(seconds: number) {
      clock = (clock + seconds) % period
      if (gillWeights) {
        breath = (breath + seconds) % 2.8
        gillWeights[0] = .5 - .5 * Math.cos(breath * Math.PI / 1.4)
      }
      close(sample(clock))
    },
    reset() {
      clock = offset
      close(0)
      breath = 0
      if (gillWeights) gillWeights[0] = 0
    },
  }
}
