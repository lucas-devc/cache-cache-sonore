// Règles du jeu, sans affichage ni réseau : tout est testable avec `node --test`.
// L'appareil qui a créé le salon est le seul à modifier cet état ; les autres lui envoient leurs demandes.

export const ANIMAUX = [
  'chat', 'chien', 'vache', 'cochon', 'mouton', 'cheval', 'ane', 'coq',
  'canard', 'poussin', 'hibou', 'corbeau', 'grenouille', 'souris', 'singe', 'lion',
  'elephant', 'loup', 'serpent', 'abeille', 'grillon', 'phoque', 'dauphin', 'dinosaure',
];
export const MAX_TEL = 8;         // au-delà, les cris se chevauchent trop pour être repérés
export const MAX_JOUEURS = 12;
export const HORS_LIGNE = 9000;   // ms sans nouvelles avant d'afficher « hors ligne »
const OUBLI = 90000;              // ms avant de retirer un absent du salon
const DECOMPTE = 5000;            // ms de compte à rebours avant la recherche
const DERNIERES = 10000;          // ms laissées pour poser son téléphone une fois les cacheurs prêts

export const CHOIX = {
  duree: [60, 120, 180, 300, 600],
  cachette: [30, 60, 90, 120],
  intervalle: [5, 10, 15, 20],
  telephones: ['tous', 'cacheurs'],
  mode: ['libre', 'duel'],
  victoires: [1, 2, 3, 5],
};

// hote : identifiant du joueur qui a créé le salon, ou null si c'est un écran commun qui ne joue pas.
export function nouveauSalon(code, hid, hote = null) {
  return {
    code, hid, hote, phase: 'salon', manche: 0, debut: 0, fin: 0, temps: 0,
    cfg: { cacheurs: 1, telephones: hote ? 'cacheurs' : 'tous', duree: 180, cachette: 60, intervalle: 10, mode: 'libre', victoires: 2 },
    joueurs: [], exclus: [], duel: null,
  };
}

export const enLigne = (j, now) => !j.tel || now - j.vu < HORS_LIGNE;
const peutCacher = (s, j) => s.cfg.telephones === 'tous' || j.tel;
export const nbCacheurs = (s) => s.joueurs.filter((j) => j.role === 'c').length;

// Ajuste les rôles pour avoir le nombre de cacheurs demandé, en gardant ceux déjà choisis.
export function ajusterRoles(s) {
  if (enDuel(s)) {
    for (const j of s.joueurs) j.role = j.equipe === s.duel.cacheur ? 'c' : 's';
    return;
  }
  const voulu = Math.max(0, Math.min(s.cfg.cacheurs, s.joueurs.length - 1));
  for (const j of s.joueurs) if (j.role === 'c' && !peutCacher(s, j)) j.role = 's';
  let cacheurs = s.joueurs.filter((j) => j.role === 'c');
  while (cacheurs.length > voulu) cacheurs.pop().role = 's';
  const libres = s.joueurs.filter((j) => j.role !== 'c' && peutCacher(s, j))
    .sort((a, b) => a.nbCache - b.nbCache);
  while (cacheurs.length < voulu && libres.length) {
    const j = libres.shift();
    j.role = 'c';
    cacheurs.push(j);
  }
}

export function reglerCacheurs(s, n) {
  s.cfg.cacheurs = Math.max(1, Math.min(n, Math.max(1, s.joueurs.length - 1)));
  ajusterRoles(s);
}

export function regler(s, cle, valeur) {
  // Sans écran commun, les chercheurs gardent leur téléphone : c'est là que s'affiche la partie.
  if (!CHOIX[cle]?.includes(valeur) || (cle === 'telephones' && s.hote)) return;
  if (cle === 'mode' && valeur !== s.cfg.mode) {
    s.duel = valeur === 'duel' ? nouveauDuel() : null;
    if (s.duel) faireEquipes(s, s.joueurs);
  }
  s.cfg[cle] = valeur;
  ajusterRoles(s);
}

