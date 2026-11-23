import summitMarker from './mountain/summit-marker'
import rockWindow from './mountain/rock-window'
import refuge from './mountain/refuge'
import mine from './mountain/mine'
import observatory from './mountain/observatory'

export default [...summitMarker, ...rockWindow, ...refuge, ...mine, ...observatory] as const
