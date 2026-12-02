import { Block as B } from '../../../../world/block-ids'
import { WeatherRecorder } from '../../../families/weather-recorder'

export default new WeatherRecorder(B.WindRecorder, 'Schalenmesser der Windterrasse', '#e7aa65', 'metal', [
  [[.12, 0, .12], [.88, .12, .88]], [[.43, .12, .43], [.57, .81, .57]],
  [[.09, .70, .45], [.91, .77, .55]], [[.45, .70, .08], [.55, .77, .92]],
  [[.02, .72, .35], [.23, .93, .57]], [[.77, .72, .44], [.98, .93, .66]],
  [[.35, .72, .02], [.57, .93, .23]], [[.44, .72, .77], [.66, .93, .98]],
  [[.17, .12, .45], [.24, .78, .55]],
])
