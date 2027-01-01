import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../js/jeu.js';
import { synthese } from '../js/sons.js';

const T = 1_000_000;
const salon = (...noms) => {
  const s = J.nouveauSalon('ABCD', 'h');
  noms.forEach((nom, i) => J.recevoir(s, { id: nom, nom, n: i + 1 }, T));
  return s;
};
const roles = (s) => s.joueurs.map((j) => j.role).join('');

test('le nombre de cacheurs et de chercheurs se règle et reste cohérent', () => {
  const s = salon('a', 'b', 'c', 'd', 'e');
  assert.equal(J.nbCacheurs(s), 1);
  J.reglerCacheurs(s, 3);
  assert.equal(J.nbCacheurs(s), 3);
  J.reglerCacheurs(s, 99);
  assert.equal(J.nbCacheurs(s), 4, 'il reste toujours un chercheur');
  J.reglerCacheurs(s, 2);
  J.retirer(s, 'a');
  assert.equal(J.nbCacheurs(s), 2);
});

test('toucher un joueur change son camp, sans vider un camp', () => {
  const s = salon('a', 'b', 'c');
  assert.equal(roles(s), 'css');
  J.basculerRole(s, 'b');
  assert.equal(roles(s), 'ccs');
  J.basculerRole(s, 'c');
  assert.equal(J.nbCacheurs(s), 2);
  assert.equal(s.joueurs[2].role, 'c');
});

test('une manche complète : cacher, chercher, tout trouver', () => {
  const s = salon('a', 'b', 'c');
  assert.ok(J.lancer(s, T));
  assert.equal(s.joueurs.filter((j) => j.cache).length, 3);
  J.cestCache(s, T);
  assert.ok(J.avancer(s, T + 5000));
  assert.equal(s.phase, 'chasse');
  for (const [i, id] of ['a', 'b', 'c'].entries()) J.recevoir(s, { id, n: 100 + i, trouve: { m: 1, par: 'b' } }, T + 20000 + i);
  assert.equal(s.phase, 'fin');
  const v = J.vue(s, T + 21000);
  assert.deepEqual(v.joueurs.map((j) => j.place), [1, 2, 3]);
  // b a trouvé les trois : 10 + 20 + 30. a, seul cacheur, prend la valeur des trois, plus le temps tenu (1 x 3).
  assert.deepEqual(v.joueurs.map((j) => j.score), [60, 60, 0]);
  J.retourSalon(s);
  assert.deepEqual(s.joueurs.map((j) => j.score), [60, 60, 0]);
  assert.notEqual(s.joueurs[0].role, 'c', 'le cacheur change à la manche suivante');
});

test('temps écoulé : les cacheurs marquent ; une trouvaille transmise en retard compte', () => {
  const s = salon('a', 'b', 'c');
  J.regler(s, 'telephones', 'cacheurs');
  J.lancer(s, T);
  assert.deepEqual(s.joueurs.map((j) => j.cache), [true, false, false]);
  J.avancer(s, T + 60000);
  J.avancer(s, T + 60000 + 180000);
  assert.equal(s.phase, 'fin');
  assert.equal(J.vue(s, 0).joueurs[0].score, 30);
  J.recevoir(s, { id: 'a', n: 50, trouve: { m: 1, a: 90000, par: 'c' } }, T + 241000);
  assert.deepEqual(J.vue(s, 0).joueurs.map((j) => j.score), [15, 0, 10]);
});

test('messages en double, périmés ou d’une autre manche ignorés', () => {
  const s = salon('a', 'b');
  J.lancer(s, T);
  J.avancer(s, T + 60000);
  assert.equal(J.recevoir(s, { id: 'a', n: 1, trouve: { m: 1 } }, T + 61000), false);
  J.recevoir(s, { id: 'a', n: 90, trouve: { m: 0 } }, T + 61000);
  assert.equal(s.joueurs[0].trouve, false);
});

