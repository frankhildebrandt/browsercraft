import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { runnerImport } from 'vite'
import { root, sceneEntry, sceneParameters, viewSize } from '../scenes/cli.mjs'
import { renderOffscreen } from '../scenes/offscreen.mjs'
import { scenePage } from '../scenes/page.mjs'

const PROFILES = ['reduced', 'normal', 'ultra', 'cinema', 'insane']
const TERRAIN_MODES = {
  'direct-terrain': { batchTerrain: false },
  'terrain-batches': { batchTerrain: true },
  'vertex-pulling': { batchTerrain: 'pull' },
  'native-terrain': { nativeTerrain: true },
}
const { module: profileSpec } = await runnerImport(fileURLToPath(new URL('./profile-spec.ts', import.meta.url)))
const TIMEOUT_MS = 20 * 60_000
const usage = 'npm run bench -- [szene] [--set name=wert] [--profile reduced,normal,ultra,cinema,insane,cinema+bloom=off] [--frames 480] ' +
  '[--webgpu [--bundles] [--direct-terrain | --terrain-batches | --vertex-pulling | --native-terrain] [--check-pixels]] ' +
  '[--batch 1] [--size 1600x900] [--compare lauf.json] [--out lauf.json]'

/** Split and check `--profile`; each entry is a profile, optionally with `+key=value` overrides. */
function profiles(value) {
  const list = value.split(',').map(entry => entry.trim()).filter(Boolean)
  if (!list.length) throw new Error(`--profile erlaubt ${PROFILES.join(', ')}.`)
  for (const entry of list) profileSpec.parseProfile(entry)
  return list
}

function frameCount(value) {
  const frames = Number(value)
  if (!Number.isSafeInteger(frames) || frames < 30 || frames > 6000) throw new Error('--frames muss eine Ganzzahl von 30 bis 6000 sein.')
  return frames
}

/** Name the checked-out commit so runs on different revisions stay comparable. */
function revision() {
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  try { return { commit: git(['rev-parse', '--short', 'HEAD']), dirty: git(['status', '--porcelain']) !== '' } } catch { return {} }
}

const ms = value => value.toFixed(1).padStart(6)
const percent = value => `${value > 0 ? '+' : ''}${value.toFixed(1)} %`.padStart(9)

function printRun(run) {
  console.log(`\n${run.scene} · ${run.frames} Frames · ${run.engine} · ${run.gpu} · ${run.commit ?? '?'}${run.dirty ? ' (geändert)' : ''}`)
  if (run.nativeTerrain) console.log('Natives WebGPU-Gelände')
  else if (run.batchTerrain === 'pull') console.log('WebGPU-Geländebatches mit Vertex Pulling')
  else if (run.batchTerrain) console.log('Gemeinsame WebGPU-Zeichenbefehle für sichtbare Geländeabschnitte')
  else if (run.engine === 'webgpu') console.log('Direkte WebGPU-Zeichenbefehle für Geländeabschnitte')
  if (run.batch > 1) console.log(`Framezeit je Bild über Blöcke von ${run.batch} Frames gemittelt. CPU-Zeit pro Einzelbild.`)
  console.log('Zeiten in ms. WebKit rundet Zeitstempel auf 1 ms. Der Mittelwert ist daher die genaueste Größe.')
  console.log('Profil      Auflösung   Frame Mittel    p50    p95    p99    max │ CPU Mittel    p95 │ Draws  Dreiecke  Schatten/s  Spiegel/s')
  for (const p of run.profiles) {
    console.log(`${p.profile.padEnd(10)}  ${`${p.width}×${p.height}`.padEnd(10)}        ${ms(p.frame.mean)} ${ms(p.frame.p50)} ` +
      `${ms(p.frame.p95)} ${ms(p.frame.p99)} ${ms(p.frame.max)} │     ${ms(p.cpu.mean)} ${ms(p.cpu.p95)} │ ${String(p.calls).padStart(5)} ` +
      `${String(p.triangles).padStart(9)}  ${String(p.shadowsPerSecond).padStart(10)}  ${String(p.reflectionsPerSecond).padStart(9)}`)
  }
  console.log('\nSpiegelpass je Erneuerung: Draw Calls und Dreiecke')
  for (const p of run.profiles) console.log(`${p.profile.padEnd(10)}  ${p.mirror?.calls ?? '-'} Draws · ${p.mirror?.triangles ?? '-'} Dreiecke`)
  console.log('\nCPU je Renderphase, Mittel pro Frame in ms')
  for (const p of run.profiles) {
    console.log(`${p.profile.padEnd(10)}  ${Object.entries(p.phases).map(([phase, value]) => `${phase} ${value.toFixed(2)}`).join(' · ')}`)
    if (p.bundles) {
      const { draws, recorded, calls } = p.bundles
      if (!calls) console.warn('In diesem Profil wurden keine Render-Bundles ausgeführt.')
      else console.log(`Render-Bundles inkl. Schatten und Spiegelung · ${draws} Draws · ${recorded} neu aufgezeichnet · ${calls} Aufrufe von executeBundles`)
    }
  }
}

