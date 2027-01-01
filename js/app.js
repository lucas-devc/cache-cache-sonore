import { h, afficher, animal } from './ui.js';
import { salonSauvegarde } from './hote.js';
import { lancerEcran } from './ecran.js';
import { lancerTel } from './tel.js';
import { lancerTuto, tutoVu } from './tuto.js';
import { verifierVersion } from './fraicheur.js';

const propre = (t) => String(t).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
let occupe = false;

function accueil(message) {
  occupe = false;
  const code = propre(location.hash.slice(1)) || sessionStorage.getItem('ccs.tel') || '';
  const reprise = salonSauvegarde();
  let prenom = '';
  try { prenom = localStorage.getItem('ccs.nom') ?? ''; } catch { /* stockage bloqué */ }

  const erreur = h('p', { class: 'erreur', role: 'alert' }, message ?? '');
  const erreurCreer = h('p', { class: 'erreur', role: 'alert' });
  const lirePrenom = (form, zone) => {
    const nom = form.nom.value.trim();
    if (!nom) { zone.textContent = 'Écris ton prénom.'; form.nom.focus(); return null; }
    try { localStorage.setItem('ccs.nom', nom); } catch { /* stockage bloqué */ }
    return nom;
  };
  const rejoindre = (e) => {
    e.preventDefault();
    const c = propre(e.target.code.value);
    if (c.length !== 4) { erreur.textContent = 'Le code fait 4 lettres.'; e.target.code.focus(); return; }
    const nom = lirePrenom(e.target, erreur);
    if (!nom) return;
    occupe = true;
    lancerTel({ code: c, nom, quitter: retour });
  };
  const ouvrir = (e) => {
    e.preventDefault();
    const nom = lirePrenom(e.target, erreurCreer);
    if (!nom) return;
    occupe = true;
    lancerTel({ nom, quitter: retour });
  };
  const reprendre = () => {
    occupe = true;
    if (!reprise.hote) return lancerEcran(retour, reprise);
    lancerTel({ nom: reprise.joueurs.find((j) => j.id === reprise.hote)?.nom ?? (prenom || 'Hôte'), quitter: retour, reprise });
  };
  const champPrenom = () => h('label', null, 'Prénom', h('input', { name: 'nom', value: prenom, maxlength: 12, autocomplete: 'given-name' }));

  const entrer = h('form', { class: 'tuile', onsubmit: rejoindre },
    h('h2', null, 'Rejoindre un salon'),
    h('label', null, 'Code', h('input', { name: 'code', class: 'champ-code', value: code, maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABCD' })),
    champPrenom(), erreur,
    h('button', { class: 'principal', type: 'submit' }, 'Rejoindre'));
  const creer = h('form', { class: 'tuile', onsubmit: ouvrir },
    h('h2', null, 'Créer un salon'),
    reprise && h('button', { class: 'principal', type: 'button', onclick: reprendre }, `Reprendre le salon ${reprise.code}`),
    h('p', null, 'Tu joues avec ce téléphone, comme les autres, et tu règles la partie.'),
    champPrenom(), erreurCreer,
    h('button', { class: reprise ? '' : 'principal', type: 'submit' }, reprise ? 'Créer un nouveau salon' : 'Créer'));
  const ecran = h('p', { class: 'option-ecran' }, 'Tu as une télé ou un ordinateur ? ',
    h('button', { class: 'discret', type: 'button', onclick: () => { occupe = true; lancerEcran(retour); } }, 'En faire un écran commun'));

  // Proposé, jamais imposé : bien visible la première fois, discret ensuite.
  const tuto = h('button', { class: tutoVu() ? 'discret tuto-lien' : 'tuto-lien', type: 'button', onclick: () => { occupe = true; lancerTuto(() => accueil()); scrollTo(0, 0); } }, tutoVu() ? 'Comment jouer' : 'Première partie ? Voir comment jouer');

  afficher('accueil' + (code ? ' invite' : ''),
    h('header', { class: 'titre' },
      h('h1', null, 'Cache-cache sonore'),
      h('p', null, 'Cachez vos téléphones. Retrouvez-les à l’oreille.')),
    h('div', { class: 'scene', 'aria-hidden': 'true' },
      h('div', { class: 'tetes' }, ['hibou', 'chat', 'cochon', 'grenouille'].map((a) => animal(a))), h('div', { class: 'canape' }, h('i'), h('i'), h('i'))),
    tuto,
    h('div', { class: 'portes' }, code ? [entrer, creer] : [creer, entrer]),
    ecran,
    h('p', { class: 'option-ecran' }, h('small', null, 'Les parties sont comptées, sans prénom ni code de salon.')));
}

function retour(message) {
  history.replaceState(null, '', location.pathname + location.search);
  accueil(message);
}
// Jamais pendant une partie, ni si un prénom est en train d'être tapé.
const libre = () => !occupe && !document.activeElement?.matches('input');
const verifier = () => { if (document.visibilityState === 'visible' && libre()) verifierVersion(libre); };
document.addEventListener('visibilitychange', verifier);

addEventListener('hashchange', () => { if (!occupe) accueil(); });
accueil();
verifier();
