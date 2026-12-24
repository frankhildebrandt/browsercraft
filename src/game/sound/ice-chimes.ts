import { ChimeCloud } from 'slop3.js/audio/chimes'

/** Diamond dust rings like a struck ice crystal over two pentatonic octaves. */
export class IceChimes extends ChimeCloud {
  constructor(context: AudioContext, output: AudioNode, random: () => number = Math.random) {
    super(context, output, {
      rate: 1.7, base: 1760, peak: .034, scale: [0, 2, 4, 7, 9], partials: [[1, 1], [2.756, .3], [5.404, .1]],
    }, random)
  }
}
