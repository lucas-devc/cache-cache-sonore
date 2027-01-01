// L'écran du salon : il joue le rôle de la télé. C'est lui qui fait autorité sur la partie.
import * as J from './jeu.js';
import { Lien, alea } from './net.js';
import { activerSon, jouer } from './sons.js';
import { h, afficher, animal, chrono, dureeTexte, liste, LE, ordinal, points, resterAllume } from './ui.js';

const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SAUVEGARDE = 'ccs.ecran2';
const nouveauCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map((x) => LETTRES[x % 24]).join('');
/* global qrcode */

export function salonSauvegarde() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SAUVEGARDE));
    return s && Date.now() - s.le < 3 * 3600e3 ? s.salon : null;
  } catch { return null; }
}

export function lancerEcran(quitter, reprise) {
  const s = reprise ?? J.nouveauSalon(nouveauCode(), alea());
  let lien, clef = '', dernierEnvoi = 0, dernierTic = null, phaseVue = s.phase, relie = false, fini = false, aide = false;
  const cris = new Map();

  const ouvrir = () => {
    lien = new Lien(s.code, 'ecran', (m, echo) => {
      if (echo) {
        // Un autre écran utilise déjà ce code : on en prend un autre tant que personne n'est là.
        if (m.hid !== s.hid && !s.joueurs.some((j) => j.tel)) { lien.fermer(); s.code = nouveauCode(); ouvrir(); maj(); }
        return;
      }
      if (J.recevoir(s, m, Date.now())) maj();
    }, (ok) => { relie = ok; maj(); });
  };

  const diffuser = () => { dernierEnvoi = Date.now(); lien.envoyer(J.vue(s, Date.now())); };

  let prevue = '';
  function maj() {
    if (fini || !lien) return;
    const v = J.vue(s, Date.now());
    if (s.phase !== phaseVue) {
      if (s.phase === 'chasse') { jouer('depart'); cris.clear(); }
      if (s.phase === 'fin') jouer(s.joueurs.some((j) => j.cache && !j.trouve) ? 'perdu' : 'gagne');
      phaseVue = s.phase;
      scrollTo(0, 0);
    }
    const c = JSON.stringify([{ ...v, reste: 0 }, relie, s.code]);
    if (c !== prevue) {
      prevue = c;
      try { sessionStorage.setItem(SAUVEGARDE, JSON.stringify({ le: Date.now(), salon: s })); } catch { /* stockage plein ou bloqué */ }
      diffuser();
    }
    if (c !== clef) { clef = c; dessiner(v); }
    compteur(v);
  }
  const agir = (f) => () => { f(); maj(); };

  const boucle = setInterval(() => {
    J.avancer(s, Date.now());
    maj();
    if (Date.now() - dernierEnvoi > 2000) diffuser();
  }, 100);

  // Met à jour le chrono et fait sauter les animaux qui crient, sans reconstruire la page.
  function compteur(v) {
    const t = document.getElementById('chrono');
    if (!t) return;
    const sec = Math.ceil(v.reste / 1000);
    t.textContent = chrono(v.reste);
    t.classList.toggle('urgent', sec <= 10 && v.phase === 'chasse');
    document.getElementById('bientot')?.toggleAttribute('disabled', v.reste <= 5000);
    if (sec !== dernierTic) {
      dernierTic = sec;
      if (sec > 0 && sec <= (v.phase === 'cache' ? 5 : 10)) jouer('tic', 0.6);
    }
    if (v.phase !== 'chasse') return;
    for (const j of v.joueurs) {
      if (!j.cache || j.trouve) continue;
      const k = J.numeroCri(s.cfg.duree * 1000 - v.reste, j.rang, v.nbCaches, s.cfg.intervalle);
      if (k >= 0 && cris.get(j.id) !== k) {
        cris.set(j.id, k);
        const e = document.getElementById('a-' + j.id);
        e?.classList.remove('crie');
        void e?.offsetWidth;
        e?.classList.add('crie');
      }
    }
  }

  const noms = (v, role) => liste(v.joueurs.filter((j) => j.role === role).map((j) => j.nom));
  const DESSIN = { salon, cache, chasse, fin };
  const dessiner = (v) => DESSIN[v.phase](v);

  function pas(cle, titre, texte, moins, plus, aide) {
    return h('div', { class: 'pas' },
      h('span', { class: 'pas-titre' }, titre, aide && h('small', null, aide)),
      h('button', { type: 'button', 'aria-label': `${titre} : moins`, 'data-cle': cle + '-', disabled: !moins, onclick: moins && agir(moins) }, '−'),
      h('output', null, texte),
      h('button', { type: 'button', 'aria-label': `${titre} : plus`, 'data-cle': cle + '+', disabled: !plus, onclick: plus && agir(plus) }, '+'));
  }
  function pasChoix(cle, titre, format) {
    const l = J.CHOIX[cle], i = l.indexOf(s.cfg[cle]);
    return pas(cle, titre, format(l[i]), i > 0 && (() => J.regler(s, cle, l[i - 1])), i < l.length - 1 && (() => J.regler(s, cle, l[i + 1])));
  }

  function salon(v) {
    const url = location.origin + location.pathname + location.search + '#' + s.code;
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    const c = J.nbCacheurs(s), n = s.joueurs.length, bloque = J.empechement(s, Date.now());
    afficher('salon',
      h('header', { class: 'barre' },
        h('h1', null, 'Le salon'),
        !relie && h('p', { class: 'alerte', role: 'status' }, 'Connexion au relais…'),
        h('button', { class: 'discret', type: 'button', 'data-cle': 'fermer', onclick: fermer }, 'Fermer le salon')),
      h('div', { class: 'salon-grille' },
        h('section', { class: 'tuile code' },
          h('h2', null, 'Rejoindre avec un téléphone'),
          h('div', { class: 'qr' }, qrImage(q)),
          h('p', null, 'Scanne, ou ouvre ', h('b', null, (location.host + location.pathname).replace(/\/$/, '')), ' et tape'),
          h('p', { class: 'code-lettres', id: 'code', 'aria-label': 'Code : ' + [...s.code].join(' ') }, s.code)),
        h('section', { class: 'tuile joueurs' },
          h('h2', null, n ? `${n} joueur${n > 1 ? 's' : ''}` : 'En attente des joueurs'),
          n ? h('ul', { class: 'liste-joueurs' }, v.joueurs.map((j) => h('li', { class: j.ok ? '' : 'absent' },
            animal(j.animal),
            h('span', { class: 'qui' }, h('b', null, j.nom), h('small', null, etatJoueur(j)), j.score > 0 && h('small', null, points(j.score))),
            h('button', { type: 'button', class: 'role ' + j.role, 'data-cle': 'r' + j.id, 'aria-label': `${j.nom} ${j.role === 'c' ? 'cache' : 'cherche'}, changer de camp`, onclick: agir(() => J.basculerRole(s, j.id)) }, j.role === 'c' ? 'Cache' : 'Cherche'),
            h('button', { type: 'button', class: 'croix', 'aria-label': `Retirer ${j.nom}`, onclick: agir(() => J.retirer(s, j.id)) }, '×'))))
            : h('p', { class: 'vide' }, 'Chaque téléphone qui arrive choisit son animal.'),
          n < J.MAX_JOUEURS && h('form', { class: 'ajout', onsubmit: (e) => {
            e.preventDefault();
            const nom = e.target.nom.value.trim();
            if (nom) { J.ajouterSansTel(s, nom); maj(); }
          } },
            h('input', { name: 'nom', maxlength: 12, autocomplete: 'off', 'data-cle': 'ajout', placeholder: 'Joueur sans téléphone', 'aria-label': 'Prénom d’un joueur sans téléphone' }),
            h('button', { type: 'submit' }, 'Ajouter'))),
        h('section', { class: 'tuile reglages' },
          h('h2', null, 'Réglages'),
          pas('c', 'Cacheurs', String(c), c > 1 && (() => J.reglerCacheurs(s, c - 1)), c < n - 1 && (() => J.reglerCacheurs(s, c + 1))),
          pas('s', 'Chercheurs', String(n - c), n - c > 1 && c > 0 && (() => J.reglerCacheurs(s, c + 1)), c > 1 && (() => J.reglerCacheurs(s, c - 1))),
          h('fieldset', { class: 'bascule' }, h('legend', null, 'Téléphones à cacher'),
            [['tous', 'Tous'], ['cacheurs', 'Ceux des cacheurs']].map(([val, t]) => h('label', null,
              h('input', { type: 'radio', name: 'telephones', 'data-cle': 't' + val, checked: s.cfg.telephones === val, onchange: agir(() => J.regler(s, 'telephones', val)) }), h('span', null, t)))),
          pasChoix('duree', 'Temps de recherche', dureeTexte),
          pasChoix('cachette', 'Temps pour cacher', dureeTexte),
          pasChoix('intervalle', 'Un cri toutes les', dureeTexte),
          h('details', { open: aide, ontoggle: (e) => { aide = e.target.open; } }, h('summary', null, 'Comment on marque des points'),
            h('p', null, 'Plus un téléphone est trouvé tard, plus il vaut cher : 10 points pour le premier, 20 pour le deuxième, 30 pour le troisième…'),
            h('p', null, 'Celui qui le trouve gagne ces points. Le cacheur les gagne aussi, avec jusqu’à 10 points de plus selon le temps tenu.'),
            h('p', null, 'Un téléphone introuvable rapporte le maximum au cacheur. S’il y a plusieurs cacheurs, chacun garde les points de son téléphone et ils se partagent ceux des chercheurs.'))),
      ),
      h('footer', { class: 'lancer' },
        h('p', { role: 'status' }, bloque ?? `${noms(v, 'c')} ${c > 1 ? 'cachent' : 'cache'}, ${noms(v, 's')} ${n - c > 1 ? 'cherchent' : 'cherche'}.`),
        h('button', { class: 'principal', type: 'button', 'data-cle': 'go', disabled: !!bloque, onclick: agir(() => J.lancer(s, Date.now())) }, 'Lancer la manche')));
  }

  const etatJoueur = (j) => (!j.tel ? 'Sans téléphone' : !j.ok ? 'Hors ligne' : !j.vis ? 'Page en arrière-plan' : !j.son ? 'Son bloqué : toucher l’écran' : 'Prêt');

  function cache(v) {
    const plusieurs = J.nbCacheurs(s) > 1, ch = v.joueurs.filter((j) => j.role === 's').length > 1;
    const tous = v.nbCaches === 1 ? 'le téléphone' : 'les téléphones';
    afficher('salon centre',
      h('h1', null, `${noms(v, 'c')}, ${plusieurs ? 'cachez' : 'cache'} ${tous} !`),
      h('p', { class: 'chrono', id: 'chrono', role: 'timer' }),
      h('ul', { class: 'rangee' }, v.joueurs.filter((j) => j.cache).map((j) => h('li', { class: 'carte' }, animal(j.animal), h('b', null, j.nom)))),
      h('p', { class: 'consigne' }, `${noms(v, 's')}, ${ch ? 'sortez' : 'sors'} de la pièce et ${ch ? 'attendez' : 'attends'} le signal.`),
      h('p', { class: 'note' }, 'Laissez les écrans allumés. Jamais dans un four, une machine à laver ou près de l’eau.'),
      h('button', { class: 'principal', id: 'bientot', type: 'button', onclick: agir(() => J.cestCache(s, Date.now())) }, 'C’est caché !'),
      h('button', { class: 'discret', type: 'button', onclick: agir(() => J.retourSalon(s)) }, 'Annuler'));
  }

  function chasse(v) {
    const reste = v.joueurs.filter((j) => j.cache && !j.trouve).length;
    afficher('nuit centre',
      h('h1', null, reste > 1 ? `Encore ${reste} animaux cachés` : 'Plus qu’un animal caché'),
      h('p', { class: 'chrono', id: 'chrono', role: 'timer' }),
      h('ul', { class: 'rangee' }, v.joueurs.filter((j) => j.cache).map((j) => {
        const perdu = !j.trouve && (!j.ok || !j.vis || !j.son);
        return h('li', { id: 'a-' + j.id, class: 'carte ' + (j.trouve ? 'trouve' : 'cherche') }, animal(j.animal), h('b', null, j.nom),
          h('small', null, j.trouve ? trouvaille(v, j) : perdu ? (j.ok ? 'Peut-être muet' : 'Ne répond plus') : 'Caché'),
          perdu && h('button', { type: 'button', onclick: agir(() => J.marquerTrouve(s, j.id, Date.now())) }, 'On l’a trouvé'));
      })),
      h('p', { class: 'consigne' }, 'Écoutez bien. En trouvant un téléphone, touchez-le puis gardez le doigt sur le bouton.'),
      h('button', { class: 'discret', type: 'button', onclick: agir(() => J.retourSalon(s)) }, 'Arrêter la manche'));
  }
  const nomDe = (v, id) => v.joueurs.find((j) => j.id === id)?.nom ?? '?';
  const trouvaille = (v, j) => `${ordinal(j.place)}${j.par ? `, par ${nomDe(v, j.par)}` : ' trouvé'}`;

  function fin(v) {
    const rates = v.joueurs.filter((j) => j.cache && !j.trouve);
    const classement = [...v.joueurs].sort((a, b) => b.score - a.score);
    afficher('salon centre',
      h('h1', null, rates.length ? 'Temps écoulé !' : 'Tout est retrouvé !'),
      h('p', { class: 'consigne' }, rates.length
        ? `${noms(v, 'c')} ${J.nbCacheurs(s) > 1 ? 'gagnent' : 'gagne'} : personne n’a trouvé ${liste(rates.map((j) => LE[j.animal]))}. ${rates.length > 1 ? 'Ces téléphones crient' : 'Ce téléphone crie'} en boucle jusqu’à ce qu’on ${rates.length > 1 ? 'les' : 'le'} touche.`
        : `En ${chrono(v.temps)}. ${J.nbCacheurs(s) > 1 ? 'Les cacheurs ont' : noms(v, 'c') + ' a'} perdu.`),
      h('ul', { class: 'rangee' }, v.joueurs.filter((j) => j.cache).sort((a, b) => (a.place || 99) - (b.place || 99)).map((j) => h('li', { class: 'carte ' + (j.trouve ? 'trouve' : 'cherche') },
        animal(j.animal), h('b', null, j.nom), h('small', null, j.trouve ? trouvaille(v, j) : 'Introuvable'), h('strong', { class: 'valeur' }, `${j.valeur} pts`)))),
      h('section', { class: 'tuile scores' }, h('h2', null, 'Points'),
        h('ol', null, classement.map((j) => h('li', null, h('span', null, j.nom), h('small', null, `+${j.gain}`), h('b', null, String(j.score)))))),
      h('button', { class: 'principal', type: 'button', 'data-cle': 'go', onclick: agir(() => J.retourSalon(s)) }, 'Manche suivante'));
  }

  function fermer() {
    if (s.joueurs.some((j) => j.tel) && !confirm('Fermer le salon pour tout le monde ?')) return;
    fini = true;
    clearInterval(boucle);
    lien.envoyer({ hid: s.hid, ferme: true });
    setTimeout(() => lien.fermer(), 400);
    sessionStorage.removeItem(SAUVEGARDE);
    quitter();
  }

  activerSon();
  resterAllume();
  // Après un rechargement, on repart avec le son dès le premier appui.
  addEventListener('pointerdown', () => activerSon(), { passive: true });
  ouvrir();
  maj();
}

function qrImage(q) {
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR code du salon" shape-rendering="crispEdges"><path d="${d}" fill="#12324a"/></svg>`;
  return t.content.firstChild;
}
