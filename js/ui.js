// Petites briques d'affichage partagées. Les prénoms passent toujours par du texte, jamais par du HTML.

export function h(tag, attrs, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat(3).filter((x) => x != null && x !== false));
  return e;
}

// Remplace le contenu de la page en gardant le focus clavier sur le même contrôle.
export function afficher(classe, ...enfants) {
  const app = document.getElementById('app');
  const cle = document.activeElement?.dataset?.cle;
  document.body.className = classe;
  const nuit = classe.includes('noir') ? '#000000' : classe.includes('nuit') ? '#10243c' : '#5cc8f2';
  document.querySelector('meta[name=theme-color]').content = nuit;
  app.replaceChildren(...enfants.flat(3).filter(Boolean));
  if (cle) app.querySelector(`[data-cle="${CSS.escape(cle)}"]`)?.focus();
}

export const chrono = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const dureeTexte = (s) => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s / 60} min`);
export const liste = (noms) => (noms.length < 2 ? noms.join('') : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`);

export const LE = {
  chat: 'le chat', chien: 'le chien', vache: 'la vache', grenouille: 'la grenouille',
  canard: 'le canard', mouton: 'le mouton', cochon: 'le cochon', hibou: 'le hibou',
};

const E = '#12324a';
const yeux = (x1, x2, y, r = 5) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="${E}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${E}"/>`;
const trait = (d, w = 4) => `<path d="${d}" fill="none" stroke="${E}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const DESSINS = {
  chat: `<path d="M22 58 20 16q0-6 6-3l24 16zM98 58l2-42q0-6-6-3L70 29z" fill="#f59a3c"/><path d="M29 38 28 25l13 9zM91 38l1-13-13 9z" fill="#ffd9b0"/>
    <ellipse cx="60" cy="66" rx="43" ry="38" fill="#f59a3c"/><path d="M60 28v15M46 30l3 11M74 30l-3 11" stroke="#d6761a" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="60" cy="81" rx="21" ry="15" fill="#fff1e0"/>${yeux(42, 78, 62)}<path d="M54 72h12l-6 7z" fill="#e8607a"/>${trait('M60 79q-4 8-11 5M60 79q4 8 11 5')}${trait('M10 72l16 3M10 86l16-3M110 72l-16 3M110 86l-16-3', 3)}`,
  chien: `<ellipse cx="60" cy="62" rx="39" ry="42" fill="#e3b778"/><path d="M34 24C14 22 6 44 10 68c2 14 16 14 20 2 4-14 8-30 4-46zM86 24c20-2 28 20 24 44-2 14-16 14-20 2-4-14-8-30-4-46z" fill="#8a5632"/>
    <ellipse cx="60" cy="82" rx="24" ry="19" fill="#fff4e2"/>${yeux(44, 76, 56)}<ellipse cx="60" cy="72" rx="9" ry="6.5" fill="${E}"/><path d="M53 88h14v8a7 7 0 0 1-14 0z" fill="#f0718a"/>${trait('M60 78v8M60 86q-6 6-13 1M60 86q6 6 13 1')}`,
  vache: `<path d="M30 30Q16 26 20 10q10 10 22 12zM90 30q14-4 10-20-10 10-22 12z" fill="#e0c87e"/><ellipse cx="16" cy="48" rx="14" ry="9" fill="#dbe6ee" transform="rotate(14 16 48)"/><ellipse cx="104" cy="48" rx="14" ry="9" fill="#3b4a5c" transform="rotate(-14 104 48)"/>
    <path d="M60 20c26 0 36 16 34 40-2 26-12 46-34 46S28 86 26 60C24 36 34 20 60 20z" fill="#dbe6ee"/><path d="M62 20c24 0 34 16 32 40q-1 10-8 12c-16 2-24-10-24-24z" fill="#3b4a5c"/>
    <ellipse cx="60" cy="88" rx="33" ry="20" fill="#f7a9b6"/>${yeux(44, 76, 54)}<circle cx="78" cy="52" r="2" fill="#fff"/><circle cx="76" cy="54" r="7" fill="none" stroke="#fff" stroke-width="2.5"/><ellipse cx="48" cy="84" rx="4" ry="5.5" fill="#c05e74"/><ellipse cx="72" cy="84" rx="4" ry="5.5" fill="#c05e74"/>${trait('M50 98q10 5 20 0', 3.5)}`,
  grenouille: `<circle cx="34" cy="32" r="19" fill="#56b947"/><circle cx="86" cy="32" r="19" fill="#56b947"/><ellipse cx="60" cy="68" rx="48" ry="38" fill="#56b947"/><ellipse cx="60" cy="84" rx="34" ry="19" fill="#c8ecaa"/>
    <circle cx="34" cy="31" r="11" fill="#fff"/><circle cx="86" cy="31" r="11" fill="#fff"/>${yeux(36, 84, 32, 6)}${trait('M24 66q36 26 72 0', 5)}<circle cx="54" cy="56" r="2.5" fill="#2f7d27"/><circle cx="66" cy="56" r="2.5" fill="#2f7d27"/>`,
  canard: `<path d="M52 24q-4-16 8-18-2 8 6 8-2-5 6-6 2 10-6 16z" fill="#f5b800"/><circle cx="60" cy="60" r="41" fill="#ffd633"/>${yeux(42, 78, 52, 6)}
    <path d="M60 64c18 0 32 6 32 12 0 4-8 4-14 6-6 8-12 11-18 11s-12-3-18-11c-6-2-14-2-14-6 0-6 14-12 32-12z" fill="#f4812c"/>${trait('M36 77q24 9 48 0', 3.5)}<circle cx="54" cy="70" r="2" fill="#a84a0c"/><circle cx="66" cy="70" r="2" fill="#a84a0c"/>`,
  mouton: `<g fill="#dbe6ee"><circle cx="60" cy="28" r="20"/><circle cx="36" cy="36" r="18"/><circle cx="84" cy="36" r="18"/><circle cx="24" cy="58" r="17"/><circle cx="96" cy="58" r="17"/><circle cx="30" cy="82" r="17"/><circle cx="90" cy="82" r="17"/><circle cx="60" cy="92" r="19"/><circle cx="60" cy="60" r="34"/></g>
    <ellipse cx="25" cy="62" rx="13" ry="7.5" fill="#56657a" transform="rotate(24 25 62)"/><ellipse cx="95" cy="62" rx="13" ry="7.5" fill="#56657a" transform="rotate(-24 95 62)"/><path d="M60 42c18 0 25 10 24 24-1 18-10 32-24 32S37 84 36 66c-1-14 6-24 24-24z" fill="#6f8096"/>
    <circle cx="49" cy="64" r="7" fill="#fff"/><circle cx="71" cy="64" r="7" fill="#fff"/>${yeux(50, 70, 65, 4)}${trait('M54 80l6 5 6-5M60 85v5', 3.5)}<g fill="#dbe6ee"><circle cx="50" cy="42" r="9"/><circle cx="62" cy="40" r="10"/><circle cx="73" cy="43" r="8"/></g>`,
  cochon: `<path d="M24 48 18 20q0-6 7-4l25 14zM96 48l6-28q0-6-7-4L70 30z" fill="#ee7f9b"/><circle cx="60" cy="64" r="43" fill="#ffa9bd"/>${yeux(40, 80, 54)}<ellipse cx="60" cy="74" rx="20" ry="15" fill="#ee7f9b"/><ellipse cx="53" cy="74" rx="4" ry="6" fill="#a83e5b"/><ellipse cx="67" cy="74" rx="4" ry="6" fill="#a83e5b"/>${trait('M48 95q12 6 24 0')}`,
  hibou: `<path d="M22 46 16 14q0-5 5-3l27 15h24L99 11q5-2 5 3l-6 32z" fill="#7d5ba6"/><ellipse cx="60" cy="64" rx="44" ry="42" fill="#7d5ba6"/><path d="M60 62c16 0 28 12 28 24-6 12-16 19-28 19S38 98 32 86c0-12 12-24 28-24z" fill="#d9c7ee"/>
    <circle cx="41" cy="52" r="20" fill="#fff"/><circle cx="79" cy="52" r="20" fill="#fff"/><circle cx="41" cy="52" r="13" fill="#ffc933"/><circle cx="79" cy="52" r="13" fill="#ffc933"/>${yeux(41, 79, 52, 7)}<path d="M52 62h16l-8 14z" fill="#f4812c"/>${trait('M50 86l5 4 5-4 5 4 5-4', 3)}`,
};