test('huit téléphones au plus, exclusion, retour d’un absent', () => {
  const s = salon(...'abcdefghi');
  assert.equal(s.joueurs.length, 8);
  assert.equal(new Set(s.joueurs.map((j) => j.animal)).size, 8);
  J.retirer(s, 'a');
  J.recevoir(s, { id: 'a', nom: 'a', n: 999 }, T);
  assert.equal(s.joueurs.length, 7);
  const r = salon('Léa', 'Tom');
  J.recevoir(r, { id: 'neuf', nom: 'léa', n: 999 }, T + 20000);
  assert.equal(r.joueurs.length, 2);
  assert.equal(r.joueurs[0].id, 'neuf');
});

test('un joueur sans téléphone ne peut pas cacher quand seuls les cacheurs cachent le leur', () => {
  const s = salon('a');
  J.ajouterSansTel(s, 'papa');
  J.basculerRole(s, s.joueurs[1].id);
  assert.equal(roles(s), 'sc');
  J.regler(s, 'telephones', 'cacheurs');
  assert.equal(roles(s), 'cs');
});

test('le dernier trouvé rapporte plus que le premier, l’introuvable encore plus', () => {
  const s = salon('a', 'b', 'c', 'd', 'e');
  J.regler(s, 'telephones', 'cacheurs');
  J.reglerCacheurs(s, 4);
  J.lancer(s, T);
  J.avancer(s, T + 60000);
  const t0 = T + 60000;
  // Le téléphone de c est trouvé avant celui de b, mais son message arrive après (réseau coupé).
  J.recevoir(s, { id: 'a', n: 50, trouve: { m: 1, a: 10000, par: 'e' } }, t0 + 10000);
  J.recevoir(s, { id: 'b', n: 51, trouve: { m: 1, a: 120000, par: 'e' } }, t0 + 120000);
  J.recevoir(s, { id: 'c', n: 52, trouve: { m: 1, a: 60000, par: 'e' } }, t0 + 130000);
  J.avancer(s, t0 + 180000);
  const v = J.vue(s, 0).joueurs;
  assert.deepEqual(v.map((j) => j.place), [1, 3, 2, 0, null]);
  assert.deepEqual(v.map((j) => j.gain), [10, 36, 23, 60, 60]);
  J.retourSalon(s);
  assert.deepEqual(J.vue(s, 0).joueurs.map((j) => [j.score, j.gain]), [[10, 0], [36, 0], [23, 0], [60, 0], [60, 0]]);
});

test('plusieurs cacheurs se partagent les téléphones des chercheurs', () => {
  const s = salon('a', 'b', 'c');
  J.reglerCacheurs(s, 2);
  J.lancer(s, T);
  J.avancer(s, T + 60000);
  ['a', 'b', 'c'].forEach((id, i) => J.recevoir(s, { id, n: 50 + i, trouve: { m: 1, a: i, par: 'c' } }, T + 61000));
  assert.deepEqual(J.vue(s, 0).joueurs.map((j) => j.gain), [25, 35, 60]);
});

test('choisir son animal : accordé s’il est libre, refusé sinon ou en pleine manche', () => {
  const s = J.nouveauSalon('ABCD', 'h');
  J.recevoir(s, { id: 'a', nom: 'a', n: 1, animal: 'lion' }, T);
  J.recevoir(s, { id: 'b', nom: 'b', n: 1, animal: 'lion' }, T);
  const [a, b] = s.joueurs;
  assert.equal(a.animal, 'lion');
  assert.notEqual(b.animal, 'lion');
  J.recevoir(s, { id: 'b', n: 2, animal: 'dauphin' }, T);
  assert.equal(b.animal, 'dauphin');
  J.recevoir(s, { id: 'b', n: 3, animal: '<img>' }, T);
  assert.equal(b.animal, 'dauphin');
  J.lancer(s, T);
  J.recevoir(s, { id: 'b', n: 4, animal: 'loup' }, T);
  assert.equal(b.animal, 'dauphin');
});

test('les cris sont espacés et décalés', () => {
  assert.equal(J.numeroCri(0, 0, 2, 10), 0);
  assert.equal(J.numeroCri(4999, 1, 2, 10), -1);
  assert.equal(J.numeroCri(5000, 1, 2, 10), 0);
  assert.equal(J.numeroCri(25000, 1, 2, 10), 2);
});

