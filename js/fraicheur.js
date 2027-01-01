// Recharge la page si une version plus récente du jeu est en ligne.
const actuelle = document.querySelector('meta[name=version]')?.content;

// `libre()` dit si l'on peut recharger sans rien interrompre.
export async function verifierVersion(libre) {
  try {
    const { version } = await (await fetch('version.json', { cache: 'no-store' })).json();
    if (!version || version === actuelle || !libre()) return;
    // Un seul essai par version : pas de rechargement en boucle si le cache résiste.
    if (sessionStorage.getItem('ccs.version') === version) return;
    sessionStorage.setItem('ccs.version', version);
    await fetch(location.pathname, { cache: 'reload' });
    if (libre()) location.reload();
  } catch { /* hors ligne : on joue avec la version présente */ }
}
