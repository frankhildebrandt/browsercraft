import sunkenSanctuary from './underwater/sunken-sanctuary'
import drownedBerth from './underwater/drowned-berth'
import reefArcade from './underwater/reef-arcade'

export default [...sunkenSanctuary, ...drownedBerth, ...reefArcade] as const
