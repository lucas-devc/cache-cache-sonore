// Le téléphone d'un joueur : c'est lui qu'on cache. Une fois la manche lancée il se débrouille seul,
// donc une coupure de réseau au fond d'un placard ne l'empêche pas de crier.
// L'hôte est un joueur comme les autres : son téléphone gère en plus le salon, même une fois caché.
import * as J from './jeu.js';
import { creerHote } from './hote.js';
import { Lien, alea, numero } from './net.js';
import { activerSon, jouer, sonActif } from './sons.js';
import { h, afficher, animal, LE, nomAnimal, ordinal, points, resterAllume, veilleGeree, boutonMaintenu } from './ui.js';
import { nomsDe, tuileCode, tuileJoueurs, tuileReglages, barreLancer, tableauChasse, animer, resumeFin, resultats, scoreDuel, consigneDuel, titreFin, boutonSuite } from './vues.js';

const { numeroCri, ANIMAUX } = J;

// Sans code, on crée le salon (ou on reprend `reprise`) et on y joue.
export function lancerTel({ code, nom, quitter, reprise }) {
  let id = reprise?.hote ?? sessionStorage.getItem('ccs.id') ?? alea();
  sessionStorage.setItem('ccs.id', id);
  const hote = code ? null : creerHote({ idJoueur: id, reprise });
  if (code) sessionStorage.setItem('ccs.tel', code);

  const debutConnexion = Date.now();
  let etat = null, recuLe = 0, dernierN = 0, hid = null, relie = false, clef = '', fini = false;
  let trouve = null;           // { m: manche, a: ms écoulées, par: id du chercheur } une fois retrouvé
  let voulu = null;            // { a: animal demandé, jusque } en attendant la réponse de l'écran
  let choixOuvert = false;
  let cmd = null;              // demande à l'hôte, répétée 6 s au cas où un message se perde
  const memoire = {};
  let calme = 0;               // manche dont le cri final a été arrêté
  let manche = 0, dernierCri = -1, phaseVue = '', dernierEnvoi = 0, reveil = 0, presente = false;

  function recevoir(m) {
    etat = m;
    recuLe = Date.now();
    boucle();
  }
  const lien = hote ? { envoyer: hote.recevoir, reveiller: hote.reveiller, fermer() {} } : new Lien(code, 'tel', (m) => {
    if (typeof m.n !== 'number' || m.n <= dernierN || (hid && m.hid !== hid)) return;
    dernierN = m.n;
    hid = m.hid;
    if (m.ferme) return partir('Le salon a été fermé.');
    if (!Array.isArray(m.joueurs)) return;
    if (m.exclus?.includes(id)) { sessionStorage.removeItem('ccs.id'); return partir('Tu as été retiré du salon.'); }
    recevoir(m);
  }, (ok) => { relie = ok; if (ok) envoyer(); });

  const moi = () => etat?.joueurs.find((j) => j.id === id);
  const envoyer = () => {
    dernierEnvoi = Date.now();
    lien.envoyer({ id, nom, vis: document.visibilityState === 'visible', son: sonActif(), trouve, animal: voulu?.a, calme, cmd: cmd && Date.now() < cmd.jusque ? cmd : undefined });
  };
  const commander = (type, cible) => { cmd = { t: type, id: cible, m: manche, k: numero(), jusque: Date.now() + 6000 }; envoyer(); };
  const demander = (a) => { voulu = { a, jusque: Date.now() + 6000 }; };
  try { const a = localStorage.getItem('ccs.animal'); if (ANIMAUX.includes(a)) demander(a); } catch { /* stockage bloqué */ }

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
    if (!j) { if (voulu) voulu.jusque = Date.now() + 6000; return attente(); }
    // Accordé, ou déjà pris par quelqu'un d'autre : dans les deux cas on arrête de demander.
    if (voulu && (voulu.a === j.animal || Date.now() > voulu.jusque || etat.phase !== 'salon' || etat.joueurs.some((x) => x.animal === voulu.a))) voulu = null;
    if (!presente) { presente = true; jouer(j.animal); envoyer(); }
    const s = situation();
    if (etat.manche !== manche) { manche = etat.manche; dernierCri = -1; if (trouve?.m !== manche) trouve = null; }
    const estTrouve = j.trouve || trouve?.m === manche;

    if (s.phase !== phaseVue) {
      if (!j.cache && s.phase === 'chasse' && phaseVue === 'cache') jouer('depart');
      if (!j.cache && s.phase === 'fin' && phaseVue === 'chasse') jouer((etat.duel ? etat.duel.vainqueur !== 1 - j.equipe : !etat.joueurs.some((x) => x.cache && !x.trouve)) ? 'gagne' : 'perdu');
      if (s.phase === 'fin') dernierCri = -1;
      phaseVue = s.phase;
      reveil = 0;
      choixOuvert = false;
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
    trouve = { m: manche, a: trouve?.a ?? situation().ecoule, par: par ?? (chercheurs.length === 1 ? chercheurs[0].id : null) };
    envoyer();
    boucle();
  }

  function dessiner(j, s, estTrouve) {
    const reveille = Date.now() < reveil;
    const muet = !hote && Date.now() - recuLe > 9000;
    const c = JSON.stringify([s.phase, etat.joueurs, etat.cfg, etat.duel, manche, trouve, estTrouve, reveille, calme, sonActif(), voulu?.a, choixOuvert, muet, s.reste > 10000, hote?.relie, hote?.s.code]);
    if (c !== clef) { clef = c; page(j, s, estTrouve, reveille, muet); }
    // Un téléphone caché ne fait que son cri : le tic-tac trahirait la cachette.
    animer(etat, s, memoire, () => { if (!j.cache) jouer('tic', 0.5); });
  }

  function page(j, s, estTrouve, reveille, muet) {
    const cacheur = j.role === 'c';

    if (s.phase === 'salon' && choixOuvert) return choixAnimal(j);
    if (s.phase === 'salon') {
      return afficher('salon',
        h('header', { class: 'barre' },
          h('h1', null, hote ? 'Ton salon' : `Salon ${code}`),
          hote && !hote.relie && h('p', { class: 'alerte', role: 'status' }, 'Connexion au relais…'),
          muet && h('p', { class: 'alerte', role: 'status' }, 'L’hôte ne répond plus…'),
          h('button', { class: 'discret', type: 'button', 'data-cle': 'quitter', onclick: () => (hote ? fermer() : partir()) }, hote ? 'Fermer le salon' : 'Quitter le salon')),
        h('section', { class: 'tuile moi' },
          animal(j.animal),
          h('div', { class: 'moi-texte' }, h('h2', null, j.nom), h('p', { class: 'camp ' + (etat.duel ? 'e' + j.equipe : j.role) }, etat.duel ? consigneDuel(etat, j) : cacheur ? 'Tu vas cacher' : 'Tu vas chercher')),
          h('div', { class: 'duo' },
            h('button', { type: 'button', 'data-cle': 'choix', onclick: () => { choixOuvert = true; boucle(); scrollTo(0, 0); } }, 'Changer d’animal'),
            h('button', { type: 'button', 'data-cle': 'test', onclick: () => { activerSon(true); jouer(j.animal); envoyer(); } }, 'Écouter mon cri')),
          h('p', { class: 'note' }, 'Volume à fond, Bluetooth coupé. ', veilleGeree ? 'Garde cette page ouverte, sans verrouiller le téléphone.' : 'Règle la mise en veille de l’écran sur « Jamais » : ce navigateur ne peut pas l’empêcher.')),
        h('div', { class: 'salon-grille' + (hote ? '' : ' invite') }, hote && tuileCode(hote), tuileJoueurs(etat, hote, id), hote && tuileReglages(hote)),
        hote ? barreLancer(etat, hote) : h('p', { class: 'attente' }, 'L’hôte lance la manche quand tout le monde est prêt.'));
    }

    if (s.phase === 'cache') {
      const tous = etat.cfg.telephones === 'tous';
      const titre = cacheur ? (j.cache ? 'Cache-moi !' : 'Va cacher les téléphones !') : j.cache ? `Donne-moi à ${nomsDe(etat, 'c')}` : 'Sors de la pièce';
      const aide = cacheur
        ? (tous && etat.nbCaches > 1 ? 'Cache aussi les autres téléphones. Ne verrouille aucun écran.' : 'Ne verrouille pas l’écran : il deviendra noir tout seul.')
        : j.cache ? 'Puis sors de la pièce et attends le signal.' : `${nomsDe(etat, 'c')} ${etat.joueurs.filter((x) => x.role === 'c').length > 1 ? 'cachent leur téléphone' : 'cache son téléphone'}. Ton téléphone sonnera pour le départ.`;
      const pret = j.pret || (cmd?.t === 'pret' && cmd.m === manche);
      return afficher('salon centre', etat.duel?.entame && scoreDuel(etat), animal(j.animal, 'grand'), h('h1', null, titre),
        h('p', { class: 'chrono', id: 'chrono', role: 'timer' }), h('p', { class: 'consigne' }, aide),
        cacheur && j.cache && !tous && (s.reste > 10000 || pret) && h('button', { class: 'principal', type: 'button', 'data-cle': 'pret', disabled: pret, onclick: () => { commander('pret'); boucle(); } },
          pret ? 'Pose-moi vite !' : 'Prêt, plus que 10 s'),
        cacheur && j.cache && h('p', { class: 'note' }, 'Jamais dans un four, une machine à laver ou près de l’eau.'),
        hote && h('button', { class: 'discret', type: 'button', onclick: hote.agir(() => J.retourSalon(hote.s)) }, 'Annuler la manche'));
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
      return afficher('nuit centre', tableauChasse(etat, {
        signaler: (cible) => commander('trouve', cible),
        arreter: () => commander('arreter'),
        alerte: muet && 'Le téléphone de l’hôte ne répond plus. La partie continue, le tableau se mettra à jour à son retour.',
      }));
    }

    // Fin de manche
    if (j.cache && !estTrouve && calme !== manche) {
      const arreter = () => { calme = manche; activerSon(true); envoyer(); boucle(); };
      return afficher('salon centre', animal(j.animal, 'grand saute'), h('h1', null, 'Je suis là !'),
        h('p', { class: 'consigne' }, 'Personne ne m’a trouvé à temps.'),
        h('button', { class: 'principal', type: 'button', onclick: arreter }, 'Arrêter de crier'));
    }
    const rates = etat.joueurs.filter((x) => x.cache && !x.trouve).length;
    const rang = 1 + etat.joueurs.filter((x) => x.score > j.score).length;
    return afficher('salon centre',
      h('h1', null, etat.duel ? titreFin(etat, j) : (rates > 0) === cacheur ? 'Gagné !' : 'Perdu !'),
      !etat.duel && h('p', { class: 'gain' }, `+${points(j.gain)}`),
      h('p', { class: 'consigne' }, !etat.duel && `Tu es ${ordinal(rang)}. `, resumeFin(etat)),
      resultats(etat, id),
      hote ? boutonSuite(etat, hote) : h('p', { class: 'note' }, 'L’hôte lance la suite.'));
  }

  function choixAnimal(j) {
    const choisir = (a) => () => {
      activerSon(true);
      jouer(a);
      if (a !== j.animal) demander(a);
      try { localStorage.setItem('ccs.animal', a); } catch { /* stockage bloqué */ }
      envoyer();
      boucle();
    };
    const mien = voulu?.a ?? j.animal;
    afficher('salon centre', h('h1', null, 'Choisis ton animal'),
      h('p', { class: 'consigne' }, 'Touche un animal pour le prendre et entendre son cri.'),
      h('ul', { class: 'zoo' }, ANIMAUX.map((a) => {
        const autre = etat.joueurs.find((x) => x.animal === a && x.id !== id);
        return h('li', null, h('button', { type: 'button', 'data-cle': 'a' + a, disabled: !!autre, 'aria-pressed': String(a === mien), onclick: choisir(a) },
          animal(a), h('span', null, autre ? `Pris par ${autre.nom}` : nomAnimal(a))));
      })),
      h('div', { class: 'lancer' }, h('button', { class: 'principal', type: 'button', 'data-cle': 'ok', onclick: () => { choixOuvert = false; boucle(); scrollTo(0, 0); } }, `Garder ${LE[mien]}`)));
  }

  function fermer() {
    if (etat.joueurs.length > 1 && !confirm('Fermer le salon pour tout le monde ?')) return;
    hote.fermer();
    partir();
  }

  function partir(message) {
    if (fini) return;
    fini = true;
    clearInterval(minuterie);
    document.removeEventListener('visibilitychange', retour);
    if (!hote) lien.envoyer({ id, adieu: true });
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
  hote?.abonner(recevoir);
  boucle();
}
