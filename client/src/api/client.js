/**
 * Couche d'accès HTTP. Un seul endroit qui connaît l'URL de l'API et le format
 * des erreurs : le reste du client ne manipule que des données.
 */

const BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(BASE + path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Serveur injoignable. Le backend est-il démarré sur le port 4000 ?');
  }

  const text = await response.text();
  const payload = text ? safeParse(text) : null;

  if (!response.ok) {
    throw new ApiError(response.status, payload?.error ?? `Erreur ${response.status}`, payload?.details);
  }
  return payload;
}

function safeParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

const get = (path) => request('GET', path);
const post = (path, body) => request('POST', path, body);
const del = (path) => request('DELETE', path);

export const api = {
  health: () => get('/health'),
  catalog: () => get('/catalog'),

  createPlayer: (name) => post('/players', { name }),
  getPlayer: (playerId) => get(`/players/${playerId}`),

  listCharacters: (playerId) => get(`/characters?playerId=${encodeURIComponent(playerId)}`),
  createCharacter: (payload) => post('/characters', payload),
  getCharacter: (id) => get(`/characters/${id}`),

  allocateStats: (id, allocations) => post(`/characters/${id}/stats`, { allocations }),
  learnSkill: (id, skillId) => post(`/characters/${id}/skills`, { skillId }),
  rest: (id) => post(`/characters/${id}/rest`),

  equip: (id, inventoryItemId) => post(`/characters/${id}/inventory/equip`, { inventoryItemId }),
  unequip: (id, slot) => post(`/characters/${id}/inventory/unequip`, { slot }),
  useItem: (id, itemId) => post(`/characters/${id}/inventory/use`, { itemId }),

  shop: (id) => get(`/characters/${id}/shop`),
  buy: (id, itemId, quantity = 1) => post(`/characters/${id}/shop/buy`, { itemId, quantity }),
  sell: (id, inventoryItemId, quantity = 1) =>
    post(`/characters/${id}/shop/sell`, { inventoryItemId, quantity }),

  startBattle: (id, zoneId) => post(`/characters/${id}/battles`, { zoneId }),
  startStoryBattle: (id) => post(`/characters/${id}/battles/story`),
  activeBattle: (id) => get(`/characters/${id}/battles/active`),
  getBattle: (id, battleId) => get(`/characters/${id}/battles/${battleId}`),
  act: (id, battleId, action) => post(`/characters/${id}/battles/${battleId}/actions`, action),
  forfeit: (id, battleId) => post(`/characters/${id}/battles/${battleId}/forfeit`),

  story: (id) => get(`/characters/${id}/story`),
  storyAdvance: (id) => post(`/characters/${id}/story/advance`),
  storyChoice: (id, optionId) => post(`/characters/${id}/story/choice`, { optionId }),

  listSaves: (playerId) => get(`/players/${playerId}/saves`),
  saveGame: (playerId, characterId, slot, label) =>
    post(`/players/${playerId}/saves`, { characterId, slot, label }),
  loadGame: (playerId, slot) => post(`/players/${playerId}/saves/${slot}/load`),
  deleteSave: (playerId, slot) => del(`/players/${playerId}/saves/${slot}`),
};
