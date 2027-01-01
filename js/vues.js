// Morceaux d'écran communs à l'écran de salon et aux téléphones.
import * as J from './jeu.js';
import { compteurActif, reglerCompteur } from './compteur.js';
import { h, animal, chrono, chronoFin, dureeTexte, liste, LE, ordinal, points } from './ui.js';
/* global qrcode */

export const nomsDe = (v, role) => liste(v.joueurs.filter((j) => j.role === role).map((j) => j.nom));
export const nbRole = (v, role) => v.joueurs.filter((j) => j.role === role).length;
const nomDe = (v, id) => v.joueurs.find((j) => j.id === id)?.nom ?? '?';
const trouvaille = (v, j) => `${ordinal(j.place ?? 1)}${j.par ? `, par ${nomDe(v, j.par)}` : ' trouvé'}`;
const muet = (j) => !j.trouve && (!j.ok || !j.vis || !j.son);
const etatJoueur = (j) => (!j.tel ? 'Sans téléphone' : !j.ok ? 'Hors ligne' : !j.vis ? 'Page en arrière-plan' : !j.son ? 'Son bloqué : toucher l’écran' : 'Prêt');

// ---- Duel --------------------------------------------------------------------------

const EQUIPES = ['Violets', 'Oranges'];
const membres = (v, e) => v.joueurs.filter((j) => j.equipe === e);
const seul = (v, e) => membres(v, e).length === 1;
// À un contre un, on parle des joueurs ; sinon des équipes.
export const nomEquipe = (v, e, phrase = false) => (seul(v, e) ? membres(v, e)[0].nom : phrase ? `les ${EQUIPES[e]}` : EQUIPES[e]);
const maj1 = (t) => t[0].toUpperCase() + t.slice(1);
const accord = (v, e, un, plusieurs) => `${maj1(nomEquipe(v, e, true))} ${seul(v, e) ? un : plusieurs}`;
export const affiche = (v) => `${membres(v, 0).length} contre ${membres(v, 1).length}`;

export function scoreDuel(v, avecTemps = true) {
  const d = v.duel;
  return h('div', { class: 'score-duel' }, [0, 1].map((e) => h('div', { class: `camp-duel e${e}` },
    h('b', null, nomEquipe(v, e)), h('strong', null, String(d.points[e])),
    avecTemps && h('small', null, d.temps[e] === null ? 'pas encore caché' : `tenu ${chronoFin(d.temps[e])}`))));
}

export function consigneDuel(v, j) {
  const cache = j.equipe === v.duel.cacheur, premier = v.duel.entame ? '' : ' en premier';
  if (seul(v, j.equipe)) return cache ? `Tu caches${premier}` : 'Tu cherches';
  return `${EQUIPES[j.equipe]} : vous ${cache ? `cachez${premier}` : 'cherchez'}`;
}

const enTours = (n) => `${n} tour${n > 1 ? 's' : ''}`;

export function titreFin(v, moi) {
  const d = v.duel;
  if (!d) return v.joueurs.some((j) => j.cache && !j.trouve) ? 'Temps écoulé !' : 'Tout est retrouvé !';
  if (d.vainqueur !== null) return moi && moi.equipe === d.vainqueur && !seul(v, d.vainqueur) ? 'Votre équipe gagne le duel !' : moi && moi.equipe === d.vainqueur ? 'Tu gagnes le duel !' : accord(v, d.vainqueur, 'gagne le duel !', 'gagnent le duel !');
  if (!d.tourFini) return 'On échange !';
  return d.gagnantTour === null ? 'Égalité sur ce tour' : accord(v, d.gagnantTour, `gagne le tour ${d.tour}`, `gagnent le tour ${d.tour}`);
}

