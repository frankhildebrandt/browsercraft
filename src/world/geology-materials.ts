import { geologicalBlocks } from '../blocks/definitions/geology/catalog'

export const geologyMaterials = geologicalBlocks.map(({ id, name, color, finish, gem }) => ({ id, name, color, finish, drop: gem }))
export const woodSpecies = geologyMaterials.filter(material => material.finish === 'wood')
export const minerals = geologyMaterials.filter(material => material.finish === 'ore' || material.finish === 'gem')
