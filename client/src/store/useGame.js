import { create } from 'zustand';
import { api, ApiError } from '../api/client';

const LS_PLAYER = 'azurite.playerId';
const LS_CHARACTER = 'azurite.characterId';

const readLocal = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const writeLocal = (key, value) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : la partie reste jouable, sans reprise auto */
  }
};

let toastId = 0;

export const useGame = create((set, get) => ({
  /* ------------------------------ État ------------------------------ */
  booting: true,
  busy: false,
  fatalError: null,
  toasts: [],

  catalog: null,
  playerId: null,
  characters: [],
  character: null,

  screen: 'title', // title | creation | town | map | story | battle | inventory | skills | shop | saves | codex
  previousScreen: 'town',

  battle: null,
  battleId: null,
  events: [],
  outcome: null,
  storyIntro: null,

  story: null,
  saves: [],

  /* ----------------------------- Utilitaires ------------------------ */

  toast(message, tone = 'info') {
    const id = (toastId += 1);
    set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },

  dismissToast(id) {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  /** Enveloppe toute action réseau : gestion du busy + remontée d'erreur lisible. */
  async run(fn, { silent = false } = {}) {
    set({ busy: true });
    try {
      return await fn();
    } catch (error) {
      if (!silent) {
        const message = error instanceof ApiError ? error.message : 'Erreur inattendue.';
        get().toast(message, 'error');
      }
      if (error instanceof ApiError && error.status === 0) set({ fatalError: error.message });
      return null;
    } finally {
      set({ busy: false });
    }
  },

  setScreen(screen) {
    set((state) => ({ screen, previousScreen: state.screen === screen ? state.previousScreen : state.screen }));
  },

  back() {
    set((state) => ({ screen: state.previousScreen ?? 'town' }));
  },

  /* ----------------------------- Démarrage -------------------------- */

  async bootstrap() {
    set({ booting: true, fatalError: null });
    try {
      const catalog = await api.catalog();
      set({ catalog });
    } catch (error) {
      set({
        booting: false,
        fatalError:
          error instanceof ApiError && error.status === 0
            ? 'Impossible de joindre l’API AZURITE. Lancez le serveur (npm start) puis rechargez.'
            : 'Le catalogue de jeu n’a pas pu être chargé.',
      });
      return;
    }

    const playerId = readLocal(LS_PLAYER);
    if (!playerId) {
      set({ booting: false, screen: 'title' });
      return;
    }

    try {
      const characters = await api.listCharacters(playerId);
      set({ playerId, characters });

      const characterId = readLocal(LS_CHARACTER);
      const character = characters.find((c) => c.id === characterId) ?? characters[0] ?? null;

      if (!character) {
        set({ booting: false, screen: 'creation' });
        return;
      }

      set({ character });
      writeLocal(LS_CHARACTER, character.id);

      const [story, active] = await Promise.all([
        api.story(character.id),
        api.activeBattle(character.id),
      ]);

      set({
        story,
        battle: active.battle ?? null,
        battleId: active.battleId ?? null,
        screen: active.battle ? 'battle' : 'town',
        booting: false,
      });
    } catch {
      writeLocal(LS_PLAYER, null);
      writeLocal(LS_CHARACTER, null);
      set({ booting: false, screen: 'title', playerId: null, characters: [], character: null });
    }
  },

  /* ---------------------------- Joueur / héros ---------------------- */

  async createPlayer(name) {
    return get().run(async () => {
      const player = await api.createPlayer(name);
      writeLocal(LS_PLAYER, player.id);
      set({ playerId: player.id, characters: [], screen: 'creation' });
      return player;
    });
  },

  async createCharacter(name, classId) {
    const { playerId } = get();
    return get().run(async () => {
      const character = await api.createCharacter({ playerId, name, classId });
      writeLocal(LS_CHARACTER, character.id);
      const story = await api.story(character.id);
      set((state) => ({
        character,
        characters: [...state.characters, character],
        story,
        screen: 'story',
      }));
      get().toast(`${character.name} entre en scène.`, 'success');
      return character;
    });
  },

  async selectCharacter(characterId) {
    return get().run(async () => {
      const character = await api.getCharacter(characterId);
      writeLocal(LS_CHARACTER, character.id);
      const [story, active] = await Promise.all([
        api.story(character.id),
        api.activeBattle(character.id),
      ]);
      set({
        character,
        story,
        battle: active.battle ?? null,
        battleId: active.battleId ?? null,
        screen: active.battle ? 'battle' : 'town',
      });
      return character;
    });
  },

  setCharacter(character) {
    set({ character });
  },

  async refreshCharacter() {
    const { character } = get();
    if (!character) return null;
    return get().run(async () => {
      const fresh = await api.getCharacter(character.id);
      set({ character: fresh });
      return fresh;
    }, { silent: true });
  },

  async refreshStory() {
    const { character } = get();
    if (!character) return null;
    return get().run(async () => {
      const story = await api.story(character.id);
      set({ story });
      return story;
    }, { silent: true });
  },

  /* ------------------------------ Scénario -------------------------- */

  async storyAdvance() {
    const { character } = get();
    return get().run(async () => {
      const result = await api.storyAdvance(character.id);
      set({ story: result.state, character: result.character });
      if (result.applied?.levelsGained > 0) {
        get().toast(`Niveau ${result.character.level} atteint !`, 'success');
      }
      return result;
    });
  },

  async storyChoice(optionId) {
    const { character } = get();
    return get().run(async () => {
      const result = await api.storyChoice(character.id, optionId);
      set({ story: result.state, character: result.character });
      return result;
    });
  },

  /* ------------------------------- Combat --------------------------- */

  async startBattle(zoneId) {
    const { character } = get();
    return get().run(async () => {
      const result = await api.startBattle(character.id, zoneId);
      set({
        battle: result.battle,
        battleId: result.battleId,
        events: result.events,
        outcome: null,
        storyIntro: null,
        character: result.character,
        screen: 'battle',
      });
      return result;
    });
  },

  async startStoryBattle() {
    const { character, story } = get();
    return get().run(async () => {
      const result = await api.startStoryBattle(character.id);
      set({
        battle: result.battle,
        battleId: result.battleId,
        events: result.events,
        outcome: null,
        storyIntro: story?.node?.introLines ?? null,
        character: result.character,
        screen: 'battle',
      });
      return result;
    });
  },

  async act(action) {
    const { character, battleId } = get();
    if (!battleId) return null;
    return get().run(async () => {
      const result = await api.act(character.id, battleId, action);
      set({
        battle: result.battle,
        events: result.events,
        outcome: result.outcome ?? null,
        character: result.character,
      });
      if (result.outcome?.status === 'victory' && result.outcome.levelsGained > 0) {
        get().toast(`Niveau ${result.outcome.newLevel} !`, 'success');
      }
      return result;
    });
  },

  async forfeit() {
    const { character, battleId } = get();
    if (!battleId) return null;
    return get().run(async () => {
      const result = await api.forfeit(character.id, battleId);
      set({ outcome: result.outcome, character: result.character });
      return result;
    });
  },

  async leaveBattle() {
    await get().refreshStory();
    set({ battle: null, battleId: null, events: [], outcome: null, storyIntro: null });
    const { story } = get();
    const nextScreen = story && !story.complete && story.node ? 'story' : 'town';
    set({ screen: nextScreen });
  },

  /* ---------------------------- Personnage -------------------------- */

  async allocate(allocations) {
    const { character } = get();
    return get().run(async () => {
      const updated = await api.allocateStats(character.id, allocations);
      set({ character: updated });
      get().toast('Caractéristiques mises à jour.', 'success');
      return updated;
    });
  },

  async learnSkill(skillId) {
    const { character } = get();
    return get().run(async () => {
      const updated = await api.learnSkill(character.id, skillId);
      set({ character: updated });
      get().toast('Nouvelle compétence apprise.', 'success');
      return updated;
    });
  },

  async equip(inventoryItemId) {
    const { character } = get();
    return get().run(async () => {
      const updated = await api.equip(character.id, inventoryItemId);
      set({ character: updated });
      return updated;
    });
  },

  async unequip(slot) {
    const { character } = get();
    return get().run(async () => {
      const updated = await api.unequip(character.id, slot);
      set({ character: updated });
      return updated;
    });
  },

  async useItem(itemId) {
    const { character } = get();
    return get().run(async () => {
      const result = await api.useItem(character.id, itemId);
      set({ character: result.character });
      return result;
    });
  },

  async buy(itemId, quantity = 1) {
    const { character } = get();
    return get().run(async () => {
      const result = await api.buy(character.id, itemId, quantity);
      set({ character: result.character });
      get().toast(`Achat effectué (-${result.spent} po).`, 'success');
      return result;
    });
  },

  async sell(inventoryItemId, quantity = 1) {
    const { character } = get();
    return get().run(async () => {
      const result = await api.sell(character.id, inventoryItemId, quantity);
      set({ character: result.character });
      get().toast(`Vendu (+${result.gained} po).`, 'success');
      return result;
    });
  },

  async rest() {
    const { character } = get();
    return get().run(async () => {
      const result = await api.rest(character.id);
      set({ character: result.character });
      get().toast(result.cost > 0 ? `Repos payé ${result.cost} po.` : 'Repos gratuit.', 'success');
      return result;
    });
  },

  /* --------------------------- Sauvegardes -------------------------- */

  async loadSaves() {
    const { playerId } = get();
    if (!playerId) return null;
    return get().run(async () => {
      const result = await api.listSaves(playerId);
      set({ saves: result.saves });
      return result;
    }, { silent: true });
  },

  async saveGame(slot, label) {
    const { playerId, character } = get();
    return get().run(async () => {
      await api.saveGame(playerId, character.id, slot, label);
      await get().loadSaves();
      get().toast(`Partie sauvegardée (emplacement ${slot}).`, 'success');
    });
  },

  async loadGame(slot) {
    const { playerId } = get();
    return get().run(async () => {
      const result = await api.loadGame(playerId, slot);
      writeLocal(LS_CHARACTER, result.character.id);
      const story = await api.story(result.character.id);
      set({ character: result.character, story, screen: 'town', battle: null, battleId: null });
      get().toast('Partie chargée.', 'success');
      return result;
    });
  },

  async deleteSave(slot) {
    const { playerId } = get();
    return get().run(async () => {
      await api.deleteSave(playerId, slot);
      await get().loadSaves();
    });
  },

  /* ------------------------------ Divers ---------------------------- */

  resetLocal() {
    writeLocal(LS_PLAYER, null);
    writeLocal(LS_CHARACTER, null);
    set({
      playerId: null,
      character: null,
      characters: [],
      story: null,
      battle: null,
      battleId: null,
      screen: 'title',
    });
  },
}));
