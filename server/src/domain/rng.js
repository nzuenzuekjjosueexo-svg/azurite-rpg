/**
 * Générateur pseudo-aléatoire déterministe et sérialisable.
 *
 * Pourquoi ne pas utiliser Math.random() ?
 *  - un combat doit pouvoir être rejoué à l'identique (debug, replay, anti-triche) ;
 *  - l'état du combat est persisté en base : si le serveur redémarre au milieu
 *    d'un tour, la suite du combat doit rester cohérente.
 *
 * Algorithme : mulberry32 (32 bits, rapide, bonne distribution pour du gameplay).
 */

/** Hash de chaîne -> entier 32 bits non signé (xmur3). */
export function hashSeed(seedString) {
  let h = 1779033703 ^ seedString.length;
  for (let i = 0; i < seedString.length; i += 1) {
    h = Math.imul(h ^ seedString.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/**
 * @param {string} seedString graine lisible (ex: "battle:9f3a-...")
 * @param {number} [cursor] nombre de tirages déjà consommés (reprise d'état)
 */
export function createRng(seedString, cursor = 0) {
  const base = hashSeed(String(seedString));
  let state = base;
  let calls = 0;

  const raw = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    calls += 1;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Rejoue les tirages déjà consommés pour restaurer exactement l'état.
  for (let i = 0; i < cursor; i += 1) raw();

  return {
    /** float dans [0, 1) */
    next: raw,
    /** float dans [min, max) */
    float(min, max) {
      return min + raw() * (max - min);
    },
    /** entier dans [min, max] inclus */
    int(min, max) {
      if (max < min) return min;
      return Math.floor(min + raw() * (max - min + 1));
    },
    /** true avec la probabilité p (0..1) */
    chance(p) {
      if (p <= 0) return false;
      if (p >= 1) return true;
      return raw() < p;
    },
    /** élément aléatoire d'un tableau non vide */
    pick(array) {
      if (!Array.isArray(array) || array.length === 0) return undefined;
      return array[Math.floor(raw() * array.length)];
    },
    /** copie mélangée (Fisher-Yates déterministe) */
    shuffle(array) {
      const out = array.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(raw() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    /** curseur à persister pour reprendre la séquence plus tard */
    get cursor() {
      return calls;
    },
    seed: String(seedString),
  };
}

/** Graine unique lisible pour un nouveau combat. */
export function makeSeed(prefix = 'battle') {
  return `${prefix}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`;
}
