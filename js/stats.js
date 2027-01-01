import { total } from './compteur.js';
import { h, afficher } from './ui.js';

const LIGNES = [
  ['parties', 'Parties', 'salons où au moins une manche a été jouée'],
  ['manches', 'Manches', 'lancées en tout'],
  ['retours', 'Retours', 'parties d’un hôte qui avait déjà joué un autre jour'],
];

async function charger() {
  const v = await Promise.all(LIGNES.map(([cle]) => total(cle)));
  const [parties, , retours] = v;
  afficher('salon centre', h('h1', null, 'Parties jouées'),
    v.includes(null)
      ? h('p', { class: 'consigne', role: 'status' }, 'Le compteur ne répond pas. Réessaie dans un moment.')
      : [h('dl', { class: 'totaux' }, LIGNES.map(([, nom, aide], i) => h('div', { class: 'tuile' }, h('dt', null, nom), h('dd', null, h('strong', null, v[i].toLocaleString('fr-FR')), h('span', null, aide))))),
        h('p', { class: 'consigne' }, parties ? `${Math.round((100 * retours) / parties)} % des parties sont jouées par un hôte qui revient.` : 'Aucune partie comptée pour l’instant.')],
    h('p', { class: 'note' }, 'Seules les parties des hôtes qui ont activé le compteur sont comptées : le vrai total est plus élevé.'),
    h('button', { class: 'principal', type: 'button', 'data-cle': 'maj', onclick: charger }, 'Actualiser'),
    h('a', { href: './' }, 'Retour au jeu'));
}
afficher('salon centre', h('h1', null, 'Parties jouées'), h('p', { class: 'consigne', role: 'status' }, 'Chargement…'));
charger();