test('les cris sont tous différents', () => {
  // Empreinte : énergie par bande de fréquences et par tranche de temps.
  const sr = 16000, empreinte = (a) => {
    const o = synthese(a, sr), v = [];
    for (let k = 0; k < 8; k++) for (const f of [250, 500, 800, 1200, 1800, 2600, 3600, 5000, 7000]) {
      const w = (2 * Math.PI * f) / sr, r = 0.97;
      let y1 = 0, y2 = 0, e = 0;
      for (let i = k * 4000; i < (k + 1) * 4000; i++) { const y = (o[i] ?? 0) + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y; e += y * y; }
      v.push(Math.sqrt(e));
    }
    const n = Math.hypot(...v);
    return v.map((x) => x / n);
  };
  const E = J.ANIMAUX.map(empreinte);
  for (let i = 0; i < E.length; i++) for (let j = 0; j < i; j++) {
    const cos = E[i].reduce((s, x, k) => s + x * E[j][k], 0);
    assert.ok(cos < 0.93, `${J.ANIMAUX[i]} et ${J.ANIMAUX[j]} se ressemblent trop : ${cos.toFixed(2)}`);
  }
});

test('chaque animal a un cri audible sur un petit haut-parleur', () => {
  for (const a of J.ANIMAUX) {
    const o = synthese(a, 44100);
    assert.ok(o.every(Number.isFinite), a);
    // Énergie au-dessus de ~450 Hz (passe-haut simple) : un téléphone ne rend pas les graves.
    let y = 0, p = 0, haut = 0;
    for (const x of o) { y = 0.94 * (y + x - p); p = x; haut += y * y; }
    const rms = Math.sqrt(haut / o.length);
    assert.ok(rms > 0.06, `${a} trop faible : ${rms.toFixed(3)}`);
  }
});

test('l’hôte joue : les chercheurs gardent leur téléphone', () => {
  const s = J.nouveauSalon('ABCD', 'h', 'a');
  ['a', 'b', 'c', 'd'].forEach((id) => J.recevoir(s, { id, nom: id, n: 1 }, T));
  J.regler(s, 'telephones', 'tous');
  J.reglerCacheurs(s, 2);
  J.lancer(s, T);
  assert.deepEqual(s.joueurs.map((j) => j.cache), [true, true, false, false]);
});

test('les demandes des téléphones : prêt, trouvé à la place d’un muet, arrêter', () => {
  const s = J.nouveauSalon('ABCD', 'h', 'a');
  ['a', 'b', 'c', 'd'].forEach((id) => J.recevoir(s, { id, nom: id, n: 1 }, T));
  J.reglerCacheurs(s, 2);
  J.lancer(s, T);
  const cmd = (id, n, t, quoi, now, m = 1) => J.recevoir(s, { id, n, cmd: { t, id: quoi, k: n, m } }, now);
  cmd('a', 2, 'pret', null, T + 1000);
  assert.equal(s.fin, T + 60000, 'on attend le second cacheur');
  cmd('c', 2, 'pret', null, T + 1000);
  cmd('b', 2, 'pret', null, T + 2000);
  assert.equal(s.fin, T + 12000);
  J.avancer(s, T + 12000);
  cmd('c', 3, 'trouve', 'a', T + 13000);
  assert.equal(s.joueurs[0].trouve, true, 'a est muet depuis 12 s');
  assert.equal(s.joueurs[0].par, 'c');
  J.recevoir(s, { id: 'b', n: 3 }, T + 13000);
  cmd('c', 4, 'trouve', 'b', T + 14000);
  assert.equal(s.joueurs[1].trouve, false, 'b répond : il faut vraiment le trouver');
  cmd('b', 5, 'arreter', null, T + 14000);
  cmd('c', 5, 'arreter', null, T + 14000, 0);
  assert.equal(s.phase, 'chasse', 'ni un téléphone caché, ni une vieille demande');
  cmd('d', 5, 'arreter', null, T + 14000);
  assert.equal(s.phase, 'salon');
});

