import { monoBuffer } from 'slop3.js/audio/signal'
import { crackle } from 'slop3.js/audio/textures'
import { FUSE_SECONDS } from '../tnt/fuse'

export const FUSE_SOUND_SECONDS = FUSE_SECONDS

export function fuseSamples(sampleRate: number) {
  return crackle(sampleRate, FUSE_SOUND_SECONDS, 9091, 2400, 26)
}

/** Render the fuse into a reusable mono buffer for `context`. */
export const fuseHiss = (context: BaseAudioContext) => monoBuffer(context, fuseSamples(context.sampleRate))