function resumeDuel(v) {
  const d = v.duel, c = d.cacheur, autre = 1 - c;
  if (!d.tourFini) return `${accord(v, c, 'a', 'ont')} tenu ${chronoFin(d.temps[c])}. ${accord(v, autre, 'cache', 'cachent')} à présent, et ${seul(v, autre) ? 'doit' : 'doivent'} faire mieux.`;
  if (d.vainqueur !== null) return `${accord(v, d.vainqueur, 'a', 'ont')} tenu ${chronoFin(d.temps[d.vainqueur])} au dernier tour, contre ${chronoFin(d.temps[1 - d.vainqueur])}.`;
  return d.gagnantTour === null ? 'Même temps des deux côtés : personne ne marque.' : `Il faut ${enTours(v.cfg.victoires)} pour gagner le duel.`;
}

// Bouton de l'hôte après les résultats.
export function boutonSuite(v, hote) {
  const d = v.duel, suite = !d ? 'Manche suivante' : d.vainqueur !== null ? 'Revanche' : d.tourFini ? 'Tour suivant' : 'Échanger les rôles';
  const suivre = () => {
    // Le cri s'arrête à la manche suivante : on perdrait vraiment un téléphone resté caché.
    const perdus = hote.vue().joueurs.filter((j) => j.perdu).map((j) => j.nom);
    if (perdus.length && !confirm(`Téléphone pas encore récupéré : ${liste(perdus)}. Il arrêtera de crier. Continuer ?`)) return;
    hote.agir(() => J.suivante(hote.s, Date.now()))();
  };
  return h('button', { class: 'principal', type: 'button', 'data-cle': 'go', onclick: suivre }, suite);
}

// ---- Salon : réservé à l'hôte -------------------------------------------------

export function tuileCode(hote) {
  const q = qrcode(0, 'M');
  q.addData(hote.lien());
  q.make();
  const partager = async (e) => {
    const b = e.currentTarget, url = hote.lien();
    try {
      if (navigator.share) await navigator.share({ title: 'Cache-cache sonore', text: `Rejoins mon salon ${hote.s.code}`, url });
      else { await navigator.clipboard.writeText(url); b.textContent = 'Lien copié'; }
    } catch { /* partage annulé */ }
  };
  return h('section', { class: 'tuile code' },
    h('h2', null, 'Inviter des joueurs'),
    h('div', { class: 'qr' }, qrImage(q)),
    h('p', null, 'Scanne, ou ouvre ', h('b', null, (location.host + location.pathname).replace(/\/$/, '')), ' et tape'),
    h('p', { class: 'code-lettres', id: 'code', 'aria-label': 'Code : ' + [...hote.s.code].join(' ') }, hote.s.code),
    h('button', { type: 'button', 'data-cle': 'partager', onclick: partager }, 'Envoyer le lien'));
}

