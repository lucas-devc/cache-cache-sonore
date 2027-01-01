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
  const actif = document.activeElement, cle = actif?.dataset?.cle;
  const saisie = actif?.matches?.('input:not([type=radio], [type=checkbox])') ? [actif.value, actif.selectionStart] : null;
  document.body.className = classe;
  const nuit = classe.includes('noir') ? '#000000' : classe.includes('nuit') ? '#10243c' : '#5cc8f2';
  document.querySelector('meta[name=theme-color]').content = nuit;
  app.replaceChildren(...enfants.flat(3).filter(Boolean));
  const suivant = cle && app.querySelector(`[data-cle="${CSS.escape(cle)}"]`);
  if (suivant && saisie) { suivant.value = saisie[0]; suivant.focus({ preventScroll: true }); suivant.setSelectionRange(saisie[1], saisie[1]); }
  else if (suivant) suivant.focus({ preventScroll: true });
}

export const chrono = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
// Temps tenu, au dixième : deux équipes peuvent se jouer le tour à peu de chose.
export const chronoFin = (ms) => {
  const d = Math.round(ms / 100);
  return `${Math.floor(d / 600)}:${String(Math.floor((d % 600) / 10)).padStart(2, '0')},${d % 10}`;
};
export const dureeTexte = (s) => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s / 60} min`);
export const liste = (noms) => (noms.length < 2 ? noms.join('') : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`);