const duel = (n, victoires = 2) => {
  const s = J.nouveauSalon('ABCD', 'h', 'a');
  [...'abcdefgh'].slice(0, n).forEach((id) => J.recevoir(s, { id, nom: id, n: 1 }, T));
  J.regler(s, 'mode', 'duel');
  J.regler(s, 'victoires', victoires);
  return s;
};
let h = T, num = 100;
// Joue une manche ; `tenus` donne les ms tenues par chaque téléphone caché (null : introuvable).
const jouer = (s, tenus, deja = false) => {
  h += 1000;
  s.joueurs.forEach((j) => { j.vu = h; });
  if (!deja) assert.ok(J.lancer(s, h));
  h = s.fin; J.avancer(s, h);
  s.joueurs.filter((j) => j.cache).forEach((j, i) => { if (tenus[i] !== null) J.recevoir(s, { id: j.id, n: ++num, trouve: { m: s.manche, a: tenus[i] } }, h + 100000); });
  h = s.fin; J.avancer(s, h);
  assert.equal(s.phase, 'fin');
  s.joueurs.forEach((j) => { j.vu = h; });
};

test('duel : équipes équilibrées de 1 contre 1 à 4 contre 4', () => {
  for (const n of [2, 4, 6, 8]) {
    const s = duel(n);
    assert.equal(J.equipe(s, 0).length, n / 2);
    J.melangerEquipes(s);
    assert.equal(J.equipe(s, 1).length, n / 2);
    J.lancer(s, T);
    assert.equal(s.joueurs.filter((j) => j.cache).length, n / 2, 'seule une équipe cache');
  }
  const s = duel(2);
  J.changerEquipe(s, 'b');
  assert.match(J.empechement(s, T), /chaque équipe/);
});

test('duel 1 contre 1 : deux tours gagnants, puis revanche', () => {
  const s = duel(2);
  jouer(s, [40000]);
  let b = J.bilanDuel(s);
  assert.deepEqual([b.temps, b.tourFini, b.vainqueur], [[40000, null], false, null]);
  J.suivante(s, h);
  assert.equal(s.phase, 'cache', 'la manche retour s’enchaîne');
  assert.deepEqual(s.joueurs.map((j) => j.cache), [false, true]);
  jouer(s, [55000], true);
  b = J.bilanDuel(s);
  assert.deepEqual([b.points, b.gagnantTour, b.vainqueur], [[0, 1], 1, null]);
  J.suivante(s, h); jouer(s, [null], true);
  J.suivante(s, h); jouer(s, [null], true);
  assert.deepEqual([J.bilanDuel(s).points, J.bilanDuel(s).gagnantTour], [[0, 1], null], 'égalité : personne ne marque');
  J.suivante(s, h); jouer(s, [10000], true);
  J.suivante(s, h); jouer(s, [10200], true);
  assert.equal(J.bilanDuel(s).vainqueur, 1);
  J.suivante(s, h);
  assert.equal(s.phase, 'salon');
  assert.deepEqual([s.duel.points, s.duel.cacheur, J.duelEntame(s)], [[0, 0], 1, false]);
  assert.deepEqual(s.joueurs.map((j) => j.score), [0, 0], 'le duel ne touche pas aux points classiques');
});

test('duel inégal : on compare des moyennes ; une manche arrêtée se rejoue', () => {
  const s = duel(5, 1);
  jouer(s, [10000, 20000, 60000]);
  J.suivante(s, h);
  J.retourSalon(s);
  assert.equal(s.duel.cacheur, 1);
  assert.equal(s.duel.temps[0], 30000);
  jouer(s, [30000, 32000]);
  assert.equal(J.bilanDuel(s).vainqueur, 1);
  J.retourSalon(s);
  J.regler(s, 'mode', 'libre');
  assert.equal(J.vue(s, h).duel, null);
  assert.equal(J.nbCacheurs(s), 1);
});

test('un téléphone introuvable est signalé jusqu’à ce qu’on l’arrête', () => {
  const s = duel(2);
  jouer(s, [null]);
  assert.equal(J.vue(s, h).joueurs[0].perdu, true);
  J.recevoir(s, { id: 'a', n: ++num, calme: s.manche }, h);
  assert.equal(J.vue(s, h).joueurs[0].perdu, false);
});
