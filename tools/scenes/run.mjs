import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { runnerImport } from 'vite'
import { renderOffscreen } from './offscreen.mjs'
import { scenePage } from './page.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))

function checkReport(report) {
  for (const difference of report.differences) {
    console.error(`${difference.name} erwartet ${difference.expected}, gemessen ${difference.actual}.`)
    process.exitCode = 1
  }
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    list: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, check: { type: 'boolean' },
    set: { type: 'string', multiple: true }, view: { type: 'string' },
    size: { type: 'string', default: '960x540' }, out: { type: 'string' },
  } })
  const directory = join(root, 'scenes')
  const scenes = (await readdir(directory, { withFileTypes: true })).filter(file => file.isFile() && file.name.endsWith('.ts'))
    .map(file => file.name.slice(0, -3)).sort()
  if (values.list || values.help) {
    if (values.help) console.log('npm run scene -- [szene] [--check] [--set name=wert] [--view name] [--size 960x540] [--out ordner]')
    console.log(scenes.join('\n'))
    return
  }
  const [name = 'torbogen'] = positionals
  if (positionals.length > 1 || !scenes.includes(name)) throw new Error(`Wähle eine Szene aus ${scenes.join(', ')}.`)
  const parameters = Object.create(null)
  for (const assignment of values.set ?? []) {
    const match = /^([a-z][\w-]*)=(.+)$/i.exec(assignment)
    if (!match || Object.hasOwn(parameters, match[1])) throw new Error(`Ungültige oder doppelte Angabe --set ${assignment}.`)
    parameters[match[1]] = match[2]
  }
  const entry = join(directory, name + '.ts')
  if (values.check) {
    const { module } = await runnerImport(entry)
    const { report } = module.default(parameters)
    console.log(JSON.stringify(report, null, 2))
    checkReport(report)
    return
  }
  const size = /^(\d+)x(\d+)$/.exec(values.size)
  const width = Number(size?.[1]), height = Number(size?.[2])
  if (!size || width < 1 || width > 1920 || height < 1 || height > 1080) {
    throw new Error('Die Bildgröße muss im Format BreitexHöhe zwischen 1x1 und 1920x1080 liegen.')
  }
  const page = await scenePage(entry, parameters, { width, height, view: values.view })
  const { backend, result } = await renderOffscreen(page)
  if (result.error) throw new Error(result.error)
  const out = values.out ? resolve(values.out) : join(root, 'artifacts', 'scenes', name)
  await mkdir(out, { recursive: true })
  const shots = []
  for (const { png, name: view, ...stats } of result.images) {
    const path = join(out, view + '.png')
    await writeFile(path, Buffer.from(png, 'base64'))
    shots.push({ file: view + '.png', ...stats })
    console.log(`${path} (${stats.width} × ${stats.height})`)
  }
  await writeFile(join(out, 'scene.json'), JSON.stringify({ ...result.report, backend, shots }, null, 2) + '\n')
  checkReport(result.report)
}

main().catch(error => {
  console.error(error.code === 'ENOENT' && error.path === 'chromium'
    ? 'Chromium Headless fehlt. Setze WUERFELWILD_CHROMIUM auf eine vorhandene ausführbare Datei.' : error.message)
  process.exitCode = 1
})
