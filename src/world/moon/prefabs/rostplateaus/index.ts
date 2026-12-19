import type { LunarPrefab } from '../lunar-prefab'
import oreCrawler from './ore-crawler'
import planetClock from './planet-clock'
import rustArch from './rust-arch'
import starWhale from './star-whale'

export default [starWhale, planetClock, oreCrawler, rustArch] satisfies readonly LunarPrefab[]
