// Gère le salon depuis l'appareil qui l'a créé : reçoit les téléphones, fait avancer la partie, diffuse l'état.
// Ne dessine rien : ecran.js (écran commun) ou tel.js (hôte qui joue) s'en charge.
import * as J from './jeu.js';
import { Lien, alea, numero } from './net.js';
import { compteurActif, compterManche } from './compteur.js';

const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SAUVEGARDE = 'ccs.salon2';
const nouveauCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map((x) => LETTRES[x % 24]).join('');

export function salonSauvegarde() {
  try {
    const s = JSON.parse(localStorage.getItem(SAUVEGARDE));
    return s && Date.now() - s.le < 3 * 3600e3 ? s.salon : null;
  } catch { return null; }
}

// idJoueur : identifiant de l'hôte s'il joue, null pour un écran commun.
export function creerHote({ idJoueur = null, reprise = null }) {
  const s = reprise ?? J.nouveauSalon(nouveauCode(), alea(), idJoueur);
  let mancheVue = s.manche;
  let lien, dernierEnvoi = 0, sauve = 0, prevue = '', fini = false, surVue = () => {};

  const hote = {
    s,
    relie: false,
    abonner(f) { surVue = f; },
    vue: () => J.vue(s, Date.now()),
    // Modifie la partie puis prévient tout le monde.
    agir: (f) => () => { f(); maj(); },
    // Message du joueur local : même chemin que les autres téléphones, sans passer par le réseau.
    recevoir(m) { if (J.recevoir(s, { ...m, n: numero() }, Date.now())) maj(); },
    lien: () => location.origin + location.pathname + location.search + '#' + s.code,
    reveiller: () => lien.reveiller(),
    fermer() {
      fini = true;
      clearInterval(boucle);
      lien.envoyer({ hid: s.hid, ferme: true });
      setTimeout(() => lien.fermer(), 400);
      localStorage.removeItem(SAUVEGARDE);
    },
  };

  function ouvrir() {
    lien = new Lien(s.code, 'ecran', (m, echo) => {
      if (echo) {
        // Un autre hôte utilise déjà ce code : on en prend un autre tant que personne n'est là.
        if (m.hid !== s.hid && !s.joueurs.some((j) => j.tel && j.id !== s.hote)) { lien.fermer(); s.code = nouveauCode(); ouvrir(); maj(); }
        return;
      }
      if (J.recevoir(s, m, Date.now())) maj();
    }, (ok) => { hote.relie = ok; maj(); });
  }

  function diffuser(v) { dernierEnvoi = Date.now(); lien.envoyer(v); }

  function maj() {
    if (fini || !lien) return;
    if (s.manche !== mancheVue) {
      mancheVue = s.manche;
      if (compteurActif()) { compterManche(!s.compte); s.compte = true; }
    }
    const v = hote.vue();
    const c = JSON.stringify([{ ...v, reste: 0 }, s.code]);
    if (c !== prevue || Date.now() - dernierEnvoi > 2000) diffuser(v);
    if (c !== prevue || Date.now() - sauve > 5000) {
      sauve = Date.now();
      try { localStorage.setItem(SAUVEGARDE, JSON.stringify({ le: sauve, salon: s })); } catch { /* stockage plein ou bloqué */ }
    }
    prevue = c;
    surVue(v);
  }

  const boucle = setInterval(() => { J.avancer(s, Date.now()); maj(); }, 100);
  ouvrir();
  return hote;
}
