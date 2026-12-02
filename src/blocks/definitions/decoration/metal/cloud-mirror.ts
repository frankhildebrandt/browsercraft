import { Block as B } from '../../../../world/block-ids'
import { WeatherRecorder } from '../../../families/weather-recorder'

export default new WeatherRecorder(B.CloudMirror, 'Wolkenspiegel der oberen Terrasse', '#9cdef3', 'polished', [
  [[.10, 0, .10], [.90, .10, .90]], [[.4, .10, .4], [.6, .54, .6]],
  [[.12, .53, .24], [.88, .64, .76]], [[.25, .53, .12], [.75, .64, .88]],
  [[.10, .64, .25], [.18, .77, .75]], [[.82, .64, .25], [.90, .77, .75]],
  [[.26, .64, .10], [.74, .77, .18]], [[.26, .64, .82], [.74, .77, .90]],
  [[.46, .64, .23], [.54, .67, .77]], [[.23, .64, .46], [.77, .67, .54]],
])
