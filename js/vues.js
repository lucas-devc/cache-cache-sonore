// Morceaux d'écran communs à l'écran de salon et aux téléphones.
import * as J from './jeu.js';
import { h, animal, chrono, dureeTexte, liste, LE, ordinal, points } from './ui.js';
/* global qrcode */

export const nomsDe = (v, role) => liste(v.joueurs.filter((j) => j.role === role).map((j) => j.nom));
export const nbRole = (v, role) => v.joueurs.filter((j) => j.role === role).length;
const nomDe = (v, id) => v.joueurs.find((j) => j.id === id)?.nom ?? '?';
const trouvaille = (v, j) => `${ordinal(j.place ?? 1)}${j.par ? `, par ${nomDe(v, j.par)}` : ' trouvé'}`;
const muet = (j) => !j.trouve && (!j.ok || !j.vis || !j.son);
const etatJoueur = (j) => (!j.tel ? 'Sans téléphone' : !j.ok ? 'Hors ligne' : !j.vis ? 'Page en arrière-plan' : !j.son ? 'Son bloqué : toucher l’écran' : 'Prêt');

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
  return h('section', { class: 'tuile joueurs' },
    h('h2', null, n ? `${n} joueur${n > 1 ? 's' : ''}` : 'En attente des joueurs'),
    n ? h('ul', { class: 'liste-joueurs' }, v.joueurs.map((j) => h('li', { class: j.ok ? '' : 'absent' },
      animal(j.animal),
      h('span', { class: 'qui' }, h('b', null, j.nom, j.id === monId && ' (toi)'), h('small', null, j.id === v.hote ? 'Hôte' : etatJoueur(j)), j.score > 0 && h('small', null, points(j.score))),
      hote
        ? h('button', { type: 'button', class: 'role ' + j.role, 'data-cle': 'r' + j.id, 'aria-label': `${j.nom} ${j.role === 'c' ? 'cache' : 'cherche'}, changer de camp`, onclick: hote.agir(() => J.basculerRole(s, j.id)) }, j.role === 'c' ? 'Cache' : 'Cherche')
        : h('span', { class: 'role ' + j.role }, j.role === 'c' ? 'Cache' : 'Cherche'),
      hote && j.id !== v.hote && h('button', { type: 'button', class: 'croix', 'aria-label': `Retirer ${j.nom}`, onclick: hote.agir(() => J.retirer(s, j.id)) }, '×'))))
      : h('p', { class: 'vide' }, 'Chaque téléphone qui arrive choisit son animal.'),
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
  const s = hote.s, c = J.nbCacheurs(s), n = s.joueurs.length;
  const pas = (cle, titre, texte, moins, plus) => h('div', { class: 'pas' },
    h('span', null, titre),
    h('button', { type: 'button', 'aria-label': `${titre} : moins`, 'data-cle': cle + '-', disabled: !moins, onclick: moins && hote.agir(moins) }, '−'),
    h('output', null, texte),
    h('button', { type: 'button', 'aria-label': `${titre} : plus`, 'data-cle': cle + '+', disabled: !plus, onclick: plus && hote.agir(plus) }, '+'));
  const choix = (cle, titre) => {
    const l = J.CHOIX[cle], i = l.indexOf(s.cfg[cle]);
    return pas(cle, titre, dureeTexte(l[i]), i > 0 && (() => J.regler(s, cle, l[i - 1])), i < l.length - 1 && (() => J.regler(s, cle, l[i + 1])));
  };
  return h('section', { class: 'tuile reglages' },
    h('h2', null, 'Réglages'),
    pas('c', 'Cacheurs', String(c), c > 1 && (() => J.reglerCacheurs(s, c - 1)), c < n - 1 && (() => J.reglerCacheurs(s, c + 1))),
    pas('s', 'Chercheurs', String(n - c), n - c > 1 && c > 0 && (() => J.reglerCacheurs(s, c + 1)), c > 1 && (() => J.reglerCacheurs(s, c - 1))),
    !s.hote && h('fieldset', { class: 'bascule' }, h('legend', null, 'Téléphones à cacher'),
      [['tous', 'Tous'], ['cacheurs', 'Ceux des cacheurs']].map(([val, t]) => h('label', null,
        h('input', { type: 'radio', name: 'telephones', 'data-cle': 't' + val, checked: s.cfg.telephones === val, onchange: hote.agir(() => J.regler(s, 'telephones', val)) }), h('span', null, t)))),
    choix('duree', 'Temps de recherche'),
    choix('cachette', 'Temps pour cacher'),
    choix('intervalle', 'Un cri toutes les'),
    h('details', { open: aideOuverte, ontoggle: (e) => { aideOuverte = e.target.open; } }, h('summary', null, 'Comment on marque des points'),
      h('p', null, 'Plus un téléphone est trouvé tard, plus il vaut cher : 10 points pour le premier, 20 pour le deuxième, 30 pour le troisième…'),
      h('p', null, 'Celui qui le trouve gagne ces points. Le cacheur les gagne aussi, avec jusqu’à 10 points de plus selon le temps tenu.'),
      h('p', null, 'Un téléphone introuvable rapporte le maximum au cacheur.',
        !s.hote && ' S’il y a plusieurs cacheurs, chacun garde les points de son téléphone et ils se partagent ceux des chercheurs.')));
}

export function barreLancer(v, hote) {
  const bloque = J.empechement(hote.s, Date.now());
  return h('footer', { class: 'lancer' },
    h('p', { role: 'status' }, bloque ?? `${nomsDe(v, 'c')} ${nbRole(v, 'c') > 1 ? 'cachent' : 'cache'}, ${nomsDe(v, 's')} ${nbRole(v, 's') > 1 ? 'cherchent' : 'cherche'}.`),
    h('button', { class: 'principal', type: 'button', 'data-cle': 'go', disabled: !!bloque, onclick: hote.agir(() => J.lancer(hote.s, Date.now())) }, 'Lancer la manche'));
}

// ---- Chasse et résultats : écran commun et téléphones des chercheurs --------------

// signaler(id) : déclare trouvé un téléphone qui ne répond plus. arreter() : met fin à la manche.
export function tableauChasse(v, { signaler, arreter, alerte }) {
  const caches = v.joueurs.filter((j) => j.cache), reste = caches.filter((j) => !j.trouve).length;
  return [
    alerte && h('p', { class: 'alerte', role: 'status' }, alerte),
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
  const rates = v.joueurs.filter((j) => j.cache && !j.trouve), pluriel = rates.length > 1;
  return rates.length
    ? `Personne n’a trouvé ${liste(rates.map((j) => LE[j.animal]))}. ${pluriel ? 'Ces téléphones crient' : 'Ce téléphone crie'} en boucle jusqu’à ce qu’on ${pluriel ? 'les' : 'le'} touche.`
    : `Il a fallu ${chrono(v.temps)} pour trouver tous les téléphones.`;
}

export function resultats(v, monId) {
  const classement = [...v.joueurs].sort((a, b) => b.score - a.score);
  return [
    h('ul', { class: 'rangee' }, v.joueurs.filter((j) => j.cache).sort((a, b) => (a.place || 99) - (b.place || 99)).map((j) => h('li', { class: 'carte ' + (j.trouve ? 'trouve' : 'cherche') },
      animal(j.animal), h('b', null, j.nom), h('small', null, j.trouve ? trouvaille(v, j) : 'Introuvable'), h('strong', { class: 'valeur' }, `${j.valeur ?? 0} pts`)))),
    h('section', { class: 'tuile scores' }, h('h2', null, 'Points'),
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