// Liste des joueurs. Avec `hote`, on peut changer les camps, retirer et ajouter.
export function tuileJoueurs(v, hote, monId) {
  const n = v.joueurs.length, s = hote?.s;
  const camp = (j) => {
    const nom = v.duel ? EQUIPES[j.equipe] : j.role === 'c' ? 'Cache' : 'Cherche', classe = 'role ' + (v.duel ? 'e' + j.equipe : j.role);
    if (!hote) return h('span', { class: classe }, nom);
    return h('button', { type: 'button', class: classe, 'data-cle': 'r' + j.id, 'aria-label': `${j.nom} : ${nom}, changer de camp`, onclick: hote.agir(() => (v.duel ? J.changerEquipe(s, j.id) : J.basculerRole(s, j.id))) }, nom);
  };
  const ligne = (j) => h('li', { class: j.ok ? '' : 'absent' },
    animal(j.animal),
    h('span', { class: 'qui' }, h('b', null, j.nom, j.id === monId && ' (toi)'), h('small', null, j.id === v.hote ? 'Hôte' : etatJoueur(j)), !v.duel && j.score > 0 && h('small', null, points(j.score))),
    camp(j),
    hote && j.id !== v.hote && h('button', { type: 'button', class: 'croix', 'aria-label': `Retirer ${j.nom}`, onclick: hote.agir(() => J.retirer(s, j.id)) }, '×'));
  return h('section', { class: 'tuile joueurs' },
    h('h2', null, v.duel && n > 1 ? `Duel ${affiche(v)}` : n ? `${n} joueur${n > 1 ? 's' : ''}` : 'En attente des joueurs'),
    v.duel?.entame && scoreDuel(v),
    !n ? h('p', { class: 'vide' }, 'Chaque téléphone qui arrive choisit son animal.')
      : v.duel ? [0, 1].map((e) => h('div', { class: `equipe e${e}` }, h('h3', null, `Les ${EQUIPES[e]}`),
        membres(v, e).length ? h('ul', { class: 'liste-joueurs' }, membres(v, e).map(ligne)) : h('p', { class: 'vide' }, hote ? 'Personne. Touche l’équipe d’un joueur pour le faire changer.' : 'Personne pour l’instant.')))
        : h('ul', { class: 'liste-joueurs' }, v.joueurs.map(ligne)),
    hote && v.duel && n > 2 && h('button', { type: 'button', 'data-cle': 'melange', onclick: hote.agir(() => J.melangerEquipes(s)) }, 'Équipes au hasard'),
    hote && n < J.MAX_JOUEURS && h('form', { class: 'ajout', onsubmit: (e) => {
      e.preventDefault();
      const nom = e.target.nom.value.trim();
      e.target.nom.value = '';
      if (nom) hote.agir(() => J.ajouterSansTel(s, nom))();
    } },
      h('input', { name: 'nom', maxlength: 12, autocomplete: 'off', 'data-cle': 'ajout', placeholder: 'Joueur sans téléphone', 'aria-label': 'Prénom d’un joueur sans téléphone' }),
      h('button', { type: 'submit' }, 'Ajouter')));
}

let aideOuverte = false;
export function tuileReglages(hote) {
  const s = hote.s, c = J.nbCacheurs(s), n = s.joueurs.length, duel = J.enDuel(s);
  const bascule = (cle, titre, options) => h('fieldset', { class: 'bascule' }, h('legend', null, titre),
    options.map(([val, nom]) => h('label', null,
      h('input', { type: 'radio', name: cle, 'data-cle': cle + val, checked: s.cfg[cle] === val, onchange: hote.agir(() => J.regler(s, cle, val)) }), h('span', null, nom))));
  const pas = (cle, titre, texte, moins, plus) => h('div', { class: 'pas' },
    h('span', null, titre),
    h('button', { type: 'button', 'aria-label': `${titre} : moins`, 'data-cle': cle + '-', disabled: !moins, onclick: moins && hote.agir(moins) }, '−'),
    h('output', null, texte),
    h('button', { type: 'button', 'aria-label': `${titre} : plus`, 'data-cle': cle + '+', disabled: !plus, onclick: plus && hote.agir(plus) }, '+'));
  const choix = (cle, titre, format = dureeTexte) => {
    const l = J.CHOIX[cle], i = l.indexOf(s.cfg[cle]);
    return pas(cle, titre, format(l[i]), i > 0 && (() => J.regler(s, cle, l[i - 1])), i < l.length - 1 && (() => J.regler(s, cle, l[i + 1])));
  };
  return h('section', { class: 'tuile reglages' },
    h('h2', null, 'Réglages'),
    bascule('mode', 'Mode de jeu', [['libre', 'Classique'], ['duel', 'Duel']]),
    duel
      ? [choix('victoires', 'Tours à gagner', String),
        J.duelEntame(s) && h('button', { type: 'button', 'data-cle': 'zero', onclick: hote.agir(() => J.remiseAZero(s)) }, 'Recommencer le duel à zéro')]
      : [pas('c', 'Cacheurs', String(c), c > 1 && (() => J.reglerCacheurs(s, c - 1)), c < n - 1 && (() => J.reglerCacheurs(s, c + 1))),
        pas('s', 'Chercheurs', String(n - c), n - c > 1 && c > 0 && (() => J.reglerCacheurs(s, c + 1)), c > 1 && (() => J.reglerCacheurs(s, c - 1))),
        !s.hote && bascule('telephones', 'Téléphones à cacher', [['tous', 'Tous'], ['cacheurs', 'Ceux des cacheurs']])],
    choix('duree', 'Temps de recherche'),
    choix('cachette', 'Temps pour cacher'),
    choix('intervalle', 'Un cri toutes les'),
    h('label', { class: 'coche' },
      h('input', { type: 'checkbox', 'data-cle': 'compteur', checked: compteurActif(), onchange: (e) => reglerCompteur(e.target.checked) }),
      h('span', null, 'Compter mes parties', h('small', null, 'Facultatif. Ajoute 1 à un total en ligne, sans prénom ni code de salon.'))),
    h('details', { open: aideOuverte, ontoggle: (e) => { aideOuverte = e.target.open; } }, h('summary', null, duel ? 'Comment marche le duel' : 'Comment on marque des points'),
      duel ? [
        h('p', null, 'À chaque tour, les deux équipes cachent leurs téléphones l’une après l’autre.'),
        h('p', null, 'L’équipe dont les téléphones tiennent le plus longtemps gagne le tour. S’il y en a plusieurs, on fait la moyenne. Un téléphone introuvable compte pour tout le temps de recherche.'),
        h('p', null, `Le premier camp à ${enTours(s.cfg.victoires)} gagne le duel.`),
      ] : [
        h('p', null, 'Plus un téléphone est trouvé tard, plus il vaut cher : 10 points pour le premier, 20 pour le deuxième, 30 pour le troisième…'),
        h('p', null, 'Celui qui le trouve gagne ces points. Le cacheur les gagne aussi, avec jusqu’à 10 points de plus selon le temps tenu.'),
        h('p', null, 'Un téléphone introuvable rapporte le maximum au cacheur.',
          !s.hote && ' S’il y a plusieurs cacheurs, chacun garde les points de son téléphone et ils se partagent ceux des chercheurs.'),
      ]));
}

