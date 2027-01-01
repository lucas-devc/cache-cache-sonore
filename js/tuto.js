// Tutoriel facultatif, ouvert depuis l'accueil. On y essaie les deux gestes du jeu : écouter et attraper.
import { activerSon, jouer } from './sons.js';
import { h, afficher, animal, boutonMaintenu } from './ui.js';

const VU = 'ccs.tuto';
export const tutoVu = () => { try { return localStorage.getItem(VU) === 'oui'; } catch { return false; } };

export function lancerTuto(finir) {
  let i = 0, attrape = false;
  const quitter = () => { try { localStorage.setItem(VU, 'oui'); } catch { /* stockage bloqué */ } finir(); };
  const aller = (n) => () => { i = n; attrape = false; dessiner(); scrollTo(0, 0); document.querySelector('.tuto h1')?.focus(); };

  const crier = (e) => {
    activerSon();
    jouer('chat');
    const c = e.currentTarget;
    c.classList.remove('crie');
    void c.offsetWidth;
    c.classList.add('crie');
  };

  const PAGES = [
    () => ['Chacun son téléphone', 'Un joueur crée le salon, les autres scannent son QR code. Chaque téléphone devient un animal, avec son cri.',
      h('div', { class: 'trio' }, animal('chat'), animal('lion'), animal('grenouille'))],
    () => ['Les cacheurs cachent', 'Pendant que les chercheurs sortent de la pièce, glisse ton téléphone sous un coussin ou derrière un rideau.',
      h('ul', { class: 'conseils' }, h('li', null, 'Volume à fond.'), h('li', null, 'Ne verrouille pas l’écran, sinon il ne criera plus.'), h('li', null, 'Jamais dans un four, une machine à laver ou près de l’eau.'))],
    () => ['Les chercheurs écoutent', 'Chaque téléphone caché pousse son cri toutes les dix secondes. Touche le coussin pour essayer.',
      h('button', { type: 'button', class: 'coussin', 'data-cle': 'coussin', onclick: crier }, 'Écouter le coussin')],
    () => ['Trouvé !', attrape ? 'C’est exactement ça. Le téléphone arrête de crier et le jeu note qui l’a trouvé.' : 'L’écran d’un téléphone caché est noir. Touche-le, puis garde le doigt sur le bouton. Essaie :',
      attrape ? animal('chat', 'grand') : boutonMaintenu('Trouvé !', () => { attrape = true; activerSon(); jouer('trouve'); dessiner(); })],
    () => ['Comment on gagne', 'L’hôte choisit le mode dans les réglages.',
      h('dl', { class: 'modes' },
        h('div', { class: 'tuile' }, h('dt', null, 'Classique'), h('dd', null, 'Chacun marque des points. Plus un téléphone est trouvé tard, plus il vaut cher.')),
        h('div', { class: 'tuile' }, h('dt', null, 'Duel'), h('dd', null, 'Deux équipes cachent l’une après l’autre. Les téléphones qui tiennent le plus longtemps gagnent.')))],
  ];

  function dessiner() {
    const [titre, texte, scene] = PAGES[i](), dernier = i === PAGES.length - 1;
    afficher('salon centre tuto',
      h('p', { class: 'note' }, `${i + 1} sur ${PAGES.length}`),
      h('h1', { tabindex: -1 }, titre), h('p', { class: 'consigne', role: 'status' }, texte), scene,
      h('div', { class: 'duo' },
        i > 0 && h('button', { type: 'button', 'data-cle': 'avant', onclick: aller(i - 1) }, 'Précédent'),
        h('button', { type: 'button', class: 'principal', 'data-cle': 'apres', onclick: dernier ? quitter : aller(i + 1) }, dernier ? 'Jouer' : 'Suivant')),
      !dernier && h('button', { class: 'discret', type: 'button', 'data-cle': 'passer', onclick: quitter }, 'Passer le tutoriel'));
  }
  dessiner();
}
