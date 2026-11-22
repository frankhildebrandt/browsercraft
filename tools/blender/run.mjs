import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../../', import.meta.url));
const [script, ...scriptArgs] = process.argv.slice(2);

if (!script) {
  console.error('Aufruf: npm run blender -- <skript.py> [Argumente] oder --version');
  process.exit(1);
}

const macInstallations = [join(homedir(), 'Applications'), '/Applications'];
const macBlender = macInstallations
  .map(directory => join(directory, 'Blender.app', 'Contents', 'MacOS', 'Blender'))
  .find(existsSync);
const blender = process.env.BLENDER_BIN || macBlender || 'blender';
const args = script === '--version'
  ? ['--version']
  : ['--background', '--factory-startup', '--python-exit-code', '1', '--python', resolve(script), '--', ...scriptArgs];

const result = spawnSync(blender, args, {
  cwd: project,
  env: { ...process.env, BLENDER_USER_RESOURCES: join(project, '.blender', 'user') },
  stdio: 'inherit',
});

if (result.error?.code === 'ENOENT') {
  console.error('Blender wurde nicht gefunden. Setze BLENDER_BIN auf den Pfad zur ausführbaren Blender-Datei.');
} else if (result.error || result.signal) {
  console.error(result.error?.message ?? `Blender wurde durch ${result.signal} beendet.`);
}
process.exitCode = result.status ?? 1;
