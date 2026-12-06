import { prisma } from '../db/prisma.js';
import { getItem, isEquipment, SHOP_STOCK, ITEMS } from '../data/items.js';
import { sellPrice } from '../domain/formulas.js';
import { badRequest, conflict, notFound } from '../utils/HttpError.js';

/**
 * Ajoute des objets à l'inventaire d'un personnage.
 * Les consommables et matériaux s'empilent, les équipements non.
 */
export async function addItemsToCharacter(characterId, drops = []) {
  const added = [];

  for (const drop of drops) {
    const item = getItem(drop.itemId);
    if (!item) continue;
    const quantity = Math.max(1, Math.floor(drop.quantity ?? 1));

    if (item.stackable) {
      const existing = await prisma.inventoryItem.findFirst({
        where: { characterId, itemId: item.id, equippedSlot: null },
      });
      if (existing) {
        await prisma.inventoryItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + quantity },
        });
      } else {
        await prisma.inventoryItem.create({ data: { characterId, itemId: item.id, quantity } });
      }
    } else {
      for (let i = 0; i < quantity; i += 1) {
        await prisma.inventoryItem.create({ data: { characterId, itemId: item.id, quantity: 1 } });
      }
    }
    added.push({ itemId: item.id, quantity, name: item.name, icon: item.icon });
  }

  return added;
}

/** Retire `quantity` exemplaires d'un objet (par id catalogue). */
export async function consumeItem(characterId, itemId, quantity = 1) {
  const row = await prisma.inventoryItem.findFirst({
    where: { characterId, itemId, equippedSlot: null },
    orderBy: { quantity: 'desc' },
  });
  if (!row || row.quantity < quantity) throw conflict('Objet indisponible.');

  if (row.quantity === quantity) {
    await prisma.inventoryItem.delete({ where: { id: row.id } });
  } else {
    await prisma.inventoryItem.update({
      where: { id: row.id },
      data: { quantity: row.quantity - quantity },
    });
  }
  return true;
}

/** Équipe un objet d'inventaire dans son emplacement. */
export async function equipItem(characterId, inventoryItemId) {
  const character = await prisma.character.findUnique({ where: { id: characterId } });
  if (!character) throw notFound('Personnage introuvable.');

  const row = await prisma.inventoryItem.findFirst({ where: { id: inventoryItemId, characterId } });
  if (!row) throw notFound('Objet introuvable dans l’inventaire.');

  const item = getItem(row.itemId);
  if (!isEquipment(item)) throw badRequest('Cet objet ne s’équipe pas.');
  if (character.level < (item.levelReq ?? 1)) {
    throw conflict(`Niveau ${item.levelReq} requis pour ${item.name}.`);
  }

  await prisma.inventoryItem.updateMany({
    where: { characterId, equippedSlot: item.slot },
    data: { equippedSlot: null },
  });
  await prisma.inventoryItem.update({
    where: { id: row.id },
    data: { equippedSlot: item.slot },
  });
  return true;
}

/** Déséquipe l'objet occupant un emplacement. */
export async function unequipSlot(characterId, slot) {
  if (!['weapon', 'armor', 'accessory'].includes(slot)) throw badRequest('Emplacement invalide.');
  await prisma.inventoryItem.updateMany({
    where: { characterId, equippedSlot: slot },
    data: { equippedSlot: null },
  });
  return true;
}

/** Utilise un consommable hors combat (soin / PM / dissipation). */
export async function useConsumableOutOfBattle(characterId, itemId) {
  const character = await prisma.character.findUnique({ where: { id: characterId } });
  if (!character) throw notFound('Personnage introuvable.');

  const item = getItem(itemId);
  if (!item || item.kind !== 'consumable') throw badRequest('Objet non consommable.');
  if (!item.effect?.hp && !item.effect?.mp) {
    throw conflict('Cet objet n’a d’effet qu’en combat.');
  }

  await consumeItem(characterId, itemId, 1);
  return { itemId, effect: item.effect };
}

/** Achat en boutique. */
export async function buyItem(characterId, itemId, quantity = 1) {
  const character = await prisma.character.findUnique({ where: { id: characterId } });
  if (!character) throw notFound('Personnage introuvable.');

  const item = getItem(itemId);
  if (!item || !SHOP_STOCK.includes(itemId)) throw badRequest('Objet non vendu ici.');

  const qty = Math.max(1, Math.floor(quantity));
  const cost = item.price * qty;
  if (character.gold < cost) throw conflict('Or insuffisant.');

  await prisma.character.update({
    where: { id: characterId },
    data: { gold: character.gold - cost },
  });
  await addItemsToCharacter(characterId, [{ itemId, quantity: qty }]);
  return { spent: cost, gold: character.gold - cost };
}

/** Revente d'un objet d'inventaire. */
export async function sellInventoryItem(characterId, inventoryItemId, quantity = 1) {
  const row = await prisma.inventoryItem.findFirst({ where: { id: inventoryItemId, characterId } });
  if (!row) throw notFound('Objet introuvable.');
  if (row.equippedSlot) throw conflict('Déséquipez l’objet avant de le vendre.');

  const item = getItem(row.itemId);
  const qty = Math.min(Math.max(1, Math.floor(quantity)), row.quantity);
  const gain = sellPrice(item) * qty;

  if (row.quantity === qty) {
    await prisma.inventoryItem.delete({ where: { id: row.id } });
  } else {
    await prisma.inventoryItem.update({ where: { id: row.id }, data: { quantity: row.quantity - qty } });
  }

  const character = await prisma.character.update({
    where: { id: characterId },
    data: { gold: { increment: gain } },
  });
  return { gained: gain, gold: character.gold };
}

/** Contenu de la boutique, prêt pour l'affichage. */
export function getShopStock() {
  return SHOP_STOCK.map((id) => ({ ...ITEMS[id], sellPrice: sellPrice(ITEMS[id]) }));
}
