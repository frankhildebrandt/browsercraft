import shoreArch from './shore/shore-arch'
import shoreTower from './shore/shore-tower'
import breakwater from './shore/breakwater'
import drift from './shore/drift'
import shorePavilion from './shore/shore-pavilion'

export default [...shoreArch, ...shoreTower, ...breakwater, ...drift, ...shorePavilion] as const
