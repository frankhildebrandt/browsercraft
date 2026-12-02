import { Block as B } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(B.WeatherPress, 'Briefpresse der Wetterstube', '#9d6e44', {
  category: 'interior', pattern: 'boards', build: false, inspection: 'weather-record', shape: [
    [[.04, 0, .08], [.96, .14, .92]], [[.71, .14, .24], [.86, .72, .40]],
    [[.70, .65, .25], [.86, .77, .76]], [[.64, .48, .61], [.92, .68, .87]],
  ],
})
