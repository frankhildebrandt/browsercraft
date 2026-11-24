// Append entries to keep existing shoulder IDs in character codes.
export const shoulderCatalog = [
  { kind: 'drape', name: 'Schultertuch', material: 'Stoff' },
  { kind: 'padded', name: 'Lederpolster', material: 'Leder' },
  { kind: 'lamellar', name: 'Lamellenschultern', material: 'Lamellen' },
  { kind: 'ridge', name: 'Gratschultern', material: 'Platte' },
  { kind: 'fur', name: 'Fellkragen', material: 'Fell' },
  { kind: 'reed', name: 'Schilffächer', material: 'Geflecht' },
  { kind: 'mantle', name: 'Schulterwurf', material: 'Stoff' },
  { kind: 'scales', name: 'Schuppensegel', material: 'Lamellen' },
  { kind: 'brace', name: 'Schulterspangen', material: 'Platte' },
  { kind: 'crest', name: 'Hochgratplatten', material: 'Platte' },
  { kind: 'shield', name: 'Schulterschild', material: 'Platte' },
  { kind: 'thorns', name: 'Dornfächer', material: 'Geflecht' },
  { kind: 'brooch', name: 'Schulterbrosche', material: 'Stoff' },
] as const

export type ShoulderKind = typeof shoulderCatalog[number]['kind']

export function shoulderPiece(kind: ShoulderKind) {
  return shoulderCatalog.findIndex(shoulder => shoulder.kind === kind) + 1
}