export function animal(nom, classe = '') {
  const t = document.createElement('template');
  const dessin = DESSINS[nom] ?? `<circle cx="60" cy="42" r="22" fill="#9fb4c6"/><path d="M20 108c0-26 16-38 40-38s40 12 40 38z" fill="#9fb4c6"/>`;
  t.innerHTML = `<svg class="animal ${classe}" viewBox="0 0 120 120" aria-hidden="true">${dessin}</svg>`;
  return t.content.firstChild;
}

// Empêche la mise en veille : un téléphone endormi ne crie plus.
let verrou = null, voulu = false;
export const veilleGeree = 'wakeLock' in navigator;
export async function resterAllume() {
  voulu = true;
  if (!veilleGeree || document.visibilityState !== 'visible' || (verrou && !verrou.released)) return;
  try { verrou = await navigator.wakeLock.request('screen'); } catch { verrou = null; }
}
document.addEventListener('visibilitychange', () => { if (voulu) resterAllume(); });

// Bouton à maintenir, pour qu'un frottement sur un coussin ne compte pas.
export function boutonMaintenu(texte, fait, duree = 900) {
  let minuteur = null;
  const fin = () => { clearTimeout(minuteur); minuteur = null; b.classList.remove('tenu'); };
  const debut = (e) => {
    if (minuteur || (e.type === 'keydown' && !['Enter', ' '].includes(e.key))) return;
    e.preventDefault();
    b.classList.add('tenu');
    minuteur = setTimeout(() => { fin(); fait(); }, duree);
  };
  const b = h('button', {
    class: 'maintenir', type: 'button', style: `--duree:${duree}ms`, 'data-cle': 'maintenir',
    onpointerdown: debut, onpointerup: fin, onpointercancel: fin, onpointerleave: fin,
    onkeydown: debut, onkeyup: fin, onblur: fin, oncontextmenu: (e) => e.preventDefault(),
  }, h('span', null, texte), h('small', null, 'Garde le doigt appuyé'));
  return b;
}