export function barreLancer(v, hote) {
  const bloque = J.empechement(hote.s, Date.now());
  const annonce = () => (v.duel ? `Tour ${v.duel.tour} : ${nomEquipe(v, v.duel.cacheur, true)} ${seul(v, v.duel.cacheur) ? 'cache' : 'cachent'}${v.duel.temps.some((t) => t !== null) ? '' : ' en premier'}.` : null);
  return h('footer', { class: 'lancer' },
    h('p', { role: 'status' }, bloque ?? annonce() ?? `${nomsDe(v, 'c')} ${nbRole(v, 'c') > 1 ? 'cachent' : 'cache'}, ${nomsDe(v, 's')} ${nbRole(v, 's') > 1 ? 'cherchent' : 'cherche'}.`),
    h('button', { class: 'principal', type: 'button', 'data-cle': 'go', disabled: !!bloque, onclick: hote.agir(() => J.lancer(hote.s, Date.now())) }, !v.duel ? 'Lancer la manche' : v.duel.entame ? 'Continuer le duel' : 'Lancer le duel'));
}

// ---- Chasse et résultats : écran commun et téléphones des chercheurs --------------

// signaler(id) : déclare trouvé un téléphone qui ne répond plus. arreter() : met fin à la manche.
export function tableauChasse(v, { signaler, arreter, alerte }) {
  const caches = v.joueurs.filter((j) => j.cache), reste = caches.filter((j) => !j.trouve).length;
  return [
    alerte && h('p', { class: 'alerte', role: 'status' }, alerte),
    v.duel && scoreDuel(v),
    h('h1', null, reste > 1 ? `Encore ${reste} animaux cachés` : 'Plus qu’un animal caché'),
    h('p', { class: 'chrono', id: 'chrono', role: 'timer' }),
    h('ul', { class: 'rangee' }, caches.map((j) => h('li', { id: 'a-' + j.id, class: 'carte ' + (j.trouve ? 'trouve' : 'cherche') }, animal(j.animal), h('b', null, j.nom),
      h('small', null, j.trouve ? trouvaille(v, j) : !muet(j) ? 'Caché' : j.ok ? 'Peut-être muet' : 'Ne répond plus'),
      muet(j) && h('button', { type: 'button', onclick: () => signaler(j.id) }, 'On l’a trouvé')))),
    h('p', { class: 'consigne' }, 'Écoutez bien. En trouvant un téléphone, touchez-le puis gardez le doigt sur le bouton.'),
    h('button', { class: 'discret', type: 'button', 'data-cle': 'stop', onclick: () => { if (confirm('Arrêter la manche pour tout le monde ?')) arreter(); } }, 'Arrêter la manche'),
  ];
}

