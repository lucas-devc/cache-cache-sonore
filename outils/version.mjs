// À lancer avant chaque envoi : `node outils/version.mjs`.
// GitHub Pages laisse les navigateurs garder les fichiers 10 minutes. On ajoute donc une empreinte à leur
// adresse, et version.json permet à une page ancienne de s'apercevoir qu'elle l'est (voir js/fraicheur.js).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const lire = (f) => readFileSync(new URL(f, racine), 'utf8');
const sansVersion = (t) => t.replace(/\?v=[0-9a-f]{8}/g, '').replace(/(name="version" content=")[^"]*/, '$1');

const modules = readdirSync(new URL('js/', racine)).filter((f) => f.endsWith('.js')).sort();
const pages = ['index.html', 'stats.html'];
const fichiers = [...modules.map((f) => 'js/' + f), 'style.css', 'vendor/mqtt.min.js', 'vendor/qrcode.js'];

const somme = createHash('sha256');
for (const f of fichiers) somme.update(f).update(lire(f));
for (const p of pages) somme.update(sansVersion(lire(p)).replace(/<script type="importmap">.*?<\/script>/s, ''));
const version = somme.digest('hex').slice(0, 8);

const carte = JSON.stringify({ imports: Object.fromEntries(modules.map((f) => [`./js/${f}`, `./js/${f}?v=${version}`])) });
const sorties = { 'version.json': JSON.stringify({ version }) + '\n' };
for (const p of pages) {
  sorties[p] = sansVersion(lire(p))
    .replace(/(name="version" content=")/, `$1${version}`)
    .replace(/<script type="importmap">.*?<\/script>/s, () => `<script type="importmap">${carte}</script>`)
    .replace(/((?:src|href)="(?:js\/[\w.]+\.js|vendor\/[\w.]+\.js|style\.css))"/g, `$1?v=${version}"`);
}

const change = Object.keys(sorties).filter((f) => { try { return lire(f) !== sorties[f]; } catch { return true; } });
if (process.argv.includes('--verifier')) {
  if (change.length) { console.error('Version périmée : lancer node outils/version.mjs'); process.exit(1); }
} else {
  for (const f of change) writeFileSync(new URL(f, racine), sorties[f]);
  console.log(version, change.length ? 'mise à jour : ' + change.join(', ') : 'déjà à jour');
}
