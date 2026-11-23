import fallenLog from './forest/fallen-log'
import grove from './forest/grove'
import woodlandHut from './forest/woodland-hut'
import woodlandRuin from './forest/woodland-ruin'
import bridge from './forest/bridge'

export default [...fallenLog, ...grove, ...woodlandHut, ...woodlandRuin, ...bridge] as const
