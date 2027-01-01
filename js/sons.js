// Tous les sons sont synthétisés ici : aucun fichier audio, aucun son repris d'un jeu existant.

const TAU = Math.PI * 2;
// Interpolation linéaire entre des points [temps 0..1, valeur]
const courbe = (pts) => (x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [a, va] = pts[i - 1], [b, vb] = pts[i];
      return va + ((vb - va) * (x - a)) / (b - a);
    }
  }
  return pts.at(-1)[1];
};

// Synthèse « source-filtre », comme une voix : un bourdonnement passé dans des résonances mobiles.
function voix(out, sr, t0, { dur, f0, amp, formants, souffle = 0, rugueux = 0, trem = 0, tremF = 8, force = 1 }) {
  const n = Math.floor(dur * sr), d = Math.floor(t0 * sr);
  const fF0 = courbe(f0), fAmp = courbe(amp);
  const F = formants.map((f) => ({ f: courbe(f.f), q: f.q, g: f.g, x1: 0, x2: 0, y1: 0, y2: 0 }));
  let phase = 0, derive = 0;
  for (let i = 0; i < n && d + i < out.length; i++) {
    const x = i / n, t = i / sr;
    if (i % 32 === 0) {
      derive = derive * 0.9 + (Math.random() - 0.5) * rugueux;
      for (const r of F) {
        const w = (TAU * Math.min(r.f(x), sr * 0.45)) / sr, al = Math.sin(w) / (2 * r.q), a0 = 1 + al;
        r.b0 = al / a0; r.a1 = (-2 * Math.cos(w)) / a0; r.a2 = (1 - al) / a0;
      }
    }
    const f = fF0(x) * (1 + derive) * (1 + (trem ? 0.03 * Math.sin(TAU * tremF * t) : 0));
    const dt = f / sr;
    phase = (phase + dt) % 1;
    // Dent de scie adoucie aux discontinuités (polyBLEP) pour éviter les sifflements parasites
    let s = 2 * phase - 1;
    if (phase < dt) { const p = phase / dt; s -= p + p - p * p - 1; }
    else if (phase > 1 - dt) { const p = (phase - 1) / dt; s -= p * p + p + p + 1; }
    const e = s * (1 - souffle) + (Math.random() * 2 - 1) * souffle;
    let y = 0;
    for (const r of F) {
      const v = r.b0 * (e - r.x2) - r.a1 * r.y1 - r.a2 * r.y2;
      r.x2 = r.x1; r.x1 = e; r.y2 = r.y1; r.y1 = v;
      y += v * r.g;
    }
    out[d + i] += y * fAmp(x) * force * (1 - trem * (0.5 + 0.5 * Math.sin(TAU * tremF * t)));
  }
}

const fixe = (v) => [[0, v]];
const cloche = [[0, 0], [0.08, 1], [0.7, 0.8], [1, 0]];
const sec = [[0, 0], [0.06, 1], [0.35, 0.8], [1, 0]];

