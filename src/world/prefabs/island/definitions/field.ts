import garden from './field/garden'
import well from './field/well'
import monument from './field/monument'
import court from './field/court'
import kiln from './field/kiln'
import wall from './field/wall'
import outpost from './field/outpost'

export default [...garden, ...well, ...monument, ...court, ...kiln, ...wall, ...outpost] as const
