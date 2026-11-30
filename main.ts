// Ember Hollow — the entry program.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier buildDossier computes from them, so the hand-in is exactly what
// the gate re-derives. Standard library only; runs on Node 22 as-is.
import { buildDossier } from './vendor/makefun-game.ts';
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) throw new Error('game/: no such directory in the repository');
if (!existsSync(shotsDir)) throw new Error('screenshots/: no such directory in the repository');

// Never remove outDir itself: in the grader it is a mount point owned by
// root while the program runs as an unprivileged user (EACCES, exit 1).
// /output starts empty; clear only the entries inside it.
mkdirSync(outDir, { recursive: true });

// Entries copied from a read-only repo inherit read-only modes, so a
// re-run could not remove them without making them writable first.
function makeWritableRecursive(p: string) {
  const st = lstatSync(p);
  if (st.isSymbolicLink()) return;
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) makeWritableRecursive(join(p, e));
    chmodSync(p, 0o755);
  } else {
    chmodSync(p, 0o644);
  }
}

for (const entry of readdirSync(outDir)) {
  const p = join(outDir, entry);
  makeWritableRecursive(p);
  rmSync(p, { recursive: true, force: true });
}

cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
