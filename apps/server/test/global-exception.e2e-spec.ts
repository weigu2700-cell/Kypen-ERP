import {
  BadRequestException,
  ConflictException,
  Controller,
  HttpException,
  Post,
  ForbiddenException,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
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

// 使用真实请求体解析链路，不为生产应用增加路由。
@Controller('test-body')
class BodyController {
  @Post()
  accept() {
    return 'ok';
  }
}

describe('GlobalExceptionFilter (e2e)', () => {
  let app: NestFastifyApplication;

  const getHello = vi.fn<AppService['getHello']>();

  const UUID_V4_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

    for (const field of ['data', 'stack', 'message', 'cause']) {
      expect(problem).not.toHaveProperty(field);
    }

    return problem;
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [BodyController],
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

      const problem = expectProblemResponse(response, 409);
      expect(response.body).not.toContain('内部订单状态流转校验失败');

      expect(problem).toMatchObject({
        type: 'urn:kypen:problem:order-status-conflict',
        title: '资源冲突',
        status: 409,
        code: 'ORDER_STATUS_CONFLICT',
        detail: '订单状态已发生变化，请刷新后重试',
      });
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

  describe('NestJS 原生异常', () => {
    it.each([
      {
        name: 'BadRequestException',
        create: () => new BadRequestException(),
        status: 400,
        code: 'INVALID_REQUEST',
      },
      {
        name: 'UnauthorizedException',
        create: () => new UnauthorizedException(),
        status: 401,
        code: 'AUTHENTICATION_REQUIRED',
      },
      {
        name: 'ForbiddenException',
        create: () => new ForbiddenException(),
        status: 403,
        code: 'ACCESS_DENIED',
      },
      {
        name: 'NotFoundException',
        create: () => new NotFoundException(),
        status: 404,
        code: 'RESOURCE_NOT_FOUND',
      },
      {
        name: 'ConflictException',
        create: () => new ConflictException(),
        status: 409,
        code: 'RESOURCE_CONFLICT',
      },
      {
        name: 'PayloadTooLargeException',
        create: () => new PayloadTooLargeException(),
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
      },
      {
        name: 'ServiceUnavailableException',
        create: () => new ServiceUnavailableException(),
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
      },
    ] as const)(
      '应该将 $name 映射为 HTTP $status',
      async ({ create, status, code }) => {
        getHello.mockImplementation(() => {
          throw create();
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

  describe('未知异常与内部信息保护', () => {
    it.each([
      { name: 'Error', error: new Error('SECRET_DATABASE') },
      { name: 'TypeError', error: new TypeError('SECRET_TYPE') },
      { name: '字符串', error: 'SECRET_STRING' },
      { name: '普通对象', error: { message: 'SECRET_OBJECT' } },
      { name: 'null', error: null },
      {
        name: '内部业务异常',
        error: new AppError({
          kind: ErrorKind.INTERNAL,
          code: 'SECRET_CODE',
          message: 'SECRET_MESSAGE',
          publicMessage: 'SECRET_PUBLIC',
          cause: new Error('SECRET_CAUSE'),
        }),
      },
    ])('应该将 $name 转为安全的 500 响应', async ({ error }) => {
      getHello.mockImplementationOnce(() => {
        throw error;
      });

      const response = await app.inject({ method: 'GET', url: '/' });
      const problem = expectProblemResponse(response, 500);
      expect(problem).toStrictEqual({
        type: 'urn:kypen:problem:internal-error',
        title: '内部错误',
        status: 500,
        code: 'INTERNAL_ERROR',
        detail:
          '服务出现未预期的错误，请稍后重试；如持续失败请联系管理员并提供请求 ID',
        requestId: response.headers['x-request-id'],
      });
      expect(response.body).not.toContain('SECRET_');
    });

    it('不透传 HttpException 自定义响应中的内部字段', async () => {
      getHello.mockImplementationOnce(() => {
        throw new HttpException(
          {
            message: 'SECRET_MESSAGE',
            detail: 'SECRET_DETAIL',
            code: 'SECRET_CODE',
            debug: { query: 'SECRET_QUERY' },
          },
          400,
        );
      });
      const response = await app.inject({ method: 'GET', url: '/' });
      const problem = expectProblemResponse(response, 400);
      expect(problem.code).toBe('INVALID_REQUEST');
      expect(problem.detail).toBe('请检查请求格式');
      expect(response.body).not.toContain('SECRET_');
    });
  });

  describe('Fastify 请求体解析', () => {
    it('合法 JSON 应该进入控制器并返回成功响应', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/test-body',
        payload: { valid: true },
      });
      expect(response.statusCode).toBe(201);
      expect(response.json()).toStrictEqual({ data: 'ok' });
    });

    it.each([
      {
        name: '非法 JSON',
        contentType: 'application/json',
        payload: '{"SECRET_INVALID":',
        status: 400,
        code: 'INVALID_REQUEST',
      },
      {
        name: '不支持的媒体类型',
        contentType: 'application/x-test',
        payload: 'SECRET_MEDIA',
        status: 415,
        code: 'UNSUPPORTED_MEDIA_TYPE',
      },
      {
        name: '超过请求体大小限制',
        contentType: 'application/json',
        payload: JSON.stringify('SECRET_LARGE' + 'a'.repeat(1024 * 1024)),
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
      },
    ])(
      '应该将 $name 映射为 HTTP $status',
      async ({ contentType, payload, status, code }) => {
        const response = await app.inject({
          method: 'POST',
          url: '/test-body',
          headers: { 'content-type': contentType },
          payload,
        });
        const problem = expectProblemResponse(response, status);
        expect(problem.code).toBe(code);
        expect(response.body).not.toContain('SECRET_');
        expect(response.body).not.toContain('FST_ERR_');
      },
    );
  });
});
