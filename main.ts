// main.ts — program penyerahan entry MENARA GOYANG! (Node 22, stdlib only).
// Menyalin game/ dan screenshots/ dari repo ini ke /output (atau
// MAKEFUN_OUTPUT_DIR di luar grader), lalu menulis /output/dossier.json
// dengan buildDossier dari vendor/makefun-game.ts (salinan kit, tak diubah).
// Dijalankan dua kali oleh grader; kedua run harus menulis byte yang sama.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas yang dipakai scorer (lihat kit): teks dossier 160 KiB, maks 4 screenshot
// @ 256 KiB, game/ maks 993 entri & 48 MiB, path maks 1000 byte.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier ditolak: ${err.message}`);
    console.error(refusalHints(out));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Petunjuk singkat kalau buildDossier menolak — dibaca di run lokal saja.
function refusalHints(dir: string): string {
  const lines: string[] = [];
  const shots = join(dir, 'screenshots');
  try {
    for (const name of readdirSync(shots).sort()) {
      const size = statSync(join(shots, name)).size;
      lines.push(`  screenshots/${name}: ${size.toLocaleString('en-US')} byte (maks 262.144)`);
    }
  } catch {
    lines.push('  screenshots/ tidak bisa dibaca');
  }
  return lines.join('\n');
}
