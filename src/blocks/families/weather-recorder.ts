import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { DecorativeBlock, type DecorationPattern } from './decorative-block'

/** Raise the index to the recorded third of the instrument scale. */
export class WeatherRecorder extends DecorativeBlock {
  constructor(id: number, name: string, color: string, pattern: DecorationPattern,
    private readonly shape: BoxParts) {
    super(id, name, color, { category: 'metal', pattern, shape, build: false, inspection: 'weather-record' })
  }
  override get stateCount() { return 4 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const h = .2 + offset * .14
    const parts: BoxParts = [this.shape[0], ...this.shape.slice(1), [[.06, h, .39], [.34, h + .09, .61]]]
    return this.secondaryState(offset, {}, { render: 'furniture', box: enclosingBox(parts), parts })
  }
}
