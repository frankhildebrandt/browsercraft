import reef from './reef/reef'
import wreck from './shallows/wreck'
import beacon from './shallows/beacon'
import stiltHouse from './shallows/stilt-house'
import submergedRuin from './reef/submerged-ruin'

export default [...reef, ...wreck, ...beacon, ...stiltHouse, ...submergedRuin] as const