async function printComparison(file, run) {
  const { module } = await runnerImport(fileURLToPath(new URL('./stats.ts', import.meta.url)))
  const before = JSON.parse(await readFile(resolve(file), 'utf8'))
  console.log(`\nVergleich mit ${before.engine ?? 'webgl'} · ${before.commit ?? file} (negativ = schneller)`)
  console.log('Profil      Messung     Mittel       p50       p95       p99')
  for (const row of module.compareRuns(before, run)) {
    console.log(`${row.profile.padEnd(10)}  ${(row.metric === 'frame' ? 'Frame' : 'CPU').padEnd(9)} ${percent(row.mean)} ` +
      `${percent(row.p50)} ${percent(row.p95)} ${percent(row.p99)}`)
  }
}

/** Compare fresh pages so both renderers start at the same simulation tick with empty caches. */
async function checkPixels(render, options) {
  const { module } = await runnerImport(fileURLToPath(new URL('./stats.ts', import.meta.url)))
  const reference = await render({ ...options, nativeTerrain: false, batchTerrain: options.nativeTerrain ? undefined : false, bundles: false })
  const label = options.nativeTerrain ? 'WebGPU mit Vertex Pulling' : 'direkter WebGPU-Ausgabe'
  const run = await render(options)
  const differences = module.comparePixels(reference.profiles, run.profiles, options.frames)
  for (const [index, frames] of differences.entries()) {
    const { profile, width, height } = run.profiles[index]
    console.log(`${profile} · ${width}×${height} · ${options.frames - frames.length}/${options.frames} Bilder pixelgenau wie bei ${label}`)
    if (frames.length) {
      console.error(`Erste Abweichung in Bild ${frames[0]}.`)
      process.exitCode = 1
    }
  }
  return { ...run, reference: reference.profiles, referenceBatchTerrain: reference.batchTerrain, differences }
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    help: { type: 'boolean', short: 'h' }, set: { type: 'string', multiple: true },
    profile: { type: 'string' }, frames: { type: 'string', default: '480' },
    ...Object.fromEntries(Object.keys(TERRAIN_MODES).map(flag => [flag, { type: 'boolean' }])),
    'check-pixels': { type: 'boolean', default: false },
    webgpu: { type: 'boolean', default: false }, bundles: { type: 'boolean', default: false }, batch: { type: 'string', default: '1' },
    size: { type: 'string', default: '1600x900' }, compare: { type: 'string' }, out: { type: 'string' },
  } })
  if (values.help) return console.log(usage)
  const modes = Object.keys(TERRAIN_MODES).filter(flag => values[flag])
  if (modes.length > 1) throw new Error('Wähle nur eine Option für das Gelände.')
  if (modes.length && !values.webgpu) throw new Error(`--${modes[0]} erfordert --webgpu.`)
  const { batchTerrain, nativeTerrain } = TERRAIN_MODES[modes[0]] ?? {}
  if (values.bundles && !values.webgpu) throw new Error('--bundles erfordert --webgpu.')
  if (nativeTerrain && values.bundles) throw new Error('--native-terrain und --bundles sind nicht kombinierbar.')
  const check = values['check-pixels']
  if (check && !values.webgpu) throw new Error('--check-pixels erfordert --webgpu.')
  if (check && batchTerrain === false && !values.bundles) throw new Error('Die direkte Ausgabe ist bereits die Referenz von --check-pixels.')
  if (check && values.compare) throw new Error('--check-pixels und --compare prüfen verschiedene Messgrößen. Wähle eine Option.')
  const { name, entry } = await sceneEntry(positionals, 'messflug')
  const { width, height } = viewSize(values.size)
  const frames = frameCount(values.frames)
  const batch = Number(values.batch)
  if (!Number.isSafeInteger(batch) || batch < 1 || frames % batch !== 0) throw new Error('--batch muss ein positiver Teiler von --frames sein.')
  const options = { width, height, frames, batch, webgpu: values.webgpu, bundles: values.bundles, batchTerrain, nativeTerrain,
    profiles: profiles(values.profile ?? (values.webgpu ? 'normal' : PROFILES.join(','))) }
  const runner = { path: fileURLToPath(new URL('./measure.ts', import.meta.url)), name: check ? 'checkPixels' : 'measure' }
  async function render(settings) {
    const page = await scenePage(entry, sceneParameters(values.set), settings, runner)
    const { backend, result } = await renderOffscreen(page, TIMEOUT_MS)
    if (result.error) throw new Error(result.error)
    return { backend, ...result }
  }
  const result = check ? await checkPixels(render, options) : await render(options)
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const run = { scene: name, ...revision(), measuredAt: new Date().toISOString(), ...result }
  if (!check) printRun(run)
  if (values.compare) await printComparison(values.compare, run)
  const out = values.out ? resolve(values.out) : join(root, 'artifacts', 'bench', `${name}-${stamp}-${run.commit ?? 'ohne-git'}.json`)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, JSON.stringify(run, null, 2) + '\n')
  console.log(`\n${out}`)
}

main().catch(error => {
  console.error(error.code === 'ENOENT' && error.path === 'chromium'
    ? 'Chromium Headless fehlt. Setze WUERFELWILD_CHROMIUM auf eine vorhandene ausführbare Datei.' : error.message)
  process.exitCode = 1
})
