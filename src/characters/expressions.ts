export const expressions = [
  { name: 'Freundlich', eyes: 0, mouth: 1 },
  { name: 'Wachsam', eyes: 0, mouth: 0 },
  { name: 'Grimmig', eyes: 4, mouth: 4 },
  { name: 'Zornig', eyes: 5, mouth: 5 },
  { name: 'Spöttisch', eyes: 6, mouth: 6 },
  { name: 'Erschöpft', eyes: 7, mouth: 7 },
  { name: 'Gelassen', eyes: 8, mouth: 0 },
] as const

export function expressionIndex(eyes: number, mouth: number) {
  return expressions.findIndex(expression => expression.eyes === eyes && expression.mouth === mouth)
}
