import { Controller, Get, HttpCode, Res, StreamableFile } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { FastifyReply } from 'fastify';
import { AppModule } from '../src/app.module.js';
import { SkipResponseTransform } from '../src/common/http/decorators/skip-response.decorator.js';
import { createFastifyAdapter } from '../src/config/fastify.config.js';

@Controller('test-special')
class SpecialResponseController {
  @Get('empty')
  @HttpCode(204)
  empty(): void {}

  @Get('reset')
  @HttpCode(205)
  reset(): void {}

  @Get('cached')
  @HttpCode(304)
  cached(): void {}

  @Get('file')
  @SkipResponseTransform(false)
  download() {
    return new StreamableFile(Buffer.from([0, 255, 128, 65]), {
      type: 'application/octet-stream',
      disposition: 'attachment; filename="sample.bin"',
    });
  }

  @Get('manual')
  manual(@Res() reply: FastifyReply) {
    void reply.code(202).send({ accepted: true });
  }
}

describe('特殊 HTTP 响应 (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [SpecialResponseController],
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

  it.each([
    { path: 'empty', status: 204 },
    { path: 'reset', status: 205 },
    { path: 'cached', status: 304 },
  ])('HTTP $status 响应体为空', async ({ path, status }) => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-special/' + path,
    });
    expect(response.statusCode).toBe(status);
    expect(response.rawPayload).toHaveLength(0);
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('显式启用包装也不改变文件的下载头和二进制内容', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-special/file',
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('application/octet-stream');
    expect(response.headers['content-disposition']).toBe(
      'attachment; filename="sample.bin"',
    );
    expect(response.rawPayload).toEqual(Buffer.from([0, 255, 128, 65]));
  });

  it('保留 Fastify 手动发送的状态码和响应体', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/test-special/manual',
    });
    expect(response.statusCode).toBe(202);
    expect(response.json()).toStrictEqual({ accepted: true });
  });
});
