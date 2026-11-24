import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

export type Side = -1 | 1
export interface CaravanseraiPlan {
  gate: number
  height: number
  east: number
  west: number
  storeSide: Side
  storeLocation: 'Am Tor' | 'Am Hofende'
  condition: 'Bewirtschaftet' | 'Verwittert' | 'Aufgegeben'
  courtyard: 'Brunnenhof' | 'Warenhof' | 'Feuerhof'
  trim: number
  roof: number
}

export function planCaravanserai(p: IslandPrefab): CaravanseraiPlan {
  const gate = p.appearance('Torachse', [-2, 0, 2])
  const height = p.appearance('Höhe der Arkaden', [4, 5, 6])
  const west = p.appearance('Kammern links', [2, 3, 4])
  const east = p.appearance('Kammern rechts', [2, 3, 4])
  p.describe('Kammern', west + east)
  const storeSide = p.appearance('Vorratstrakt', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const storeLocation = p.appearance('Vorratslager', ['Am Tor', 'Am Hofende'])
  const condition = p.appearance('Erhaltungszustand', ['Bewirtschaftet', 'Verwittert', 'Aufgegeben'])
  const courtyard = p.appearance('Innenhof', ['Brunnenhof', 'Warenhof', 'Feuerhof'])
  const accent = p.appearance('Zierband', ['Gewölbter Stein', 'Blauer Fries', 'Ockerfries'])
  const trim = accent === 'Blauer Fries' ? Block.BlueCeramic : accent === 'Ockerfries' ? Block.OchreTile : p.palette.trim
  const roofType = p.appearance('Dachdeckung', ['Tonziegel', 'Schiefer', 'Kupfer'])
  const roof = roofType === 'Tonziegel' ? Block.ClayRoof : roofType === 'Schiefer' ? Block.SlateRoof : Block.CopperRoof
  return { gate, height, east, west, storeSide, storeLocation, condition, courtyard, trim, roof }
}
