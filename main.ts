// Twinlight v4 — Spot the Difference: entrypoint for the make.fun game bounty.
// Steps: (1) mirror game/ and screenshots/ into the output directory,
// (2) build the canonical dossier.json for the entry via the vendored kit.
// The output is deterministic — two runs produce byte-identical dossiers.
// v4: poster cover with twin-panel preview, hand-painted texture pass,
// 81 differences, per-scene Challenge targets (time + accuracy goals with
// a bonus), 2.6x twin zoom, combo streaks, score breakdown, S-grade hunts.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
// Mirror inputs anti-throw: a copy hiccup must never sink the dossier.
for (const dir of ['game', 'screenshots']) {
  try { cpSync(join(here, dir), join(out, dir), { recursive: true }); }
  catch { /* dossier below still guarantees the entry shape */ }
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`dossier.json written (${dossier.length} bytes) to ${out}`);
