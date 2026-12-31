import { BadRequestException, Controller, Get } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { SkipResponseTransform } from '../src/common/http/decorators/skip-response.decorator.js';
import { PaginatedResult } from '../src/common/pagination/paginated-result.js';
import { createFastifyAdapter } from '../src/config/fastify.config.js';

@SkipResponseTransform()
@Controller('test-callback')
class CallbackController {
  @Get()
  callback() {
    return { errcode: 0, errmsg: 'success' };
  }

  @SkipResponseTransform(false)
  @Get('records')
  records() {
    return new PaginatedResult({ items: [1], page: 1, pageSize: 10, total: 1 });
  }

  @Get('error')
  failure() {
    throw new BadRequestException('SECRET_CALLBACK');
  }
}

describe('跳过统一响应包装 (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [CallbackController],
    }).compile();
    app = fixture.createNestApplication<NestFastifyApplication>(
      createFastifyAdapter(),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('继承类级配置，保留回调协议和请求 ID', async () => {
    const response = await app.inject({ method: 'GET', url: '/test-callback' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['x-request-id']).toBeDefined();
    expect(response.json()).toStrictEqual({ errcode: 0, errmsg: 'success' });
  });

  it('方法级 false 恢复分页包装', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-callback/records',
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toStrictEqual({
      data: [1],
      meta: { pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 } },
    });
  });

  it('跳过成功包装仍由全局异常过滤器处理错误', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-callback/error',
    });
    expect(response.statusCode).toBe(400);
    expect(response.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(response.headers['x-request-id']).toBeDefined();
    expect(response.json()).toMatchObject({
      status: 400,
      code: 'INVALID_REQUEST',
      requestId: response.headers['x-request-id'],
    });
    expect(response.body).not.toContain('SECRET_CALLBACK');
  });
});
