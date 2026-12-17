import { monoBuffer } from 'slop3.js/audio/signal'
import { granularTap } from 'slop3.js/audio/textures'

export function munchSamples(sampleRate: number, variant: number) {
  return granularTap(sampleRate, variant + 1, 130)
}

/** Render one munch variant into a reusable mono buffer for `context`. */
export function munch(context: BaseAudioContext, variant: number) {
  return monoBuffer(context, munchSamples(context.sampleRate, variant))
}
