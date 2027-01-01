// Écran commun facultatif (télé, ordinateur, tablette) : il montre la partie mais ne joue pas.
import * as J from './jeu.js';
import { creerHote } from './hote.js';
import { activerSon, jouer } from './sons.js';
import { h, afficher, animal, resterAllume } from './ui.js';
import { nomsDe, nbRole, tuileCode, tuileJoueurs, tuileReglages, barreLancer, tableauChasse, animer, resumeFin, resultats } from './vues.js';

export function lancerEcran(quitter, reprise) {
  const hote = creerHote({ reprise }), s = hote.s, memoire = {};
  let clef = '', phaseVue = s.phase;
  const reveiller = () => activerSon();

  hote.abonner((v) => {
    if (v.phase !== phaseVue) {
      phaseVue = v.phase;
      if (phaseVue === 'chasse') jouer('depart');
      if (phaseVue === 'fin') jouer(v.joueurs.some((j) => j.cache && !j.trouve) ? 'perdu' : 'gagne');
      scrollTo(0, 0);
    }
    const c = JSON.stringify([{ ...v, reste: 0 }, hote.relie, s.code]);
    if (c !== clef) { clef = c; PAGES[v.phase](v); }
    animer(v, { phase: v.phase, reste: v.reste, ecoule: v.cfg.duree * 1000 - v.reste }, memoire, () => jouer('tic', 0.6));
    document.getElementById('bientot')?.toggleAttribute('disabled', v.reste <= 5000);
  });

  const PAGES = {
    salon: (v) => afficher('salon',
      h('header', { class: 'barre' },
        h('h1', null, 'Le salon'),
        !hote.relie && h('p', { class: 'alerte', role: 'status' }, 'Connexion au relais…'),
        h('button', { class: 'discret', type: 'button', 'data-cle': 'fermer', onclick: fermer }, 'Fermer le salon')),
      h('div', { class: 'salon-grille' }, tuileCode(hote), tuileJoueurs(v, hote), tuileReglages(hote)),
      barreLancer(v, hote)),

    cache: (v) => {
      const ch = nbRole(v, 's') > 1;
      afficher('salon centre',
        h('h1', null, `${nomsDe(v, 'c')}, ${nbRole(v, 'c') > 1 ? 'cachez' : 'cache'} ${v.nbCaches === 1 ? 'le téléphone' : 'les téléphones'} !`),
        h('p', { class: 'chrono', id: 'chrono', role: 'timer' }),
        h('ul', { class: 'rangee' }, v.joueurs.filter((j) => j.cache).map((j) => h('li', { class: 'carte' }, animal(j.animal), h('b', null, j.nom)))),
        h('p', { class: 'consigne' }, `${nomsDe(v, 's')}, ${ch ? 'sortez' : 'sors'} de la pièce et ${ch ? 'attendez' : 'attends'} le signal.`),
        h('p', { class: 'note' }, 'Laissez les écrans allumés. Jamais dans un four, une machine à laver ou près de l’eau.'),
        h('button', { class: 'principal', id: 'bientot', type: 'button', onclick: hote.agir(() => J.cestCache(s, Date.now())) }, 'C’est caché !'),
        h('button', { class: 'discret', type: 'button', onclick: hote.agir(() => J.retourSalon(s)) }, 'Annuler'));
    },

    chasse: (v) => afficher('nuit centre', tableauChasse(v, {
      signaler: (id) => hote.agir(() => J.marquerTrouve(s, id, Date.now()))(),
      arreter: hote.agir(() => J.retourSalon(s)),
    })),

    fin: (v) => afficher('salon centre',
      h('h1', null, v.joueurs.some((j) => j.cache && !j.trouve) ? 'Temps écoulé !' : 'Tout est retrouvé !'),
      h('p', { class: 'consigne' }, resumeFin(v)),
      resultats(v),
      h('button', { class: 'principal', type: 'button', 'data-cle': 'go', onclick: hote.agir(() => J.retourSalon(s)) }, 'Manche suivante')),
  };

  function fermer() {
    if (s.joueurs.some((j) => j.tel) && !confirm('Fermer le salon pour tout le monde ?')) return;
    removeEventListener('pointerdown', reveiller);
    hote.fermer();
    quitter();
  }

  activerSon();
  resterAllume();
  addEventListener('pointerdown', reveiller, { passive: true });
}
