import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { runnerImport } from 'vite'
import { root, sceneEntry, sceneNames, sceneParameters, viewSize } from './cli.mjs'
import { renderOffscreen } from './offscreen.mjs'
import { scenePage } from './page.mjs'

function checkReport(report) {
  for (const difference of report.differences) {
    console.error(`${difference.name} erwartet ${difference.expected}, gemessen ${difference.actual}.`)
    process.exitCode = 1
  }
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    list: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, check: { type: 'boolean' }, webgpu: { type: 'boolean' },
    'native-terrain': { type: 'boolean' }, set: { type: 'string', multiple: true }, view: { type: 'string' },
    size: { type: 'string', default: '960x540' }, out: { type: 'string' },
  } })
  if (values.list || values.help) {
    if (values.help) console.log('npm run scene -- [szene] [--check] [--webgpu [--native-terrain]] [--set name=wert] [--view name] [--size 960x540] [--out ordner]')
    console.log((await sceneNames()).join('\n'))
    return
  }
  const nativeTerrain = values['native-terrain']
  if (nativeTerrain && !values.webgpu) throw new Error('--native-terrain erfordert --webgpu.')
  if (nativeTerrain && values.check) throw new Error('--check zeichnet kein Gelände. Lasse --check für den Bildexport weg.')
  const { name, entry } = await sceneEntry(positionals, 'torbogen')
  const parameters = sceneParameters(values.set)
  if (values.check) {
    const { module } = await runnerImport(entry)
    const { report } = module.default(parameters)
    console.log(JSON.stringify(report, null, 2))
    checkReport(report)
    return
  }
  const { width, height } = viewSize(values.size)
  const page = await scenePage(entry, parameters, { width, height, view: values.view, webgpu: values.webgpu, nativeTerrain })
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
