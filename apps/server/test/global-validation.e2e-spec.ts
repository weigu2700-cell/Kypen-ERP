import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { LightMyRequestResponse } from 'fastify';
import { z } from 'zod';

import { AppModule } from '../src/app.module.js';
import type {
  ProblemDetails,
  ValidationIssue,
} from '../src/common/http/contracts/problem-details.js';
import { createFastifyAdapter } from '../src/config/fastify.config.js';

// 校验由 AppModule 注册的全局管道执行，测试内不注册任何 Pipe。
const bodySchema = z.strictObject({
  name: z.string().trim().min(1),
  age: z.coerce.number().int().positive(),
});

const querySchema = z.strictObject({
  page: z.coerce.number().int().positive(),
  pageSize: z.coerce.number().int().positive(),
});

const idSchema = z.coerce.number().int().positive();

type BodyInput = z.infer<typeof bodySchema>;
type QueryInput = z.infer<typeof querySchema>;
type IdInput = z.infer<typeof idSchema>;

@Controller('test-validation')
class ValidationController {
  @Post('body')
  create(@Body({ schema: bodySchema }) body: BodyInput) {
    return body;
  }

  @Get('query')
  list(@Query({ schema: querySchema }) query: QueryInput) {
    return query;
  }

  @Get('param/:id')
  find(@Param('id', { schema: idSchema }) id: IdInput) {
    return { id };
  }
}

function expectValidationProblem(
  response: LightMyRequestResponse,
): ValidationIssue[] {
  expect(response.statusCode).toBe(422);
  expect(response.headers['content-type']).toMatch(
    /^application\/problem\+json(?:;|$)/i,
  );

  const requestId = response.headers['x-request-id'];
  expect(requestId).toBeDefined();

  const problem = response.json<ProblemDetails>();

  expect(problem.status).toBe(422);
  expect(problem.requestId).toBe(requestId);
  expect(problem).not.toHaveProperty('data');
  expect(problem.code).toBe('VALIDATION_FAILED');

  return problem.errors ?? [];
}

function expectIssue(
  errors: ValidationIssue[],
  pointer: string,
  code: string,
): void {
  expect(errors).toHaveLength(1);
  expect(errors).toContainEqual({
    pointer,
    code,
    message: expect.any(String),
  });
}

describe('全局校验管道 (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ValidationController],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      createFastifyAdapter(),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('合法 Body 会 trim 字符串并转换数字，成功响应包装为 data', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/test-validation/body',
      payload: { name: '  张三  ', age: '42' },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toStrictEqual({
      data: { name: '张三', age: 42 },
    });
  });

  it('合法 Query 会转换数字，成功响应包装为 data', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-validation/query?page=2&pageSize=10',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toStrictEqual({
      data: { page: 2, pageSize: 10 },
    });
  });

  it('合法 Param 会转换数字，成功响应包装为 data', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-validation/param/7',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toStrictEqual({ data: { id: 7 } });
  });

  it('非法 Body 返回 422 并定位到字段', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/test-validation/body',
      payload: { name: '   ', age: 1 },
    });

    expectIssue(expectValidationProblem(response), '/name', 'TOO_SMALL');
  });

  it('非法 Query 返回 422 并定位到字段', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-validation/query?page=0&pageSize=10',
    });

    expectIssue(expectValidationProblem(response), '/page', 'TOO_SMALL');
  });

  it('非法 Param 返回 422，单值校验使用空指针', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-validation/param/0',
    });

    expectIssue(expectValidationProblem(response), '', 'TOO_SMALL');
  });

  it('Body 出现未知键时返回 422 并定位到该键', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/test-validation/body',
      payload: { name: '张三', age: 30, role: 'admin' },
    });

    expectIssue(expectValidationProblem(response), '/role', 'UNKNOWN_FIELD');
    expect(response.body).not.toContain('admin');
  });
});
