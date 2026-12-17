import { monoBuffer } from 'slop3.js/audio/signal'
import { impact } from 'slop3.js/audio/textures'

export function blastSamples(sampleRate: number) {
  return impact(sampleRate, 2.2, 4242, [5200, 160], [62, 34])
}

/** Render the explosion into a reusable mono buffer for `context`. */
export const blastBoom = (context: BaseAudioContext) => monoBuffer(context, blastSamples(context.sampleRate))
