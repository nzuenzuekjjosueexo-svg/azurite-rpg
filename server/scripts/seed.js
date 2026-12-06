/**
 * Seed : le contenu du jeu (classes, objets, monstres, chapitres) est du code,
 * pas des lignes en base. Ce script ne crée donc qu'un joueur de démonstration
 * et vérifie l'intégrité des références croisées du contenu.
 */
import { prisma } from '../src/db/prisma.js';
import { CLASSES } from '../src/data/classes.js';
import { ITEMS } from '../src/data/items.js';
import { SKILLS } from '../src/data/skills.js';
import { MONSTERS } from '../src/data/monsters.js';
import { ZONES } from '../src/data/zones.js';
import { STORY } from '../src/data/story.js';
import { STATUSES } from '../src/data/statuses.js';

const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

/* ---------------- Vérification du contenu ---------------- */

for (const [id, cls] of Object.entries(CLASSES)) {
  check(cls.id === id, `classe ${id}: id incohérent`);
  for (const skillId of cls.startSkills) check(SKILLS[skillId], `classe ${id}: compétence inconnue ${skillId}`);
  for (const entry of cls.startItems) check(ITEMS[entry.itemId], `classe ${id}: objet inconnu ${entry.itemId}`);
}

for (const [id, skill] of Object.entries(SKILLS)) {
  check(skill.id === id, `compétence ${id}: id incohérent`);
  for (const req of skill.requires) check(SKILLS[req], `compétence ${id}: prérequis inconnu ${req}`);
  for (const effect of [...(skill.effects ?? []), ...(skill.self ?? [])]) {
    check(STATUSES[effect.status], `compétence ${id}: altération inconnue ${effect.status}`);
  }
}

for (const [id, monster] of Object.entries(MONSTERS)) {
  check(monster.id === id, `monstre ${id}: id incohérent`);
  for (const drop of monster.loot ?? []) check(ITEMS[drop.itemId], `monstre ${id}: butin inconnu ${drop.itemId}`);
  for (const move of monster.moves) {
    for (const effect of [...(move.effects ?? []), ...(move.self ?? [])]) {
      check(STATUSES[effect.status], `monstre ${id}: altération inconnue ${effect.status}`);
    }
  }
}

for (const [id, zone] of Object.entries(ZONES)) {
  for (const monsterId of zone.pool) check(MONSTERS[monsterId], `zone ${id}: monstre inconnu ${monsterId}`);
}

for (const chapter of STORY) {
  const ids = new Set();
  for (const node of chapter.nodes) {
    check(!ids.has(node.id), `chapitre ${chapter.id}: id de nœud dupliqué ${node.id}`);
    ids.add(node.id);

    if (node.type === 'battle' || node.type === 'boss') {
      for (const enemy of node.encounter.monsters) {
        check(MONSTERS[enemy.id], `chapitre ${chapter.id}/${node.id}: monstre inconnu ${enemy.id}`);
      }
      for (const drop of node.onVictory?.items ?? []) {
        check(ITEMS[drop.itemId], `chapitre ${chapter.id}/${node.id}: objet inconnu ${drop.itemId}`);
      }
    }
    if (node.type === 'choice') {
      for (const option of node.options) {
        for (const drop of option.result?.items ?? []) {
          check(ITEMS[drop.itemId], `chapitre ${chapter.id}/${node.id}: objet inconnu ${drop.itemId}`);
        }
      }
    }
    if (node.type === 'unlock') check(ZONES[node.zoneId], `chapitre ${chapter.id}/${node.id}: zone inconnue ${node.zoneId}`);
    if (node.type === 'chapter_end' && node.unlockZone) {
      check(ZONES[node.unlockZone], `chapitre ${chapter.id}/${node.id}: zone inconnue ${node.unlockZone}`);
    }
  }
  check(
    chapter.nodes[chapter.nodes.length - 1]?.type === 'chapter_end',
    `chapitre ${chapter.id}: le dernier nœud doit être de type chapter_end`,
  );
}

/* ---------------- Écriture ---------------- */

async function main() {
  if (errors.length > 0) {
    console.error('\n❌ Contenu incohérent :');
    for (const message of errors) console.error('   -', message);
    process.exitCode = 1;
    return;
  }

  const existing = await prisma.player.findFirst({ where: { name: 'Démo' } });
  const player = existing ?? (await prisma.player.create({ data: { name: 'Démo' } }));

  console.log('\n✅ Contenu vérifié');
  console.log(`   classes      : ${Object.keys(CLASSES).length}`);
  console.log(`   compétences  : ${Object.keys(SKILLS).length}`);
  console.log(`   objets       : ${Object.keys(ITEMS).length}`);
  console.log(`   monstres     : ${Object.keys(MONSTERS).length}`);
  console.log(`   zones        : ${Object.keys(ZONES).length}`);
  console.log(`   chapitres    : ${STORY.length} (${STORY.reduce((n, c) => n + c.nodes.length, 0)} nœuds)`);
  console.log(`\n   joueur de démonstration : ${player.id}\n`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
