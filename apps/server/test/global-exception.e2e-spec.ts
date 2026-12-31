import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { AppService } from '../src/app.service.js';
import { AppError } from '../src/common/errors/app.error.js';
import { ErrorKind } from '../src/common/errors/error-kind.js';
import { createFastifyAdapter } from '../src/config/fastify.config.js';
import type { ProblemDetails } from '../src/common/http/contracts/problem-details.js';
import type { LightMyRequestResponse } from 'fastify';

describe('GlobalExceptionFilter (e2e)', () => {
  let app: NestFastifyApplication;

  const getHello = vi.fn<AppService['getHello']>();

  const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  function expectProblemResponse(
    response: LightMyRequestResponse,
    status: number,
  ): ProblemDetails {
    expect(response.statusCode).toBe(status);

    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json(?:;|$)/i,
    );

    const requestId = response.headers['x-request-id'];

    expect(requestId).toMatch(UUID_V4_PATTERN);

    const problem = response.json<ProblemDetails>();

    expect(problem.status).toBe(status);
    expect(problem.requestId).toBe(requestId);
    expect(problem.type).toMatch(/^urn:kypen:problem:/);
    expect(problem.title).toEqual(expect.any(String));
    expect(problem.code).toEqual(expect.any(String));

    return problem;
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AppService)
      .useValue({ getHello })
      .compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      createFastifyAdapter(),
    );

    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  beforeEach(() => {
    getHello.mockReset();
    getHello.mockReturnValue('Hello World!');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('业务异常', () => {
    it('应该将业务冲突转换为标准的 409 错误响应', async () => {
      getHello.mockImplementation(() => {
        throw new AppError({
          kind: ErrorKind.CONFLICT,
          code: 'ORDER_STATUS_CONFLICT',
          message: '内部订单状态流转校验失败',
          publicMessage: '订单状态已发生变化，请刷新后重试',
        });
      });

      const response = await app.inject({
        method: 'GET',
        url: '/',
      });

      expect(response.statusCode).toBe(409);

      expect(response.headers['content-type']).toMatch(
        /^application\/problem\+json(?:;|$)/i,
      );

      expect(response.body).not.toContain('内部订单状态流转校验失败');

      const problem = response.json<ProblemDetails>();

      expect(problem).toMatchObject({
        type: 'urn:kypen:problem:order-status-conflict',
        title: '资源冲突',
        status: 409,
        code: 'ORDER_STATUS_CONFLICT',
        detail: '订单状态已发生变化，请刷新后重试',
      });

      expect(problem.requestId).toBe(
        response.headers['x-request-id'],
      );
    });

    it.each([
      {
        kind: ErrorKind.NOT_FOUND,
        code: 'PLATFORM_USER_NOT_FOUND',
        status: 404,
      },
      {
        kind: ErrorKind.FORBIDDEN,
        code: 'MEMBER_ACCESS_DENIED',
        status: 403,
      },
      {
        kind: ErrorKind.UNAVAILABLE,
        code: 'TENANT_SERVICE_UNAVAILABLE',
        status: 503,
      },
    ] as const)(
      '应该将 $kind 映射为 HTTP $status',
      async ({ kind, code, status }) => {

        getHello.mockImplementation(() => {
          throw new AppError({
            kind,
            code,
            message: '内部订单状态流转校验失败',
            publicMessage: '订单状态已发生变化，请刷新后重试',
          });
        });

        const response = await app.inject({
          method: 'GET',
          url: '/',
        });

        const problem = expectProblemResponse(response, status);
        expect(problem.code).toBe(code);
      },
    );

  });

  describe('NestJS 原生异常', async () => {
  })
});
