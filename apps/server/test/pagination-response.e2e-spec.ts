import { Controller, Get } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';

import { AppModule } from '../src/app.module.js';
import { PaginatedResult } from '../src/common/pagination/paginated-result.js';
import { createFastifyAdapter } from '../src/config/fastify.config.js';

// 仅提供测试数据，响应转换使用 AppModule 注册的全局拦截器。
@Controller('test-pagination')
class PaginationController {
  @Get('employees')
  employees() {
    return new PaginatedResult({
      items: [{ id: 3 }, { id: 4 }],
      page: 2,
      pageSize: 2,
      total: 105,
    });
  }

  @Get('empty')
  empty() {
    return new PaginatedResult({ items: [], page: 1, pageSize: 20, total: 0 });
  }

  @Get('plain')
  plain() {
    return { items: [1], page: 1, pageSize: 20, total: 1, totalPages: 1 };
  }
}

describe('分页响应 (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [PaginationController],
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

  async function getResponse(path: string) {
    const response = await app.inject({
      method: 'GET',
      url: '/test-pagination/' + path,
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(
      /^application\/json(?:;|$)/i,
    );
    expect(response.headers['x-request-id']).toBeDefined();
    return response.json<unknown>();
  }

  it('第二页记录只包装一次，meta.pagination 包含向上取整的总页数', async () => {
    expect(await getResponse('employees')).toStrictEqual({
      data: [{ id: 3 }, { id: 4 }],
      meta: {
        pagination: { page: 2, pageSize: 2, total: 105, totalPages: 53 },
      },
    });
  });

  it('没有记录时仍返回空数组和完整的分页信息', async () => {
    expect(await getResponse('empty')).toStrictEqual({
      data: [],
      meta: { pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 } },
    });
  });

  it('普通对象即使具有全部分页字段也只包装为 data', async () => {
    expect(await getResponse('plain')).toStrictEqual({
      data: { items: [1], page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
  });
});
