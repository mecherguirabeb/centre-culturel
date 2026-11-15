// Doit précéder tout import de module : les @Module lisent process.env à l'évaluation des decorators.
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

// Limite relevée pour tolérer les anciennes images encore stockées en base64 dans les requêtes.
const MAX_BODY_SIZE = '25mb';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Autorise automatiquement les requêtes depuis Vercel (dosedart.vercel.app), localhost, et tout domaine
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  });

  app.useBodyParser('json', { limit: MAX_BODY_SIZE });
  app.useBodyParser('urlencoded', { limit: MAX_BODY_SIZE, extended: true });
  await app.listen(process.env.PORT ? Number(process.env.PORT) : 3000);
}
bootstrap();