const CRIS = {
  chat: [1.9, (o, sr) => {
    for (const [t, k] of [[0, 1], [1, 1.12]]) voix(o, sr, t, {
      dur: 0.85, f0: [[0, 480 * k], [0.3, 720 * k], [0.6, 660 * k], [1, 400 * k]], amp: [[0, 0], [0.12, 0.7], [0.4, 1], [0.75, 0.7], [1, 0]],
      formants: [{ f: [[0, 500], [0.35, 1100], [0.65, 950], [1, 500]], q: 4, g: 1 }, { f: [[0, 2500], [0.35, 1750], [1, 950]], q: 6, g: 0.9 }, { f: fixe(3400), q: 7, g: 0.4 }],
      souffle: 0.04, rugueux: 0.01,
    });
  }],
  chien: [1.5, (o, sr) => {
    for (const t of [0, 0.36, 0.95]) voix(o, sr, t, {
      dur: 0.2, f0: [[0, 330], [0.25, 560], [1, 240]], amp: sec,
      formants: [{ f: [[0, 500], [0.3, 950], [1, 600]], q: 3, g: 1 }, { f: [[0, 1100], [0.3, 1600], [1, 1100]], q: 4, g: 0.9 }, { f: fixe(2800), q: 4, g: 0.5 }],
      souffle: 0.3, rugueux: 0.06,
    });
  }],
  vache: [1.9, (o, sr) => voix(o, sr, 0, {
    dur: 1.8, f0: [[0, 130], [0.25, 175], [0.7, 185], [1, 125]], amp: [[0, 0], [0.1, 0.45], [0.3, 1], [0.8, 0.9], [1, 0]],
    formants: [{ f: [[0, 280], [0.25, 620], [0.8, 560], [1, 380]], q: 4, g: 1 }, { f: [[0, 800], [0.3, 1150], [1, 900]], q: 6, g: 1.1 }, { f: fixe(2400), q: 6, g: 0.5 }],
    souffle: 0.04, rugueux: 0.02,
  })],
  grenouille: [1.7, (o, sr) => {
    for (const t of [0, 0.42, 1.05]) voix(o, sr, t, {
      dur: 0.32, f0: [[0, 42], [0.4, 62], [1, 78]], amp: [[0, 0], [0.15, 0.7], [0.75, 1], [1, 0]],
      formants: [{ f: [[0, 700], [0.6, 1150], [1, 1350]], q: 9, g: 1 }, { f: [[0, 1700], [1, 2500]], q: 10, g: 0.9 }],
      souffle: 0.02, rugueux: 0.03,
    });
  }],
  canard: [1.6, (o, sr) => {
    [0, 0.34, 0.68, 1.02, 1.3].forEach((t, i) => voix(o, sr, t, {
      dur: 0.24 - i * 0.015, f0: [[0, 250], [0.3, 290], [1, 205]], amp: sec, force: 1 - i * 0.12,
      formants: [{ f: [[0, 900], [0.3, 1350], [1, 1050]], q: 7, g: 1 }, { f: [[0, 2000], [0.3, 2500], [1, 2100]], q: 8, g: 1 }, { f: fixe(3600), q: 7, g: 0.5 }],
      souffle: 0.08, rugueux: 0.05,
    }));
  }],
  mouton: [1.5, (o, sr) => voix(o, sr, 0, {
    dur: 1.35, f0: [[0, 290], [0.15, 350], [0.7, 325], [1, 260]], amp: cloche, trem: 0.6, tremF: 9,
    formants: [{ f: [[0, 400], [0.12, 780], [1, 700]], q: 5, g: 1 }, { f: [[0, 1300], [0.12, 1850], [1, 1750]], q: 7, g: 1.1 }, { f: fixe(2750), q: 7, g: 0.6 }],
    souffle: 0.05, rugueux: 0.015,
  })],
  cochon: [1.8, (o, sr) => {
    for (const t of [0, 0.34]) voix(o, sr, t, {
      dur: 0.26, f0: [[0, 60], [0.5, 85], [1, 55]], amp: cloche, force: 1.1,
      formants: [{ f: [[0, 500], [0.5, 800], [1, 550]], q: 3, g: 1 }, { f: fixe(1500), q: 4, g: 0.9 }, { f: fixe(2600), q: 4, g: 0.4 }],
      souffle: 0.45, rugueux: 0.1,
    });
    voix(o, sr, 0.85, {
      dur: 0.75, f0: [[0, 700], [0.25, 1250], [0.6, 1150], [1, 650]], amp: cloche, force: 0.9,
      formants: [{ f: [[0, 900], [0.3, 1400], [1, 900]], q: 3, g: 1 }, { f: fixe(2700), q: 5, g: 0.9 }],
      souffle: 0.1, rugueux: 0.07,
    });
  }],
  hibou: [2.1, (o, sr) => {
    for (const [t, dur] of [[0, 0.42], [0.72, 0.2], [0.98, 0.2], [1.25, 0.75]]) voix(o, sr, t, {
      dur, f0: [[0, 500], [0.25, 590], [1, 510]], amp: cloche,
      formants: [{ f: fixe(560), q: 4, g: 1 }, { f: fixe(1150), q: 8, g: 0.35 }],
      souffle: 0.05, rugueux: 0.004, trem: dur > 0.5 ? 0.35 : 0, tremF: 7,
    });
  }],
};

