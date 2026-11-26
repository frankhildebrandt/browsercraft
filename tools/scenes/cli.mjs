import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../', import.meta.url))
export const sceneDirectory = join(root, 'scenes')

/** List the scene files in `scenes/` by name, without extension. */
export async function sceneNames() {
  return (await readdir(sceneDirectory, { withFileTypes: true })).filter(file => file.isFile() && file.name.endsWith('.ts'))
    .map(file => file.name.slice(0, -3)).sort()
}

/** Resolve the single positional scene name to its file, falling back to `fallback`. */
export async function sceneEntry(positionals, fallback) {
  const scenes = await sceneNames()
  const [name = fallback] = positionals
  if (positionals.length > 1 || !scenes.includes(name)) throw new Error(`Wähle eine Szene aus ${scenes.join(', ')}.`)
  return { name, entry: join(sceneDirectory, name + '.ts') }
}

/** Turn repeated `--set name=wert` options into scene parameters. */
export function sceneParameters(assignments = []) {
  const parameters = Object.create(null)
  for (const assignment of assignments) {
    const match = /^([a-z][\w-]*)=(.+)$/i.exec(assignment)
    if (!match || Object.hasOwn(parameters, match[1])) throw new Error(`Ungültige oder doppelte Angabe --set ${assignment}.`)
    parameters[match[1]] = match[2]
  }
  return parameters
}

/** Parse a `BreitexHöhe` size within the limits of the offscreen view. */
export function viewSize(value) {
  const size = /^(\d+)x(\d+)$/.exec(value)
  const width = Number(size?.[1]), height = Number(size?.[2])
  if (!size || width < 1 || width > 1920 || height < 1 || height > 1080) {
    throw new Error('Die Bildgröße muss im Format BreitexHöhe zwischen 1x1 und 1920x1080 liegen.')
  }
  return { width, height }
}
