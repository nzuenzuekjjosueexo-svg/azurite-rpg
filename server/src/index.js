import { createApp } from './app.js';
import { config } from './config/env.js';
import { prisma } from './db/prisma.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`\n  ⚔️  AZURITE API — http://localhost:${config.port}/api`);
  console.log(`      environnement : ${config.nodeEnv}`);
  console.log(`      client attendu sur ${config.clientOrigin}\n`);
});

async function shutdown(signal) {
  console.log(`\n[azurite] ${signal} reçu, arrêt propre…`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