export function basculerRole(s, id) {
  const j = s.joueurs.find((x) => x.id === id);
  if (!j || s.phase !== 'salon') return false;
  const n = nbCacheurs(s);
  if (j.role === 'c' ? n <= 1 : (n + 1 >= s.joueurs.length || !peutCacher(s, j))) {
    // Impossible de changer le total : on échange avec un joueur de l'autre camp.
    const autre = s.joueurs.find((x) => x.role !== j.role && (j.role === 's' || peutCacher(s, x)));
    if (!autre || (j.role === 's' && !peutCacher(s, j))) return false;
    [j.role, autre.role] = [autre.role, j.role];
    return true;
  }
  j.role = j.role === 'c' ? 's' : 'c';
  s.cfg.cacheurs = nbCacheurs(s);
  return true;
}

// ---- Duel : deux équipes, un tour = chacune cache une fois ----

export const enDuel = (s) => !!s.duel;
export const equipe = (s, e) => s.joueurs.filter((j) => j.equipe === e);
const nouveauDuel = (premier = 0) => ({ points: [0, 0], tour: 1, premier, cacheur: premier, temps: [null, null] });
export const duelEntame = (s) => enDuel(s) && (s.duel.tour > 1 || s.duel.temps.some((t) => t !== null));

// Répartit un joueur sur deux, les téléphones d'abord pour que chaque équipe en ait autant.
function faireEquipes(s, ordre) {
  [...ordre].sort((a, b) => b.tel - a.tel).forEach((j, i) => { j.equipe = i % 2; });
}

export function melangerEquipes(s) {
  if (!enDuel(s) || s.phase !== 'salon') return;
  faireEquipes(s, s.joueurs.map((j) => [Math.random(), j]).sort((a, b) => a[0] - b[0]).map((x) => x[1]));
  ajusterRoles(s);
}

export function changerEquipe(s, id) {
  const j = s.joueurs.find((x) => x.id === id);
  if (!j || !enDuel(s) || s.phase !== 'salon') return;
  j.equipe = 1 - j.equipe;
  ajusterRoles(s);
}

export function remiseAZero(s) {
  if (!enDuel(s) || s.phase !== 'salon') return;
  s.duel = nouveauDuel(s.duel.premier);
  ajusterRoles(s);
}

// Où en est le duel, manche en cours comprise. Le temps d'une équipe est la moyenne de ce que
// ses téléphones ont tenu : cela reste juste à 2 contre 3.
export function bilanDuel(s) {
  if (!enDuel(s)) return null;
  const d = s.duel, temps = [...d.temps], points = [...d.points];
  const caches = s.joueurs.filter((j) => j.cache);
  if (s.phase === 'fin' && caches.length) {
    const somme = caches.reduce((n, j) => n + (j.trouve ? j.trouveA : s.cfg.duree * 1000), 0);
    temps[d.cacheur] = Math.round(somme / caches.length / 100) * 100;
  }
  const tourFini = temps.every((t) => t !== null);
  const gagnantTour = !tourFini || temps[0] === temps[1] ? null : temps[0] > temps[1] ? 0 : 1;
  if (gagnantTour !== null) points[gagnantTour]++;
  const vainqueur = gagnantTour !== null && points[gagnantTour] >= s.cfg.victoires ? gagnantTour : null;
  return { points, temps, tour: d.tour, cacheur: d.cacheur, tourFini, gagnantTour, vainqueur, entame: duelEntame(s) };
}

function avancerDuel(s) {
  const b = bilanDuel(s), d = s.duel;
  if (b.vainqueur !== null) { s.duel = nouveauDuel(1 - d.premier); return; }
  d.points = b.points;
  d.temps = b.tourFini ? [null, null] : b.temps;
  if (b.tourFini) d.tour++;
  d.cacheur = 1 - d.cacheur;
}

// Nouvelle manche : ceux qui ont le moins caché passent en premier.
function tournerRoles(s) {
  const ordre = s.joueurs.filter((j) => peutCacher(s, j))
    .map((j) => ({ j, cle: j.nbCache * 10 + (j.role === 'c' ? 5 : 0) + Math.random() }))
    .sort((a, b) => a.cle - b.cle);
  const voulu = Math.max(0, Math.min(s.cfg.cacheurs, s.joueurs.length - 1));
  for (const j of s.joueurs) j.role = 's';
  for (const { j } of ordre.slice(0, voulu)) j.role = 'c';
}

