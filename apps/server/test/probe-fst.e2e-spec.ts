import { Test } from '@nestjs/testing';
import { AppModule } from './../src/app.module.js';
import { type NestFastifyApplication } from '@nestjs/platform-fastify';
import { createFastifyAdapter } from '../src/config/fastify.config.js';
import { registerFastifyErrorHandler } from '../src/common/http/filters/fastify-error.handler.js';
import { expect, it } from 'vitest';

it('probe', async () => {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleFixture.createNestApplication<NestFastifyApplication>(
    createFastifyAdapter(),
  );
  await app.init();
  // re-register AFTER init to test the override hypothesis
  registerFastifyErrorHandler(app.getHttpAdapter().getInstance());
  await app.getHttpAdapter().getInstance().ready();
  const response = await app.inject({ method: 'GET', url: '/%zz' });
  console.log('STATUS', response.statusCode);
  console.log('HEADERS', JSON.stringify(response.headers));
  console.log('BODY', response.body);
  expect(true).toBe(true);
  await app.close();
});
