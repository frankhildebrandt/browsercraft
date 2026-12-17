import { SampleFiles as AudioFiles } from 'slop3.js/audio/files'
import { MEDIA_PATH } from '../../update/version'
import { sampleUrl, type Clip } from './samples'

export class SampleFiles extends AudioFiles<Clip> {
  constructor(version = MEDIA_PATH) { super(sampleUrl, version, 'wuerfelwild-audio:') }
}