export const LE = {
  chat: 'le chat', chien: 'le chien', vache: 'la vache', cochon: 'le cochon', mouton: 'le mouton', cheval: 'le cheval',
  ane: 'l’âne', coq: 'le coq', canard: 'le canard', poussin: 'le poussin', hibou: 'le hibou', corbeau: 'le corbeau',
  grenouille: 'la grenouille', souris: 'la souris', singe: 'le singe', lion: 'le lion', elephant: 'l’éléphant', loup: 'le loup',
  serpent: 'le serpent', abeille: 'l’abeille', grillon: 'le grillon', phoque: 'le phoque', dauphin: 'le dauphin', dinosaure: 'le dinosaure',
};
export const nomAnimal = (a) => LE[a].replace(/^(le |la |l’)/, '').replace(/^./, (c) => c.toUpperCase());
export const ordinal = (n) => (n === 1 ? '1er' : `${n}e`);
export const points = (n) => `${n} point${n > 1 ? 's' : ''}`;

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
  cheval: `<path d="M36 34 34 8q12 4 16 20zM84 34l2-26q-12 4-16 20z" fill="#a8693c"/><path d="M60 20c20 0 30 14 28 36-1 14-6 22-6 34 0 12-10 20-22 20s-22-8-22-20c0-12-5-20-6-34-2-22 8-36 28-36z" fill="#a8693c"/>
    <path d="M60 12c12 2 16 12 12 24-3 9-9 12-12 22-3-10-9-13-12-22-4-12 0-22 12-24z" fill="#4a2c1a"/><ellipse cx="60" cy="92" rx="22" ry="18" fill="#e0b48c"/>${yeux(42, 78, 54)}<ellipse cx="51" cy="88" rx="3.5" ry="5" fill="${E}"/><ellipse cx="69" cy="88" rx="3.5" ry="5" fill="${E}"/>${trait('M50 101q10 5 20 0', 3.5)}`,
  ane: `<ellipse cx="36" cy="28" rx="11" ry="27" fill="#8b98a8" transform="rotate(-14 36 28)"/><ellipse cx="84" cy="28" rx="11" ry="27" fill="#8b98a8" transform="rotate(14 84 28)"/><ellipse cx="36" cy="30" rx="5" ry="19" fill="#f0c3cb" transform="rotate(-14 36 30)"/><ellipse cx="84" cy="30" rx="5" ry="19" fill="#f0c3cb" transform="rotate(14 84 30)"/>
    <path d="M60 34c22 0 30 13 28 32-2 24-10 44-28 44S34 90 32 66c-2-19 6-32 28-32z" fill="#8b98a8"/><path d="M50 36q10-16 20 0l-4 12H54z" fill="#4b5868"/><ellipse cx="60" cy="92" rx="23" ry="18" fill="#e6edf2"/>${yeux(44, 76, 62)}<ellipse cx="52" cy="87" rx="3.5" ry="5" fill="${E}"/><ellipse cx="68" cy="87" rx="3.5" ry="5" fill="${E}"/>${trait('M48 100q12 7 24 0', 3.5)}`,
  coq: `<path d="M38 32q-4-20 10-18 2-12 13-8 12-4 13 8 14-2 10 18z" fill="#e0343c"/><path d="M60 24c26 0 38 18 36 42-2 26-16 42-36 42S26 92 24 66c-2-24 10-42 36-42z" fill="#f6e3c0"/><path d="M50 82q-8 24 4 26 6 0 6-10 0 10 6 10 12-2 4-26z" fill="#e0343c"/>
    ${yeux(42, 78, 56, 6)}<path d="M44 68q16-12 32 0L60 86z" fill="#f4a11c"/>${trait('M46 69q14 6 28 0', 3)}`,
  poussin: `<path d="M56 20q-6-12 2-16 0 8 4 12 2-8 8-8-2 8-8 14z" fill="#f5a800"/><ellipse cx="60" cy="66" rx="42" ry="44" fill="#ffe061"/><path d="M18 70q-14 4-10 18 10 4 18-6zM102 70q14 4 10 18-10 4-18-6z" fill="#ffcf2e"/>
    ${yeux(42, 78, 58, 6)}<circle cx="32" cy="74" r="7" fill="#ffb18a"/><circle cx="88" cy="74" r="7" fill="#ffb18a"/><path d="M50 68h20L60 82z" fill="#f4812c"/>`,
  corbeau: `<path d="M44 26 40 8l12 10 6-14 8 14 12-8-4 18z" fill="#2c3550"/><circle cx="60" cy="64" r="42" fill="#3b4768"/><circle cx="42" cy="54" r="12" fill="#fff"/><circle cx="78" cy="54" r="12" fill="#fff"/>${yeux(44, 76, 55, 6)}<path d="M42 70q18-14 36 0L60 104z" fill="#f2b632"/>${trait('M44 72q16 8 32 0', 3)}`,
  souris: `<circle cx="28" cy="36" r="24" fill="#a9b4c2"/><circle cx="92" cy="36" r="24" fill="#a9b4c2"/><circle cx="28" cy="36" r="15" fill="#f7b9c6"/><circle cx="92" cy="36" r="15" fill="#f7b9c6"/><path d="M60 34c26 0 38 16 36 34-3 20-22 38-36 38S27 88 24 68c-2-18 10-34 36-34z" fill="#bcc6d2"/>
    ${yeux(44, 76, 64, 6)}<circle cx="60" cy="90" r="7" fill="#ef6f8d"/>${trait('M34 82 12 78M34 90l-20 6M86 82l22-4M86 90l20 6', 3)}`,
  singe: `<circle cx="18" cy="60" r="15" fill="#8a5a3a"/><circle cx="102" cy="60" r="15" fill="#8a5a3a"/><circle cx="18" cy="60" r="8" fill="#f2c79c"/><circle cx="102" cy="60" r="8" fill="#f2c79c"/><circle cx="60" cy="58" r="42" fill="#8a5a3a"/>
    <path d="M60 46c8-14 32-8 30 12-1 8-5 10-5 16 0 18-11 28-25 28S35 92 35 74c0-6-4-8-5-16-2-20 22-26 30-12z" fill="#f2c79c"/>${yeux(46, 74, 58)}<ellipse cx="55" cy="74" rx="2.5" ry="3" fill="${E}"/><ellipse cx="65" cy="74" rx="2.5" ry="3" fill="${E}"/>${trait('M45 85q15 12 30 0')}`,
  lion: `<g fill="#b8541a"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="14" r="12"/><circle cx="93" cy="27" r="12"/><circle cx="106" cy="60" r="12"/><circle cx="93" cy="93" r="12"/><circle cx="60" cy="106" r="12"/><circle cx="27" cy="93" r="12"/><circle cx="14" cy="60" r="12"/><circle cx="27" cy="27" r="12"/></g>
    <circle cx="33" cy="36" r="10" fill="#f4b94a"/><circle cx="87" cy="36" r="10" fill="#f4b94a"/><circle cx="60" cy="63" r="34" fill="#f4b94a"/><ellipse cx="60" cy="78" rx="19" ry="14" fill="#fff1d6"/>${yeux(46, 74, 57)}<path d="M52 68h16l-8 9z" fill="${E}"/>${trait('M60 77v4q-4 7-10 4M60 81q4 7 10 4')}`,
  elephant: `<path d="M34 30C10 18 0 40 4 62c4 20 20 26 32 18zM86 30c24-12 34 10 30 32-4 20-20 26-32 18z" fill="#8fa3ba"/><path d="M30 38C16 32 12 46 14 60c2 10 10 14 18 10zM90 38c14-6 18 8 16 22-2 10-10 14-18 10z" fill="#f0bccb"/>
    <circle cx="60" cy="52" r="34" fill="#a5b7cb"/><path d="M48 62h24v32q0 8 8 6l4 8q-20 10-24-10l-2-8q-10-10-10-28z" fill="#a5b7cb"/>${trait('M52 78h14M54 87h12', 3)}${yeux(44, 76, 50)}<path d="M42 72q-2 14-10 16 0-10 2-20zM78 72q2 12 9 14 1-9-1-18z" fill="#fff8e6"/>`,
  loup: `<path d="M20 58 18 8l28 22zM100 58l2-50-28 22z" fill="#5f6f82"/><path d="M27 42 26 22l12 10zM93 42l1-20-12 10z" fill="#2f3c4c"/><path d="M60 24c24 0 44 16 46 40L88 84 60 110 32 84 14 64c2-24 22-40 46-40z" fill="#5f6f82"/>
    <path d="M14 64c16-8 36-4 46 14 10-18 30-22 46-14L88 84 60 110 32 84z" fill="#dfe7ee"/><ellipse cx="42" cy="58" rx="8" ry="6" fill="#ffd24a"/><ellipse cx="78" cy="58" rx="8" ry="6" fill="#ffd24a"/>${yeux(43, 77, 58, 4)}<ellipse cx="60" cy="90" rx="8" ry="6" fill="${E}"/>${trait('M60 96v5')}`,
  serpent: `<path d="M98 108H30q-20 0-20-15t20-15h52" fill="none" stroke="#3c9a5f" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 8c26 0 40 14 38 34-2 22-18 40-38 40S24 64 22 42C20 22 34 8 60 8z" fill="#58b979"/>
    <path d="M60 78v16M60 94l-7 9M60 94l7 9" stroke="#e0343c" stroke-width="5" stroke-linecap="round"/><ellipse cx="41" cy="38" rx="10" ry="12" fill="#ffe061"/><ellipse cx="79" cy="38" rx="10" ry="12" fill="#ffe061"/><ellipse cx="41" cy="38" rx="3.5" ry="10" fill="${E}"/><ellipse cx="79" cy="38" rx="3.5" ry="10" fill="${E}"/>${trait('M40 64q20 12 40 0')}<circle cx="55" cy="54" r="2" fill="#2a6e44"/><circle cx="65" cy="54" r="2" fill="#2a6e44"/>`,
  abeille: `<ellipse cx="22" cy="44" rx="20" ry="28" fill="#cfe6f5" transform="rotate(-28 22 44)"/><ellipse cx="98" cy="44" rx="20" ry="28" fill="#cfe6f5" transform="rotate(28 98 44)"/>${trait('M48 28Q44 10 32 10M72 28q4-18 16-18')}<circle cx="31" cy="10" r="6" fill="${E}"/><circle cx="89" cy="10" r="6" fill="${E}"/>
    <ellipse cx="60" cy="66" rx="38" ry="43" fill="#ffcb2e"/><path d="M24 82q36 14 72 0l-6 13q-30 10-60 0zM45 27q15-6 30 0l9 9q-24-8-48 0z" fill="${E}"/>${yeux(45, 75, 58, 6)}<circle cx="36" cy="70" r="5" fill="#ff9d6b"/><circle cx="84" cy="70" r="5" fill="#ff9d6b"/>${trait('M51 70q9 8 18 0')}`,
  grillon: `${trait('M46 34Q34 4 10 10M74 34Q86 4 110 10', 4)}<path d="M26 84 8 108M94 84l18 24" stroke="#4d7a24" stroke-width="8" stroke-linecap="round"/><path d="M60 28c24 0 34 16 32 38-2 24-14 42-32 42S30 90 28 66c-2-22 8-38 32-38z" fill="#8cb83a"/><path d="M32 82q28 12 56 0-8 26-28 26T32 82z" fill="#6a9428"/>
    <ellipse cx="40" cy="54" rx="13" ry="16" fill="#fff"/><ellipse cx="80" cy="54" rx="13" ry="16" fill="#fff"/>${yeux(43, 77, 56, 6)}${trait('M48 78q12 7 24 0')}`,
  phoque: `<path d="M60 14c30 0 46 22 46 50 0 26-18 42-46 42S14 90 14 64c0-28 16-50 46-50z" fill="#7488a0"/><ellipse cx="48" cy="78" rx="17" ry="14" fill="#dfe7ee"/><ellipse cx="72" cy="78" rx="17" ry="14" fill="#dfe7ee"/>
    <circle cx="36" cy="52" r="9" fill="${E}"/><circle cx="84" cy="52" r="9" fill="${E}"/><circle cx="39" cy="49" r="3" fill="#fff"/><circle cx="87" cy="49" r="3" fill="#fff"/><ellipse cx="60" cy="67" rx="9" ry="6.5" fill="${E}"/>${trait('M60 73v8M34 78 10 72M34 84l-22 6M86 78l24-6M86 84l22 6', 3)}`,
  dauphin: `<path d="M58 22Q62 4 82 4q-6 12 0 24z" fill="#3a86c8"/><path d="M14 74C14 40 38 18 68 20c26 2 40 22 38 46-2 26-22 42-46 40-12-1-20-6-26-12-10 2-20-2-26-10q-2-6 6-10z" fill="#4a9ee0"/><path d="M8 84c12 6 24 2 34-6 14 8 34 8 56-4-6 20-20 32-38 32-12 0-20-6-26-12-10 2-20-2-26-10z" fill="#dcedf9"/>
    <circle cx="52" cy="56" r="6" fill="${E}"/><circle cx="54" cy="54" r="2" fill="#fff"/>${trait('M8 83q20 6 36-8')}<path d="M74 82q18 2 22 20-18 2-28-12z" fill="#3a86c8"/>`,
  dinosaure: `<path d="M34 30 24 10l20 8L60 2l16 16 20-8-10 20z" fill="#f0823c"/><path d="M60 20c28 0 40 16 38 36-1 10-4 14-2 24 2 16-14 28-36 28S22 96 24 80c2-10-1-14-2-24-2-20 10-36 38-36z" fill="#4fae8b"/><circle cx="42" cy="48" r="12" fill="#fff"/><circle cx="78" cy="48" r="12" fill="#fff"/>${yeux(44, 76, 49, 6)}
    <circle cx="52" cy="70" r="3" fill="#256650"/><circle cx="68" cy="70" r="3" fill="#256650"/><path d="M30 82h60q-4 18-30 18T30 82z" fill="#9c2f46"/><path d="m34 82 6 9 6-9zM50 82l6 9 6-9zM66 82l6 9 6-9zM80 82l4 7 4-7z" fill="#fff"/>`,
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
