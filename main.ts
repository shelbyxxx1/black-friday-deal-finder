import { cpSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const root = dirname(fileURLToPath(import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const sources = ['app', 'screenshots'].map(folder => realpathSync(join(root, folder)));
for (const source of sources) {
  const fromOutput = relative(destination, source);
  const fromSource = relative(source, destination);
  if (!fromOutput || !fromSource || (!fromOutput.startsWith('..') && !isAbsolute(fromOutput)) || (!fromSource.startsWith('..') && !isAbsolute(fromSource))) {
    throw new Error('The output directory must not contain, or be inside, the source directories.');
  }
}
mkdirSync(destination, { recursive: true });
for (const folder of ['app', 'screenshots']) {
  rmSync(join(destination, folder), { recursive: true, force: true });
  cpSync(join(root, folder), join(destination, folder), { recursive: true, errorOnExist: true });
}
const dossier = buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(destination, 'dossier.json'), dossier);
console.log(`Packaged app and screenshots; dossier.json: ${dossier.byteLength} bytes.`);
