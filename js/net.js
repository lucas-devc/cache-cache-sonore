// Transport : GitHub Pages n'héberge que des fichiers, il faut donc un relais pour relier les appareils.
// On utilise trois serveurs MQTT publics en même temps : il suffit qu'un seul réponde.
/* global mqtt */
const PUBLICS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

function relais() {
  // En local uniquement, pour les tests : ?relais=ws://localhost:9001
  const test = new URLSearchParams(location.search).getAll('relais');
  return test.length && ['localhost', '127.0.0.1'].includes(location.hostname) ? test : PUBLICS;
}

let dernier = 0;
export const numero = () => (dernier = Math.max(dernier + 1, Date.now()));
export const alea = (n = 12) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => (x % 36).toString(36)).join('');

export class Lien {
  // role : 'ecran' (écoute les téléphones) ou 'tel' (écoute l'écran)
  constructor(code, role, surMessage, surEtat = () => {}) {
    const base = `cache-cache-sonore/v1/${code}/`;
    this.sortie = base + (role === 'ecran' ? 'ecran' : 'tel');
    const entree = base + (role === 'ecran' ? 'tel' : 'ecran');
    this.sujets = role === 'ecran' ? [entree, this.sortie] : [entree];
    this.clients = relais().map((url) => {
      const c = mqtt.connect(url, {
        clientId: 'ccs_' + alea(16), clean: true, keepalive: 20,
        reconnectPeriod: 2500, connectTimeout: 8000, queueQoSZero: false,
      });
      c.on('connect', () => { c.subscribe(this.sujets); surEtat(this.connecte); });
      c.on('close', () => surEtat(this.connecte));
      c.on('error', () => {});
      c.on('message', (sujet, brut) => {
        if (brut.length > 20000) return;
        let m;
        try { m = JSON.parse(brut.toString()); } catch { return; }
        if (m && typeof m === 'object') surMessage(m, sujet === this.sortie);
      });
      return c;
    });
  }

  get connecte() { return this.clients.some((c) => c.connected); }

  envoyer(objet) {
    const texte = JSON.stringify({ ...objet, n: numero() });
    for (const c of this.clients) if (c.connected) c.publish(this.sortie, texte);
  }

  reveiller() { for (const c of this.clients) if (!c.connected) c.reconnect(); }
  fermer() { for (const c of this.clients) c.end(); }
}
