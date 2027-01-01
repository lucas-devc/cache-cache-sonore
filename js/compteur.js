// Compteur de parties, facultatif et coupé par défaut. C'est l'hôte qui l'active dans les réglages.
// Il ajoute 1 à un total en ligne (Abacus, https://github.com/JasonLovesDoggo/abacus). Aucun prénom,
// code de salon ni identifiant n'est envoyé ; comme tout site, le service voit l'adresse IP de la requête.

const ESPACE = 'cache-cache-sonore';
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
// En local, rien n'est compté, sauf adresse de test : ?compteur=http://localhost:9003
const BASE = local ? new URLSearchParams(location.search).get('compteur') : 'https://abacus.jasoncameron.dev';

const lire = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
const ecrire = (cle, v) => { try { if (v === null) localStorage.removeItem(cle); else localStorage.setItem(cle, v); } catch { /* stockage bloqué */ } };

export const compteurActif = () => lire('ccs.compteur') === 'oui';
export function reglerCompteur(actif) {
  ecrire('ccs.compteur', actif ? 'oui' : null);
  if (!actif) ecrire('ccs.jour', null);
}

function plusUn(cle) {
  if (!BASE) return;
  // Un échec est sans conséquence : le jeu ne dépend jamais du compteur.
  fetch(`${BASE}/hit/${ESPACE}/${cle}`, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true }).catch(() => {});
}

// Appelé à chaque manche lancée. `premiere` : première manche comptée de ce salon.
export function compterManche(premiere) {
  plusUn('manches');
  if (!premiere) return;
  plusUn('parties');
  // Revenu jouer un autre jour : la date reste sur l'appareil, seul le « +1 » part.
  const jour = new Date().toLocaleDateString('sv'), avant = lire('ccs.jour');
  if (avant && avant !== jour) plusUn('retours');
  ecrire('ccs.jour', jour);
}

// null si le service ne répond pas, 0 si rien n'a encore été compté.
export async function total(cle) {
  if (!BASE) return null;
  try {
    const r = await fetch(`${BASE}/get/${ESPACE}/${cle}`, { credentials: 'omit', cache: 'no-store' });
    if (r.status === 404) return 0;
    const v = r.ok ? (await r.json()).value : null;
    return Number.isFinite(v) ? v : null;
  } catch { return null; }
}
