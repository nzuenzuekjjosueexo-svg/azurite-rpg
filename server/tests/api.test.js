import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

/* Base de test isolée : définie AVANT le chargement du client de données. */
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azurite-test-'));
process.env.DATABASE_URL = `file:${path.join(tmpDir, 'test.db')}`;
process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/db/prisma.js');

const app = createApp();
const server = app.listen(0);
const { port } = server.address();
const base = `http://127.0.0.1:${port}/api`;

async function api(method, url, body) {
  const response = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const json = text ? JSON.parse(text) : null;
  return { status: response.status, body: json };
}

test.after(async () => {
  server.close();
  await prisma.$disconnect();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

/* ------------------------------------------------------------------ */

let playerId;
let characterId;

test('GET /health répond', async () => {
  const { status, body } = await api('GET', '/health');
  assert.equal(status, 200);
  assert.equal(body.ok, true);
});

test('GET /catalog renvoie tout le contenu statique', async () => {
  const { status, body } = await api('GET', '/catalog');
  assert.equal(status, 200);
  assert.equal(body.classes.length, 4);
  assert.equal(body.chapters.length, 5);
  assert.ok(Object.keys(body.items).length > 20);
  assert.ok(body.shop.length > 0);
});

test('POST /players crée un joueur', async () => {
  const { status, body } = await api('POST', '/players', { name: 'Josué' });
  assert.equal(status, 201);
  assert.ok(body.id);
  playerId = body.id;
});

test('POST /characters crée un personnage complet', async () => {
  const { status, body } = await api('POST', '/characters', {
    playerId,
    name: 'Kaito',
    classId: 'vanguard',
  });
  assert.equal(status, 201);
  assert.equal(body.name, 'Kaito');
  assert.equal(body.level, 1);
  assert.equal(body.hp, body.maxHp);
  assert.equal(body.skills.known.length, 2);
  assert.ok(body.inventory.length >= 3);
  assert.ok(body.equipment.weapon, 'l’arme de départ doit être équipée');
  characterId = body.id;
});

test('une classe inconnue est rejetée', async () => {
  const { status } = await api('POST', '/characters', { playerId, name: 'X', classId: 'ninja' });
  assert.equal(status, 400);
});

test('GET /characters/:id renvoie les stats dérivées', async () => {
  const { body } = await api('GET', `/characters/${characterId}`);
  assert.ok(body.stats.maxHp > 0);
  assert.ok(body.stats.atk > 0);
  assert.ok(body.xpToNext > 0);
});

/* ---------------------------- Scénario ---------------------------- */

test('le scénario démarre sur le dialogue d’introduction', async () => {
  const { body } = await api('GET', `/characters/${characterId}/story`);
  assert.equal(body.complete, false);
  assert.equal(body.chapterIndex, 0);
  assert.equal(body.node.type, 'dialogue');
  assert.ok(body.node.lines.length >= 3);
  assert.ok(body.chapters.length === 5);
});

test('avancer le dialogue amène au nœud de choix', async () => {
  const { status, body } = await api('POST', `/characters/${characterId}/story/advance`);
  assert.equal(status, 200);
  assert.equal(body.state.node.type, 'choice');
  assert.equal(body.state.node.options.length, 2);
  assert.ok(body.state.node.options.every((o) => o.result === undefined), 'les résultats restent cachés');
});

test('un choix applique ses effets et mémorise un drapeau', async () => {
  const { status, body } = await api('POST', `/characters/${characterId}/story/choice`, {
    optionId: 'observe',
  });
  assert.equal(status, 200);
  assert.equal(body.character.gold, 180); // 120 de départ + 60
  assert.equal(body.state.flags.helped_villagers, false);
  // Le nœud de combat conditionnel est sauté : on arrive au dialogue suivant.
  assert.equal(body.state.node.type, 'dialogue');
});

test('un choix déjà résolu ne peut pas être rejoué', async () => {
  const { status } = await api('POST', `/characters/${characterId}/story/choice`, { optionId: 'help' });
  assert.equal(status, 409);
});

test('le nœud de déblocage ouvre la zone', async () => {
  await api('POST', `/characters/${characterId}/story/advance`); // dialogue -> unlock
  const { body } = await api('POST', `/characters/${characterId}/story/advance`); // unlock -> boss
  assert.ok(body.character.unlockedZones.includes('verdant_hollow'));
  assert.equal(body.state.node.type, 'boss');
  assert.equal(body.state.node.isBoss, true);
  assert.equal(body.state.node.enemies[0].name, 'Roi des Ronces');
});

test('un nœud de combat refuse l’avance directe (pas de saut de boss)', async () => {
  const { status } = await api('POST', `/characters/${characterId}/story/advance`);
  assert.equal(status, 409);
});

/* ----------------------------- Combat ----------------------------- */

let battleId;

test('démarrer un combat libre dans une zone débloquée', async () => {
  const { status, body } = await api('POST', `/characters/${characterId}/battles`, {
    zoneId: 'verdant_hollow',
  });
  assert.equal(status, 201);
  assert.equal(body.battle.status, 'active');
  assert.equal(body.battle.phase, 'awaiting_input');
  assert.equal(body.battle.activeId, 'p0');
  assert.ok(body.battle.combatants.length >= 2);
  assert.ok(body.battle.order.length > 0);
  battleId = body.battleId;
});

test('une zone verrouillée est refusée', async () => {
  const { status } = await api('POST', `/characters/${characterId}/battles`, {
    zoneId: 'obsidian_spire',
  });
  assert.equal(status, 409);
});

test('deux combats simultanés sont impossibles', async () => {
  const { status } = await api('POST', `/characters/${characterId}/battles`, {
    zoneId: 'verdant_hollow',
  });
  assert.equal(status, 409);
});

test('le combat actif est récupérable après un rechargement', async () => {
  const { body } = await api('GET', `/characters/${characterId}/battles/active`);
  assert.equal(body.battleId, battleId);
  assert.equal(body.battle.status, 'active');
});

test('une compétence non apprise est refusée par l’API', async () => {
  const { status } = await api('POST', `/characters/${characterId}/battles/${battleId}/actions`, {
    type: 'skill',
    skillId: 'supernova',
    targetId: 'e0',
  });
  assert.equal(status, 403);
});

test('le combat se joue jusqu’à une issue et applique les conséquences', async () => {
  let result = null;
  for (let i = 0; i < 60; i += 1) {
    const target = result?.battle?.combatants.find((c) => c.side === 'enemy' && c.alive);
    const { status, body } = await api('POST', `/characters/${characterId}/battles/${battleId}/actions`, {
      type: 'attack',
      targetId: target?.id ?? 'e0',
    });
    assert.equal(status, 200);
    result = body;
    if (body.battle.status !== 'active') break;
  }

  assert.ok(['victory', 'defeat', 'fled'].includes(result.battle.status));
  assert.ok(result.outcome, 'une issue doit être renvoyée');

  if (result.outcome.status === 'victory') {
    assert.ok(result.outcome.xp > 0);
    assert.ok(result.character.victories >= 1);
  } else {
    assert.ok(result.character.defeats >= 1);
    assert.ok(result.character.hp > 0, 'le joueur se réveille en ville');
  }
});

test('jouer sur un combat terminé est refusé', async () => {
  const { status } = await api('POST', `/characters/${characterId}/battles/${battleId}/actions`, {
    type: 'attack',
    targetId: 'e0',
  });
  assert.equal(status, 409);
});

/* --------------------------- Progression -------------------------- */

test('la répartition de points de caractéristique est plafonnée', async () => {
  const { body: before } = await api('GET', `/characters/${characterId}`);
  const { status } = await api('POST', `/characters/${characterId}/stats`, {
    allocations: { str: before.statPoints + 99 },
  });
  assert.equal(status, 409);
});

test('apprendre une compétence sans prérequis est refusé', async () => {
  const { status, body } = await api('POST', `/characters/${characterId}/skills`, {
    skillId: 'azure_edge',
  });
  assert.equal(status, 409);
  assert.match(body.error, /Prérequis/i);
});

test('apprendre une compétence disponible consomme un point', async () => {
  const { body: before } = await api('GET', `/characters/${characterId}`);
  if (before.skillPoints < 1) return; // rien à dépenser : test non applicable
  const { status, body } = await api('POST', `/characters/${characterId}/skills`, {
    skillId: 'second_wind',
  });
  assert.equal(status, 200);
  assert.equal(body.skillPoints, before.skillPoints - 1);
  assert.ok(body.skills.known.some((s) => s.id === 'second_wind'));
});

/* ----------------------------- Boutique --------------------------- */

test('acheter puis équiper un objet met à jour les stats', async () => {
  const { body: seller } = await api('GET', `/characters/${characterId}`);
  const gold = seller.gold;

  const buy = await api('POST', `/characters/${characterId}/shop/buy`, {
    itemId: 'copper_ring',
    quantity: 1,
  });
  assert.equal(buy.status, 200);
  assert.equal(buy.body.character.gold, gold - 60);

  const ring = buy.body.character.inventory.find((row) => row.itemId === 'copper_ring');
  const equip = await api('POST', `/characters/${characterId}/inventory/equip`, {
    inventoryItemId: ring.id,
  });
  assert.equal(equip.status, 200);
  assert.equal(equip.body.equipment.accessory.id, 'copper_ring');
  assert.ok(equip.body.stats.critRate > seller.stats.critRate);
});

test('acheter sans or est refusé', async () => {
  const { status } = await api('POST', `/characters/${characterId}/shop/buy`, {
    itemId: 'chain_mail',
    quantity: 99,
  });
  assert.equal(status, 409);
});

/* --------------------------- Sauvegardes -------------------------- */

test('sauvegarder puis recharger restaure l’état exact', async () => {
  const save = await api('POST', `/players/${playerId}/saves`, {
    characterId,
    slot: 1,
    label: 'Test',
  });
  assert.equal(save.status, 201);

  const { body: snapshot } = await api('GET', `/characters/${characterId}`);

  // On dépense de l'or après la sauvegarde…
  await api('POST', `/characters/${characterId}/shop/buy`, { itemId: 'minor_potion', quantity: 1 });
  const { body: spent } = await api('GET', `/characters/${characterId}`);
  assert.notEqual(spent.gold, snapshot.gold);

  // …puis on recharge.
  const load = await api('POST', `/players/${playerId}/saves/1/load`);
  assert.equal(load.status, 200);
  assert.equal(load.body.character.gold, snapshot.gold);
  assert.equal(load.body.character.level, snapshot.level);
  assert.equal(load.body.character.inventory.length, snapshot.inventory.length);
});

test('lister les sauvegardes', async () => {
  const { body } = await api('GET', `/players/${playerId}/saves`);
  assert.equal(body.saves.length, 1);
  assert.equal(body.saves[0].slot, 1);
});

test('charger un emplacement vide renvoie 404', async () => {
  const { status } = await api('POST', `/players/${playerId}/saves/3/load`);
  assert.equal(status, 404);
});

test('une route inconnue renvoie 404 en JSON', async () => {
  const { status, body } = await api('GET', '/inexistant');
  assert.equal(status, 404);
  assert.ok(body.error);
});
