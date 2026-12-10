// When the Mountain Calls — the entry program (Node 22, standard library only).
// It hands the game in: copies this directory's game/ and screenshots/ to the
// output directory and writes dossier.json there with make.fun's game library
// (vendor/makefun-game.ts, used unchanged). The output directory comes from
// MAKEFUN_OUTPUT_DIR, or /output in the grader. Run it twice and both runs
// write the same bytes: the copy is a plain file walk and buildDossier is
// deterministic. No network, no install, no build step.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory tree file by file, writing files with mode 0644. */
function copyTree(fromDir, toDir) {
  mkdirSync(toDir, { recursive: true });
  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const from = join(fromDir, entry.name);
    const to = join(toDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (entry.isFile()) {
      writeFileSync(to, readFileSync(from), { mode: 0o644 });
    } else {
      throw new Error(`main.ts: ${from} is not a plain file or directory`);
    }
  }
}

function main() {
  mkdirSync(outDir, { recursive: true });
  const gameDir = join(here, 'game');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    console.error('main.ts: game/ is missing — the game is a directory of static files');
    process.exitCode = 1;
    return;
  }
  copyTree(gameDir, join(outDir, 'game'));
  if (existsSync(shotsDir) && lstatSync(shotsDir).isDirectory()) {
    copyTree(shotsDir, join(outDir, 'screenshots'));
  } else {
    mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  }

  // The scorer's own caps (this competition's gate.json): only text_max_bytes
  // shapes the dossier's bytes; the rest refuse an entry the scorer would
  // refuse, so passing them makes this program fail where the scorer would.
  try {
    const dossier = buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
    writeFileSync(join(outDir, 'dossier.json'), dossier, { mode: 0o644 });
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  // Read back what was written and say what it holds, so a local run shows
  // the hand-in is complete before anyone submits it.
  const written = JSON.parse(readFileSync(join(outDir, 'dossier.json'), 'utf8'));
  const shots = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(`main.ts: wrote ${outDir}/dossier.json (${written.images.length} screenshots, ${shots} files in screenshots/, schema ${written.schema})`);
}

main();
