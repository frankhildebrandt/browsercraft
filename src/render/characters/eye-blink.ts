import { MathUtils, Mesh } from 'three'
import type { Object3D } from 'three'
import type { Appearance } from '../../characters/appearance'

const closeTime = .100
const reopenAt = .122
const openTime = .220
const starts = [2.21, 5.67, 8.31, 12.43]
const period = 15.72

export function blinkClosure(elapsed: number) {
  if (elapsed < closeTime) return MathUtils.smoothstep(elapsed, 0, closeTime)
  return 1 - MathUtils.smoothstep(elapsed, reopenAt, reopenAt + openTime)
}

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
      const start = starts.find(time => clock >= time && clock < time + reopenAt + openTime)
      const amount = start === undefined ? 0 : blinkClosure(clock - start)
      close(amount)
    },
    reset() {
      clock = offset
      close(0)
      breath = 0
      if (gillWeights) gillWeights[0] = 0
    },
  }
}
