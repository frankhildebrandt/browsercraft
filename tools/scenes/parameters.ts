/** Read and validate only the parameters declared by a scene factory. */
export class SceneParameters {
  readonly values: Record<string, number | string> = {}

  constructor(private readonly inputs: Readonly<Record<string, string>>) {}

  integer(name: string, fallback: number, min: number, max: number) {
    const raw = this.inputs[name]
    const value = raw === undefined ? fallback : Number(raw)
    if (raw?.trim() === '' || !Number.isSafeInteger(value) || value < min || value > max) {
      throw new Error(`${name} muss eine Ganzzahl von ${min} bis ${max} sein.`)
    }
    this.values[name] = value
    return value
  }

  choice<T extends string>(name: string, fallback: T, choices: readonly T[]): T {
    const value = choices.find(option => option === (this.inputs[name] ?? fallback))
    if (value === undefined) throw new Error(`${name} erlaubt ${choices.join(', ')}.`)
    this.values[name] = value
    return value
  }

  check() {
    for (const name of Object.keys(this.inputs)) {
      if (!Object.hasOwn(this.values, name)) throw new Error(`Unbekannter Szenenparameter „${name}“.`)
    }
  }
}
