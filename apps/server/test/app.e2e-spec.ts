import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from './../src/app.module.js';
import { type NestFastifyApplication } from '@nestjs/platform-fastify';
import { createFastifyAdapter } from '../src/config/fastify.config.js';
import { expect } from 'vitest';

describe('AppController (e2e)', () => {
  let app: NestFastifyApplication;
  const UUID_V4_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      createFastifyAdapter(),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  it('GET / 应该返回统一的 JSON 成功响应', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/',
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(
      /^application\/json(?:;|$)/i,
    );
    expect(response.json()).toStrictEqual({
      data: 'Hello World!',
    });
  });

  afterEach(async () => {
    await app.close();
  });

  describe('Request ID', () => {
    it('应该在响应头中返回 Request ID', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/',
      });

      const requestId = response.headers['x-request-id'];

      expect(requestId).toMatch(UUID_V4_PATTERN);
    });

    it('不同请求具有不同 ID', async () => {
      const [first, second] = await Promise.all([
        app.inject({ method: 'GET', url: '/' }),
        app.inject({ method: 'GET', url: '/' }),
      ]);

      expect(first.headers['x-request-id']).toMatch(UUID_V4_PATTERN);
      expect(second.headers['x-request-id']).toMatch(UUID_V4_PATTERN);
      expect(first.headers['x-request-id']).not.toBe(
        second.headers['x-request-id'],
      );
    });

    it('忽略客户端指定的 ID', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/',
        headers: {
          'X-Request-Id': 'fake-id',
        },
      });

      const requestId = response.headers['x-request-id'];

      expect(requestId).toMatch(UUID_V4_PATTERN);
    });

    it('404 响应也具有 ID', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/not-found',
      });

      expect(response.statusCode).toBe(404);
      expect(response.headers['x-request-id']).toBeDefined();
    });
  });

  describe('Fastify 层错误统一', () => {
    it('非法 URL 应该返回统一的 ProblemDetails 而非 Fastify 默认错误格式', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/%zz',
      });

      expect(response.statusCode).toBe(400);
      expect(response.headers['content-type']).toContain(
        'application/problem+json',
      );
      expect(response.headers['x-request-id']).toBeDefined();

      const problem = JSON.parse(response.body) as Record<string, unknown>;

      expect(problem.code).toBe('INVALID_REQUEST');
      expect(problem.status).toBe(400);
      expect(problem.title).toBe('请求格式错误');
      expect(problem.detail).toBe('请检查请求格式');
      expect(String(problem.type)).toBe('urn:kypen:problem:invalid-request');
      expect(problem.requestId).toEqual(response.headers['x-request-id']);

      const serialized = response.body;
      expect(serialized).not.toContain('FST_ERR_BAD_URL');
      expect(serialized).not.toContain('%zz');
    });
  });
});
