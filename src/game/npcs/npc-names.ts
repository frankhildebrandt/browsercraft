const femaleNames = [
  'Greta', 'Ilse', 'Hanna', 'Frieda', 'Mila', 'Lotte', 'Aylin', 'Zeynep', 'Leyla', 'Marlene', 'Johanna', 'Elif',
  'Antje', 'Wiebke', 'Swantje', 'Gesine', 'Hedwig', 'Rosalie', 'Amira', 'Noor', 'Sophia', 'Clara', 'Ida', 'Romy',
  'Paulina', 'Dragana', 'Katarzyna', 'Ines', 'Yasemin', 'Thea', 'Malin', 'Svenja', 'Agnes', 'Henrike', 'Mathilda',
  'Emine', 'Nele', 'Fenja', 'Liv', 'Carlotta',
] as const

const maleNames = [
  'Hinnerk', 'Jannes', 'Ole', 'Bruno', 'Emil', 'Anton', 'Mehmet', 'Yusuf', 'Luca', 'Noah', 'Matteo', 'Tarek',
  'Friedrich', 'Konrad', 'Wilhelm', 'Henning', 'Jörg', 'Malte', 'Piet', 'Kalle', 'Arne', 'Theo', 'Karim', 'Milan',
  'Dragan', 'Mustafa', 'Jakob', 'Ludwig', 'Gustav', 'Fiete', 'Hauke', 'Torben', 'Ömer', 'Elias', 'Levin', 'Aurelio',
  'Baptiste', 'Kofi', 'Sören', 'Ansgar',
] as const

/**
 * A German first name for a character of `presentation` (0 man, 1 woman), chosen by `roll` in [0, 1) and skipping
 * names already given on the island.
 */
export function npcName(roll: number, presentation: number, taken: ReadonlySet<string>) {
  const names = presentation === 1 ? femaleNames : maleNames
  const start = Math.floor(roll * names.length)
  for (let offset = 0; offset < names.length; offset++) {
    const name = names[(start + offset) % names.length]
    if (!taken.has(name)) return name
  }
  return names[start]
}