function nomLibre(s, nom) {
  nom = String(nom ?? '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Joueur';
  let essai = nom;
  for (let i = 2; s.joueurs.some((j) => j.nom.toLowerCase() === essai.toLowerCase()); i++) essai = `${nom} ${i}`;
  return essai;
}

const libre = (s, a) => ANIMAUX.includes(a) && !s.joueurs.some((j) => j.animal === a);

function ajouter(s, id, nom, tel, now, voulu) {
  if (s.joueurs.length >= MAX_JOUEURS) return null;
  if (tel && s.joueurs.filter((j) => j.tel).length >= MAX_TEL) return null;
  const dispo = ANIMAUX.filter((a) => libre(s, a));
  const animal = !tel ? null : dispo.includes(voulu) ? voulu : dispo[Math.floor(Math.random() * dispo.length)];
  const j = {
    id, nom: nomLibre(s, nom), tel, animal, role: 's', cache: false, trouve: false, trouveA: 0, par: null,
    vu: now, n: 0, vis: true, son: true, score: 0, nbCache: 0, pret: false, k: 0, recupere: false,
    equipe: 0,
  };
  const compte = (e) => equipe(s, e).filter((x) => x.tel === tel).length;
  j.equipe = compte(1) < compte(0) ? 1 : 0;
  s.joueurs.push(j);
  if (s.phase === 'salon') ajusterRoles(s);
  return j;
}

export const ajouterSansTel = (s, nom) => !!ajouter(s, 'x' + Math.random().toString(36).slice(2, 10), nom, false, 0);

export function retirer(s, id, exclure = true) {
  const avant = s.joueurs.length;
  s.joueurs = s.joueurs.filter((j) => j.id !== id);
  if (exclure && !s.exclus.includes(id)) s.exclus.push(id);
  if (s.phase === 'salon') ajusterRoles(s);
  return s.joueurs.length !== avant;
}

// Message d'un téléphone. Ils sont répétés en boucle : en perdre ou en recevoir deux fois est sans effet.
export function recevoir(s, m, now) {
  if (!m || typeof m.id !== 'string' || m.id.length > 40 || typeof m.n !== 'number') return false;
  if (s.exclus.includes(m.id)) return false;
  let j = s.joueurs.find((x) => x.id === m.id);
  if (m.adieu) {
    if (!j || m.n <= j.n) return false;
    if (s.phase === 'salon') return retirer(s, m.id, false);
    j.n = m.n; j.vu = 0;
    return true;
  }
  if (!j) {
    // Même prénom qu'un absent : c'est lui qui revient après avoir fermé la page.
    const nom = String(m.nom ?? '').trim().toLowerCase();
    j = s.joueurs.find((x) => x.tel && !enLigne(x, now) && x.nom.toLowerCase() === nom);
    if (j) { j.id = m.id; j.n = 0; j.k = 0; } else j = ajouter(s, m.id, m.nom, true, now, m.animal);
    if (!j) return false;
  }
  if (m.n <= j.n) return false;
  j.n = m.n; j.vu = now; j.vis = m.vis !== false; j.son = m.son !== false;
  // Premier arrivé, premier servi : deux téléphones n'ont jamais le même cri.
  if (s.phase === 'salon' && libre(s, m.animal)) j.animal = m.animal;
  if (s.phase === 'fin' && m.calme === s.manche) j.recupere = true;
  const t = m.trouve;
  if (t && t.m === s.manche && j.cache && (s.phase === 'chasse' || s.phase === 'fin')) {
    if (!j.trouve) {
      // Le téléphone donne l'instant de sa découverte : une coupure de réseau ne change pas l'ordre.
      const max = s.phase === 'fin' ? s.cfg.duree * 1000 : now - s.debut;
      noterTrouve(j, Number.isFinite(t.a) ? Math.max(0, Math.min(t.a, max)) : max);
    }
    if (s.joueurs.some((x) => x.id === t.par && x.role === 's')) j.par = t.par;
    verifierFin(s, now);
  }
  // Demande d'un joueur, répétée quelques secondes : son numéro évite de l'exécuter deux fois.
  const c = m.cmd;
  if (c && c.m === s.manche && Number.isFinite(c.k) && c.k > j.k) {
    j.k = c.k;
    commander(s, j, c, now);
  }
  return true;
}

function commander(s, j, c, now) {
  if (c.t === 'pret' && s.phase === 'cache' && j.cache) {
    j.pret = true;
    if (s.joueurs.every((x) => x.pret || x.role !== 'c' || !x.cache)) s.fin = Math.min(s.fin, now + DERNIERES);
  }
  if (s.phase !== 'chasse' || j.cache) return;
  if (c.t === 'arreter') retourSalon(s);
  if (c.t === 'trouve') {
    // Seulement pour un téléphone qui ne peut plus le dire lui-même.
    const x = s.joueurs.find((y) => y.id === c.id);
    if (!x?.cache || x.trouve || (enLigne(x, now) && x.vis && x.son)) return;
    if (j.role === 's') x.par = j.id;
    marquerTrouve(s, x.id, now);
  }
}

export function marquerTrouve(s, id, now) {
  const j = s.joueurs.find((x) => x.id === id);
  if (s.phase !== 'chasse' || !j?.cache || j.trouve) return;
  noterTrouve(j, now - s.debut);
  verifierFin(s, now);
}

function noterTrouve(j, a) {
  j.trouve = true;
  j.trouveA = a;
}

function verifierFin(s, now) {
  if (s.phase !== 'chasse' || s.joueurs.some((j) => j.cache && !j.trouve)) return;
  s.phase = 'fin';
  s.temps = now - s.debut;
}

// Renvoie la raison qui empêche de lancer, ou null.
export function empechement(s, now) {
  const tels = s.joueurs.filter((j) => j.tel && enLigne(j, now));
  if (!tels.length) return 'Il faut au moins un téléphone connecté.';
  if (s.joueurs.length < 2) return 'Il faut au moins deux joueurs : un qui cache, un qui cherche.';
  if (enDuel(s)) return [0, 1].every((e) => tels.some((j) => j.equipe === e)) ? null : 'Il faut un téléphone en ligne dans chaque équipe.';
  if (!nbCacheurs(s)) return 'Il faut au moins un cacheur.';
  if (s.cfg.telephones === 'cacheurs' && !tels.some((j) => j.role === 'c')) return 'Aucun cacheur n’a son téléphone en ligne.';
  return null;
}

export function lancer(s, now) {
  if (s.phase !== 'salon' || empechement(s, now)) return false;
  s.manche++;
  for (const j of s.joueurs) {
    j.cache = j.tel && enLigne(j, now) && ((s.cfg.telephones === 'tous' && !enDuel(s)) || j.role === 'c');
    j.trouve = j.pret = j.recupere = false;
    j.trouveA = 0;
    j.par = null;
  }
  s.phase = 'cache';
  s.fin = now + s.cfg.cachette * 1000;
  return true;
}

export function cestCache(s, now) {
  if (s.phase === 'cache') s.fin = Math.min(s.fin, now + DECOMPTE);
}

export function avancer(s, now) {
  if (s.phase === 'cache' && now >= s.fin) {
    s.phase = 'chasse';
    s.debut = now;
    s.fin = now + s.cfg.duree * 1000;
    return true;
  }
  if (s.phase === 'chasse' && now >= s.fin) {
    s.phase = 'fin';
    s.temps = s.cfg.duree * 1000;
    return true;
  }
  if (s.phase === 'salon') {
    const partis = s.joueurs.filter((j) => j.tel && now - j.vu > OUBLI);
    for (const j of partis) retirer(s, j.id, false);
    return partis.length > 0;
  }
  return false;
}

// Points de la manche.
// Un téléphone vaut 10 points par place : 10 s'il est trouvé en premier, 20 en deuxième, et ainsi de suite.
// Introuvable, il passe devant tous les autres. S'y ajoutent jusqu'à 10 points selon le temps tenu.
export function valeurs(s) {
  const caches = s.joueurs.filter((j) => j.cache);
  const ordre = caches.filter((j) => j.trouve).sort((a, b) => a.trouveA - b.trouveA);
  const v = new Map(ordre.map((j, i) => [j.id, {
    place: i + 1, base: 10 * (i + 1), tenu: Math.floor((10 * j.trouveA) / (s.cfg.duree * 1000)),
  }]));
  if (s.phase === 'fin') {
    for (const j of caches) if (!j.trouve) v.set(j.id, { place: 0, base: 10 * (caches.length + 1), tenu: 10 });
  }
  return v;
}

// Chercheur : 10 points par place pour chaque téléphone trouvé (sans le temps, sinon il aurait intérêt à traîner).
// Cacheur : la valeur de son téléphone, plus sa part de ceux des chercheurs qu'il a cachés.
function pointsManche(s, j, v = valeurs(s)) {
  const caches = s.joueurs.filter((x) => x.cache && v.has(x.id));
  if (j.role === 's') return caches.filter((x) => x.par === j.id).reduce((n, x) => n + v.get(x.id).base, 0);
  const total = (l) => l.reduce((n, x) => n + v.get(x.id).base + v.get(x.id).tenu, 0);
  return total(caches.filter((x) => x.id === j.id))
    + Math.round(total(caches.filter((x) => x.role === 's')) / Math.max(1, nbCacheurs(s)));
}

export function retourSalon(s) {
  const comptee = s.phase === 'fin', duel = enDuel(s);
  if (comptee && duel) avancerDuel(s);
  const points = s.joueurs.map((j) => (comptee && !duel ? pointsManche(s, j) : 0));
  s.joueurs.forEach((j, i) => {
    j.score += points[i];
    if (comptee && !duel && j.role === 'c') j.nbCache++;
    j.cache = j.trouve = false;
    j.trouveA = 0;
    j.par = null;
  });
  s.phase = 'salon';
  if (comptee && !duel) tournerRoles(s); else ajusterRoles(s);
}

// Après les résultats. En duel on enchaîne directement, sauf s'il vient de se terminer.
export function suivante(s, now) {
  const enchainer = enDuel(s) && bilanDuel(s).vainqueur === null;
  retourSalon(s);
  if (enchainer) lancer(s, now);
}

// Ce que l'écran diffuse à tous. On envoie le temps restant, pas une heure :
// les horloges des téléphones ne sont pas synchronisées.
export function vue(s, now) {
  const caches = s.joueurs.filter((j) => j.cache), val = valeurs(s);
  return {
    hid: s.hid, hote: s.hote, phase: s.phase, manche: s.manche, cfg: { ...s.cfg }, temps: s.temps,
    reste: s.phase === 'cache' || s.phase === 'chasse' ? Math.max(0, s.fin - now) : 0,
    plein: s.joueurs.length >= MAX_JOUEURS || s.joueurs.filter((j) => j.tel).length >= MAX_TEL,
    duel: bilanDuel(s), exclus: s.exclus.slice(-10), nbCaches: caches.length,
    joueurs: s.joueurs.map((j) => {
      const gain = enDuel(s) ? 0 : pointsManche(s, j, val), x = val.get(j.id);
      return {
      id: j.id, nom: j.nom, tel: j.tel, animal: j.animal, role: j.role, cache: j.cache, pret: j.pret,
      trouve: j.trouve, par: j.par, rang: caches.indexOf(j), score: j.score + gain, gain,
      place: x?.place ?? null, valeur: x ? x.base + x.tenu : null,
      equipe: j.equipe, tenu: j.trouve ? j.trouveA : s.cfg.duree * 1000,
      perdu: s.phase === 'fin' && j.cache && !j.trouve && !j.recupere,
      ok: enLigne(j, now), vis: j.vis, son: j.son,
      };
    }),
  };
}

// Numéro du cri en cours pour un téléphone. Les cris sont décalés pour ne pas se superposer.
export function numeroCri(ecoule, rang, nb, intervalle) {
  const decalage = (rang * intervalle * 1000) / Math.max(1, nb);
  return Math.floor((ecoule - decalage) / (intervalle * 1000));
}
