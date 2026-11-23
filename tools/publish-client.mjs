import { randomUUID } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const input = process.argv[2]
const staged = input ? resolve(input) : mkdtempSync(join(tmpdir(), 'wuerfelwild-client-'))
const target = resolve('dist')
const manifest = 'client-release.json'
const lock = join(target, '.client-publish')

function publish(path) {
  const to = join(target, path)
  const temporary = to + '.' + randomUUID() + '.tmp'
  mkdirSync(dirname(to), { recursive: true })
  try {
    copyFileSync(join(staged, path), temporary)
    renameSync(temporary, to)
  } finally { rmSync(temporary, { force: true }) }
}

function publishFiles(directory = '') {
  for (const entry of readdirSync(join(staged, directory), { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) publishFiles(path)
    else if (entry.isFile() && path !== 'index.html' && path !== manifest) publish(path)
  }
}

try {
  if (!input) {
    const args = ['run', 'build', '--', '--outDir', staged, '--emptyOutDir']
    const npm = process.env.npm_execpath
    const result = npm ? spawnSync(process.execPath, [npm, ...args], { stdio: 'inherit' }) :
      spawnSync('npm', args, { stdio: 'inherit' })
    if (result.status !== 0) throw result.error ?? new Error('Der Client-Build ist fehlgeschlagen.')
  }
  const release = JSON.parse(readFileSync(join(staged, manifest), 'utf8'))
  if (!statSync(join(staged, 'index.html')).isFile() ||
    !release.files.every(path => statSync(join(staged, path)).isFile())) throw new Error('Der Client-Build ist unvollständig.')
  mkdirSync(target, { recursive: true })
  mkdirSync(lock)
  try {
    publishFiles()
    publish('index.html')
    publish(manifest)
  } finally { rmdirSync(lock) }
  console.log(`Client ${release.version} ist veröffentlicht. Der Spielserver läuft weiter.`)
} finally {
  if (!input) rmSync(staged, { recursive: true, force: true })
}