// Chrono, tic-tac et animaux qui sautent quand ils crient, sans reconstruire la page.
export function animer(v, { phase, reste, ecoule }, memoire, tic) {
  const t = document.getElementById('chrono');
  if (!t) return;
  const sec = Math.ceil(reste / 1000);
  t.textContent = chrono(reste);
  t.classList.toggle('urgent', phase === 'chasse' && sec <= 10);
  if (sec !== memoire.sec) {
    memoire.sec = sec;
    if (sec > 0 && sec <= (phase === 'cache' ? 5 : 10)) tic();
  }
  if (phase !== 'chasse') return;
  for (const j of v.joueurs) {
    if (!j.cache || j.trouve) continue;
    const k = J.numeroCri(ecoule, j.rang, v.nbCaches, v.cfg.intervalle), cle = `${v.manche}/${j.id}`;
    if (k < 0 || memoire[cle] === k) continue;
    memoire[cle] = k;
    const e = document.getElementById('a-' + j.id);
    e?.classList.remove('crie');
    void e?.offsetWidth;
    e?.classList.add('crie');
  }
}

export function resumeFin(v) {
  const cri = v.joueurs.filter((j) => j.perdu).map((j) => LE[j.animal]);
  if (v.duel) return resumeDuel(v) + (cri.length ? ` Récupérez ${liste(cri)} : ${cri.length > 1 ? 'ces téléphones crient' : 'ce téléphone crie'} encore.` : '');
  const rates = v.joueurs.filter((j) => j.cache && !j.trouve), pluriel = rates.length > 1;
  return rates.length
    ? `Personne n’a trouvé ${liste(rates.map((j) => LE[j.animal]))}. ${pluriel ? 'Ces téléphones crient' : 'Ce téléphone crie'} en boucle jusqu’à ce qu’on ${pluriel ? 'les' : 'le'} touche.`
    : `Il a fallu ${chrono(v.temps)} pour trouver tous les téléphones.`;
}

export function resultats(v, monId) {
  const classement = [...v.joueurs].sort((a, b) => b.score - a.score);
  return [
    v.duel && scoreDuel(v),
    h('ul', { class: 'rangee' }, v.joueurs.filter((j) => j.cache).sort((a, b) => (a.place || 99) - (b.place || 99)).map((j) => h('li', { class: 'carte ' + (j.trouve ? 'trouve' : 'cherche') },
      animal(j.animal), h('b', null, j.nom), h('small', null, j.trouve ? trouvaille(v, j) : 'Introuvable'), h('strong', { class: 'valeur' }, v.duel ? chronoFin(j.tenu) : `${j.valeur ?? 0} pts`)))),
    v.duel ? null : h('section', { class: 'tuile scores' }, h('h2', null, 'Points'),
      h('ol', null, classement.map((j) => h('li', null, h('span', null, j.nom, j.id === monId && ' (toi)'), h('small', null, `+${j.gain}`), h('b', null, String(j.score)))))),
  ];
}

function qrImage(q) {
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR code du salon" shape-rendering="crispEdges"><path d="${d}" fill="#12324a"/></svg>`;
  return t.content.firstChild;
}
