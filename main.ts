// EMBERWING v5 entrypoint — "canyon gold, fog approach, storm rescue and
// neon night mail: 12 sorties, 3 aircraft". Hand the static game and its
// screenshots to the grader output folder, then write the dossier.
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The grader's /output is a root-owned mount point: never remove it
// itself (EACCES as uid 65534), only clear what is inside it.
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(outputDir)) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
// Copies inherit the read-only modes of the grader's /bot; make every
// output readable by any user before the grader reads it back.
const makeReadable = (path: string): void => {
  const st = statSync(path);
  chmodSync(path, st.isDirectory() ? 0o755 : 0o644);
  if (st.isDirectory()) for (const name of readdirSync(path)) makeReadable(join(path, name));
};
makeReadable(join(outputDir, 'game'));
makeReadable(join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
chmodSync(join(outputDir, 'dossier.json'), 0o644);
console.log(`EMBERWING dossier written: ${dossier.length} bytes to ${outputDir}`);