const note = (o, sr, t0, dur, f, v = 1) => {
  const d = Math.floor(t0 * sr), n = Math.floor(dur * sr);
  for (let i = 0; i < n && d + i < o.length; i++) {
    const t = i / sr, e = Math.min(1, t / 0.006) * Math.exp((-4.5 * t) / dur) * Math.min(1, (n - i) / (0.01 * sr));
    o[d + i] += v * e * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t) + 0.15 * Math.sin(TAU * 3 * f * t));
  }
};
const melodie = (notes) => (o, sr) => notes.forEach(([t, d, f, v]) => note(o, sr, t, d, f, v));
const JINGLES = {
  tic: [0.15, melodie([[0, 0.14, 880]])],
  depart: [1.1, melodie([[0, 0.25, 784], [0.14, 0.25, 988], [0.28, 0.8, 1319]])],
  trouve: [1.3, melodie([[0, 0.2, 659], [0.11, 0.2, 784], [0.22, 0.2, 988], [0.33, 0.9, 1319], [0.33, 0.9, 1568, 0.6]])],
  gagne: [1.9, melodie([[0, 0.3, 523], [0.15, 0.3, 659], [0.3, 0.3, 784], [0.45, 0.4, 1047], [0.7, 0.25, 784], [0.85, 1, 1047], [0.85, 1, 1319, 0.7], [0.85, 1, 1568, 0.5]])],
  perdu: [1.6, melodie([[0, 0.4, 587], [0.28, 0.4, 523], [0.56, 0.4, 466], [0.84, 0.75, 392]])],
};

// Calcule un son. Le niveau est poussé puis arrondi pour rester fort sur un petit haut-parleur.
export function synthese(nom, sr) {
  const [duree, jouer] = CRIS[nom] ?? JINGLES[nom];
  const o = new Float32Array(Math.ceil(duree * sr));
  jouer(o, sr);
  let max = 1e-9;
  for (const v of o) max = Math.max(max, Math.abs(v));
  const pousse = CRIS[nom] ? 2.6 : 1;
  for (let i = 0; i < o.length; i++) o[i] = (0.95 * Math.tanh((o[i] / max) * pousse)) / Math.tanh(pousse);
  return o;
}

let ctx, silence;
const tampons = new Map();

// À appeler pendant un appui : les navigateurs interdisent le son sans geste de l'utilisateur.
export function activerSon(telephone = false) {
  // iPhone : sans cela, le bouton « silencieux » couperait le jeu.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* non géré */ }
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume().catch(() => {});
  if (telephone && !silence) {
    // Boucle muette : garde le canal « média » ouvert sur les anciens iPhone.
    silence = new Audio(wavMuet());
    silence.loop = true;
  }
  silence?.play().catch(() => {});
}

export const sonActif = () => ctx?.state === 'running';

export function jouer(nom, volume = 1) {
  if (!ctx) return;
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); silence?.play().catch(() => {}); }
  if (!tampons.has(nom)) {
    const pcm = synthese(nom, ctx.sampleRate);
    const b = ctx.createBuffer(1, pcm.length, ctx.sampleRate);
    b.copyToChannel(pcm, 0);
    tampons.set(nom, b);
  }
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = tampons.get(nom);
  g.gain.value = volume;
  src.connect(g).connect(ctx.destination);
  src.start();
}

function wavMuet() {
  const n = 4000, v = new DataView(new ArrayBuffer(44 + n));
  const txt = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
  txt(0, 'RIFF'); v.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); txt(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([v], { type: 'audio/wav' }));
}
