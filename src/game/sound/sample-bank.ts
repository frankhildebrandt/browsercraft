import { SampleBank as AudioBank } from 'slop3.js/audio/samples'
import { SampleFiles } from './sample-files'
import { preloadOrder, type Clip } from './samples'

export type { Mix } from 'slop3.js/audio/samples'

export class SampleBank extends AudioBank<Clip> {
  constructor(files = new SampleFiles()) { super(files, preloadOrder) }
}
