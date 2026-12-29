import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { type NestFastifyApplication } from '@nestjs/platform-fastify';
import { ConfigService } from '@nestjs/config';
import type { Env } from './config/env.schema.js';
import { Logger } from 'nestjs-pino';
import { createFastifyAdapter } from './config/fastify.config.js';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    createFastifyAdapter(),
    {
      bufferLogs: true,
    },
  );
  const config = app.get<ConfigService<Env>>(ConfigService);
  const port = config.getOrThrow('PORT', { infer: true });
  const host = config.getOrThrow('HOST', { infer: true });

  app.useLogger(app.get(Logger));
  await app.listen(port, host);
}
await bootstrap();
