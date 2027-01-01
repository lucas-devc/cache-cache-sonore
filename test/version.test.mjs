import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('la version des pages correspond aux fichiers', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../outils/version.mjs', import.meta.url)), '--verifier'], { stdio: 'pipe' });
});
