// HomeLedger hand-in.
//
// This program takes the finished household-budget site and hands it to the
// grader: it copies app/ and screenshots/ out of this repository into the
// output directory, then asks make.fun's dossier library to describe what
// landed there and saves that description as dossier.json.
//
// How to run it (from the repository root):
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader MAKEFUN_OUTPUT_DIR is not set, so the hand-in goes to
// /output instead.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-frontend.ts';

// Where this file lives is the repository root: the site, the screenshots
// and the vendor copy all sit next to it.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader reads MAKEFUN_OUTPUT_DIR when it is set; otherwise the hand-in
// belongs in /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps come straight from the bounty's RULES.txt: the text is
// capped at 160 KiB, screenshots/ holds 3 to 4 images of at most 256 KiB
// each, and app/ holds at most 993 entries totalling 16 MiB.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

// The two folders the hand-in is made of: the site itself and the
// screenshots taken of it running.
const handedIn = ['app', 'screenshots'] as const;

/** Copies one folder of the repository into the output directory, whole. */
function carryOver(folder: (typeof handedIn)[number]): void {
  cpSync(join(repoRoot, folder), join(outDir, folder), { recursive: true });
}

mkdirSync(outDir, { recursive: true });

// The whole site, as it stands, and every screenshot of it, in full.
for (const folder of handedIn) carryOver(folder);

// buildDossier reads app/ and screenshots/ back out of the output directory
// and returns the dossier as canonical JSON bytes; writing those bytes
// verbatim is what the gate compares against, so nothing here re-encodes
// or re-formats them.
const dossier = buildDossier(outDir, dossierCaps);
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`handed in ${outDir} (${dossier.length} bytes of dossier)`);
