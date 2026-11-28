import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const limits = { maxBuffer: 96 * 1024 * 1024, timeout: 120_000 }
const limitsFor = timeout => ({ ...limits, timeout: timeout ?? limits.timeout })

async function webkitHost() {
  const source = fileURLToPath(new URL('./webview.swift', import.meta.url))
  const cache = fileURLToPath(new URL('../../node_modules/.cache/wuerfelwild-scenes/', import.meta.url))
  const key = createHash('sha256').update(await readFile(source)).digest('hex').slice(0, 16)
  const host = join(cache, `webview-${process.arch}-${key}`)
  try { await access(host); return host } catch (error) { if (error.code !== 'ENOENT') throw error }
  await mkdir(cache, { recursive: true })
  const staging = await mkdtemp(join(cache, 'build-'))
  try {
    const binary = join(staging, 'webview')
    await run('xcrun', ['swiftc', '-module-cache-path', join(cache, 'swift'), source, '-o', binary], limits)
    await rename(binary, host)
  } finally { await rm(staging, { recursive: true, force: true }) }
  return host
}

/** Use the system WebKit on macOS, or a private headless Chromium process on CI. `timeout` is in milliseconds. */
export async function renderOffscreen(page, timeout) {
  const directory = await mkdtemp(join(tmpdir(), 'wuerfelwild-scene-'))
  try {
    const file = join(directory, 'scene.html')
    await writeFile(file, page)
    if (process.platform === 'darwin' && !process.env.WUERFELWILD_CHROMIUM) {
      const { stdout } = await run(await webkitHost(), [file], limitsFor(timeout))
      return { backend: 'WebKit', result: JSON.parse(stdout) }
    }
    const executable = process.env.WUERFELWILD_CHROMIUM || 'chromium'
    const { stdout } = await run(executable, ['--headless', '--no-first-run', '--disable-background-networking',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--user-data-dir=' + join(directory, 'profile'),
      '--allow-file-access-from-files', '--virtual-time-budget=30000', '--dump-dom', pathToFileURL(file).href], limitsFor(timeout))
    const json = stdout.match(/<script id="result" type="application\/json">([^<]+)<\/script>/)?.[1]
    if (!json) throw new Error('Chromium lieferte kein Szenenbild. Benötigt wird ein Headless-Browser mit WebGL2.')
    return { backend: 'Chromium', result: JSON.parse(json) }
  } finally { await rm(directory, { recursive: true, force: true }) }
}
