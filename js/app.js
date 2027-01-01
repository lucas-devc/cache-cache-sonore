import { h, afficher, animal } from './ui.js';
import { lancerEcran, salonSauvegarde } from './ecran.js';
import { lancerTel } from './tel.js';

const propre = (t) => String(t).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
let occupe = false;

function accueil(message) {
  occupe = false;
  const code = propre(location.hash.slice(1)) || sessionStorage.getItem('ccs.tel') || '';
  const reprise = salonSauvegarde();
  let prenom = '';
  try { prenom = localStorage.getItem('ccs.nom') ?? ''; } catch { /* stockage bloqué */ }

  const rejoindre = (e) => {
    e.preventDefault();
    const c = propre(e.target.code.value), nom = e.target.nom.value.trim();
    if (c.length !== 4) { erreur.textContent = 'Le code fait 4 lettres.'; e.target.code.focus(); return; }
    if (!nom) { erreur.textContent = 'Écris ton prénom.'; e.target.nom.focus(); return; }
    try { localStorage.setItem('ccs.nom', nom); } catch { /* stockage bloqué */ }
    occupe = true;
    lancerTel(c, nom, retour);
  };
  const ouvrir = (s) => () => { occupe = true; lancerEcran(retour, s); };
  const erreur = h('p', { class: 'erreur', role: 'alert' }, message ?? '');

  const entrer = h('form', { class: 'tuile', onsubmit: rejoindre },
    h('h2', null, 'Rejoindre un salon'),
    h('label', null, 'Code', h('input', { name: 'code', class: 'champ-code', value: code, maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCD' })),
    h('label', null, 'Prénom', h('input', { name: 'nom', value: prenom, maxlength: 12, autocomplete: 'given-name' })),
    erreur,
    h('button', { class: 'principal', type: 'submit' }, 'Rejoindre'));
  const creer = h('section', { class: 'tuile' },
    h('h2', null, 'Créer un salon'),
    h('p', null, 'Cet appareil devient l’écran de la partie. Il reste visible : ordinateur, tablette ou télé de préférence.'),
    reprise && h('button', { class: 'principal', type: 'button', onclick: ouvrir(reprise) }, `Reprendre le salon ${reprise.code}`),
    h('button', { class: reprise ? 'discret' : 'principal', type: 'button', onclick: ouvrir() }, reprise ? 'Créer un nouveau salon' : 'Créer'));

  afficher('accueil' + (code ? ' invite' : ''),
    h('header', { class: 'titre' },
      h('h1', null, 'Cache-cache sonore'),
      h('p', null, 'Cachez vos téléphones. Retrouvez-les à l’oreille.')),
    h('div', { class: 'scene', 'aria-hidden': 'true' },
      h('div', { class: 'tetes' }, ['hibou', 'chat', 'cochon', 'grenouille'].map((a) => animal(a))), h('div', { class: 'canape' }, h('i'), h('i'), h('i'))),
    h('div', { class: 'portes' }, code ? [entrer, creer] : [creer, entrer]));
}

function retour(message) {
  history.replaceState(null, '', location.pathname + location.search);
  accueil(message);
}
addEventListener('hashchange', () => { if (!occupe) accueil(); });
accueil();
