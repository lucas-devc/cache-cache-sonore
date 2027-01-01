// Le téléphone d'un joueur : c'est lui qu'on cache. Une fois la manche lancée il se débrouille seul,
// donc une coupure de réseau au fond d'un placard ne l'empêche pas de crier.
import { numeroCri } from './jeu.js';
import { Lien, alea } from './net.js';
import { activerSon, jouer, sonActif } from './sons.js';
import { h, afficher, animal, chrono, liste, LE, resterAllume, veilleGeree, boutonMaintenu } from './ui.js';

export function lancerTel(code, nom, quitter) {
  let id = sessionStorage.getItem('ccs.id');
  if (!id) sessionStorage.setItem('ccs.id', (id = alea()));
  sessionStorage.setItem('ccs.tel', code);

  const debutConnexion = Date.now();
  let etat = null, recuLe = 0, dernierN = 0, hid = null, relie = false, clef = '', fini = false;
  let trouve = null;           // { m: manche, par: id du chercheur } une fois retrouvé
  let calme = 0;               // manche dont le cri final a été arrêté
  let manche = 0, dernierCri = -1, phaseVue = '', dernierEnvoi = 0, reveil = 0, presente = false;

  const lien = new Lien(code, 'tel', (m) => {
    if (typeof m.n !== 'number' || m.n <= dernierN || (hid && m.hid !== hid)) return;
    dernierN = m.n;
    hid = m.hid;
    if (m.ferme) return partir('Le salon a été fermé.');
    if (!Array.isArray(m.joueurs)) return;
    if (m.exclus?.includes(id)) { sessionStorage.removeItem('ccs.id'); return partir('Tu as été retiré du salon.'); }
    etat = m;
    recuLe = Date.now();
    boucle();
  }, (ok) => { relie = ok; if (ok) envoyer(); });

  const moi = () => etat?.joueurs.find((j) => j.id === id);
  const envoyer = () => {
    dernierEnvoi = Date.now();
    lien.envoyer({ id, nom, vis: document.visibilityState === 'visible', son: sonActif(), trouve });
  };

  // Où en est la partie, même si le dernier message de l'écran date un peu.
  function situation() {
    let { phase, reste } = etat, ecoule = 0;
    reste -= Date.now() - recuLe;
    const duree = etat.cfg.duree * 1000;
    if (phase === 'cache' && reste <= 0) { phase = 'chasse'; reste += duree; }
    if (phase === 'chasse') {
      if (reste <= 0) { ecoule = -reste; phase = 'fin'; } else ecoule = duree - reste;
    } else if (phase === 'fin') ecoule = Date.now() - recuLe;
    return { phase, reste: Math.max(0, reste), ecoule };
  }

  function boucle() {
    if (fini) return;
    if (Date.now() - dernierEnvoi > 2500) envoyer();
    const j = moi();
    if (!j) return attente();
    if (!presente) { presente = true; jouer(j.animal); envoyer(); }
    const s = situation();
    if (etat.manche !== manche) { manche = etat.manche; dernierCri = -1; if (trouve?.m !== manche) trouve = null; }
    const estTrouve = j.trouve || trouve?.m === manche;

    if (s.phase !== phaseVue) {
      if (!j.cache && s.phase === 'chasse' && phaseVue === 'cache') jouer('depart');
      if (s.phase === 'fin') dernierCri = -1;
      phaseVue = s.phase;
      reveil = 0;
      scrollTo(0, 0);
    }
    if (j.cache && !estTrouve) {
      let k = -1;
      if (s.phase === 'chasse') k = numeroCri(s.ecoule, j.rang, etat.nbCaches, etat.cfg.intervalle);
      // Introuvable : il crie en boucle pour qu'on ne le perde pas vraiment.
      if (s.phase === 'fin' && calme !== manche) k = Math.floor(Date.now() / 4000);
      if (k >= 0 && k > dernierCri) { dernierCri = k; jouer(j.animal); }
    }
    dessiner(j, s, estTrouve);
  }
  const minuterie = setInterval(boucle, 100);

  function attente() {
    const t = Date.now() - debutConnexion;
    const plein = etat && Date.now() - recuLe < 6000 && etat.plein && t > 5000;
    const message = plein ? 'Ce salon est complet.' : !relie && t > 9000 ? 'Pas de connexion au relais. Vérifie ton réseau.'
      : !etat && t > 9000 ? 'Aucun salon ne répond à ce code.' : 'Je cherche le salon…';
    if (clef === message) return;
    clef = message;
    afficher('salon centre', h('h1', null, `Salon ${code}`), h('p', { class: 'consigne', role: 'status' }, message),
      h('button', { class: 'discret', type: 'button', onclick: () => partir() }, 'Changer de code'));
  }

  function marquer(par = null) {
    if (!trouve) jouer('trouve');
    const chercheurs = etat.joueurs.filter((j) => j.role === 's');
    trouve = { m: manche, par: par ?? (chercheurs.length === 1 ? chercheurs[0].id : null) };
    envoyer();
    boucle();
  }

  function dessiner(j, s, estTrouve) {
    const reveille = Date.now() < reveil;
    const c = JSON.stringify([s.phase, etat.joueurs, etat.cfg, manche, trouve, estTrouve, reveille, calme, sonActif()]);
    if (c !== clef) { clef = c; page(j, s, estTrouve, reveille); }
    const t = document.getElementById('chrono');
    if (t) t.textContent = chrono(s.reste);
  }

  function page(j, s, estTrouve, reveille) {
    const nomsDe = (role) => liste(etat.joueurs.filter((x) => x.role === role).map((x) => x.nom));
    const cacheur = j.role === 'c';

    if (s.phase === 'salon') {
      return afficher('salon centre',
        h('p', { class: 'note' }, `Salon ${code}`),
        animal(j.animal, 'grand'),
        h('h1', null, j.nom),
        h('p', { class: 'camp ' + j.role }, cacheur ? 'Tu vas cacher' : 'Tu vas chercher'),
        h('button', { class: 'principal', type: 'button', 'data-cle': 'test', onclick: () => { activerSon(true); jouer(j.animal); envoyer(); } }, 'Écouter mon cri'),
        h('ul', { class: 'verifs' },
          h('li', null, 'Monte le volume à fond.'),
          h('li', null, 'Coupe le Bluetooth si une enceinte ou un casque est relié.'),
          h('li', null, veilleGeree ? 'Laisse cette page ouverte, sans verrouiller le téléphone.' : 'Règle la mise en veille de l’écran sur « Jamais » : ce navigateur ne peut pas l’empêcher.')),
        h('button', { class: 'discret', type: 'button', onclick: () => partir() }, 'Quitter le salon'));
    }

    if (s.phase === 'cache') {
      const titre = cacheur ? (j.cache ? 'Cache-moi !' : 'Va cacher les téléphones !') : j.cache ? `Donne-moi à ${nomsDe('c')}` : 'Sors de la pièce';
      const aide = cacheur
        ? (etat.cfg.telephones === 'tous' && etat.nbCaches > 1 ? 'Cache aussi les autres téléphones. Ne verrouille aucun écran.' : 'Ne verrouille pas l’écran : il s’éteindra tout seul.')
        : j.cache ? 'Puis sors de la pièce et attends le signal.' : 'Attends le signal pour revenir.';
      return afficher('salon centre', animal(j.animal, 'grand'), h('h1', null, titre),
        h('p', { class: 'chrono', id: 'chrono', role: 'timer' }), h('p', { class: 'consigne' }, aide));
    }

    const par = trouve?.par ?? j.par;
    const trouveur = etat.joueurs.find((x) => x.id === par);
    if (j.cache && estTrouve && (s.phase === 'chasse' || (trouve && !par))) {
      const chercheurs = etat.joueurs.filter((x) => x.role === 's');
      if (!par && trouve && chercheurs.length > 1) {
        return afficher('salon centre', animal(j.animal, 'grand'), h('h1', null, 'Trouvé ! Par qui ?'),
          h('div', { class: 'qui-trouve' }, chercheurs.map((x) => h('button', { type: 'button', onclick: () => marquer(x.id) }, x.nom))));
      }
      return afficher('salon centre', animal(j.animal, 'grand'), h('h1', null, trouveur ? `Trouvé par ${trouveur.nom} !` : 'Trouvé !'),
        h('p', { class: 'chrono', id: 'chrono', role: 'timer' }),
        h('p', { class: 'consigne' }, 'Garde la page ouverte en attendant la fin.'));
    }

    if (s.phase === 'chasse' && j.cache) {
      // Écran noir : une lueur sous un coussin donnerait la cachette.
      const ouvrirBouton = () => { reveil = Date.now() + 6000; activerSon(true); resterAllume(); boucle(); };
      if (!reveille) return afficher('noir', h('button', { class: 'dormeur', type: 'button', 'aria-label': 'Téléphone caché. Touche-le si tu l’as trouvé.', onclick: ouvrirBouton }));
      return afficher('nuit centre', h('h1', null, `Tu as trouvé ${LE[j.animal]} ?`), boutonMaintenu('Trouvé !', () => marquer()));
    }

    if (s.phase === 'chasse') {
      const caches = etat.joueurs.filter((x) => x.cache);
      return afficher('nuit centre', h('h1', null, cacheur ? 'Chut, ne dis rien' : 'Cherche !'),
        h('p', { class: 'chrono', id: 'chrono', role: 'timer' }),
        h('ul', { class: 'rangee' }, caches.map((x) => h('li', { class: 'carte ' + (x.trouve ? 'trouve' : 'cherche') }, animal(x.animal), h('b', null, x.nom)))),
        h('p', { class: 'consigne' }, 'Tends l’oreille : chaque animal crie à son tour.'));
    }

    // Fin de manche
    if (j.cache && !estTrouve && calme !== manche) {
      const arreter = () => { calme = manche; activerSon(true); boucle(); };
      return afficher('salon centre', animal(j.animal, 'grand saute'), h('h1', null, 'Je suis là !'),
        h('p', { class: 'consigne' }, 'Personne ne m’a trouvé à temps.'),
        h('button', { class: 'principal', type: 'button', onclick: arreter }, 'Arrêter de crier'));
    }
    const rates = etat.joueurs.filter((x) => x.cache && !x.trouve).length;
    return afficher('salon centre', animal(j.animal, 'grand'),
      h('h1', null, (rates > 0) === cacheur ? 'Gagné !' : 'Perdu !'),
      trouveur && h('p', { class: 'consigne' }, `Téléphone trouvé par ${trouveur.nom}.`),
      h('p', { class: 'consigne' }, `${j.score} point${j.score > 1 ? 's' : ''} au total. La suite se passe sur l’écran du salon.`));
  }

  function partir(message) {
    if (fini) return;
    fini = true;
    clearInterval(minuterie);
    document.removeEventListener('visibilitychange', retour);
    lien.envoyer({ id, adieu: true });
    setTimeout(() => lien.fermer(), 400);
    sessionStorage.removeItem('ccs.tel');
    quitter(message);
  }

  function retour() {
    if (document.visibilityState === 'visible') { lien.reveiller(); activerSon(true); }
    envoyer();
  }
  document.addEventListener('visibilitychange', retour);

  activerSon(true);
  resterAllume();
  boucle();
}
