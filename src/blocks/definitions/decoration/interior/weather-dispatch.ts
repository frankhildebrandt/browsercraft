import { Block as B } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

/** One sealed sheet holds the pair of three-level observations in its saved voxel state. */
class WeatherDispatch extends DecorativeBlock {
  constructor() {
    super(B.WeatherDispatch, 'Gesiegelter Wolkenbrief', '#f3ddb0', {
      category: 'interior', pattern: 'waxLetter', build: false, inspection: 'weather-record',
      shape: [[[.06, 0, .13], [.94, .08, .87]], [[.14, .08, .20], [.86, .12, .70]], [[.43, .12, .36], [.61, .19, .54]]],
    })
  }
  override get stateCount() { return 9 }
}

export default new WeatherDispatch()
