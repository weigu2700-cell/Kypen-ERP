import { BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { firstValueFrom, of, throwError } from 'rxjs';
import { expectTypeOf, vi } from 'vitest';
import { PaginatedResult } from '../../pagination/paginated-result.js';
import type {
  ApiResponse,
  PaginatedResponse,
} from '../contracts/api-response.js';
import { SkipResponseTransform } from '../decorators/skip-response.decorator.js';
import { ResponseInterceptor } from './response.interceptor.js';

class TestController {
  normal(this: void) {}

  @SkipResponseTransform()
  raw(this: void) {}
}

const context = new ExecutionContextHost(
  [],
  TestController,
  TestController.prototype.normal,
);
const rawContext = new ExecutionContextHost(
  [],
  TestController,
  TestController.prototype.raw,
);

function executeInterceptor<T>(value: T) {
  const interceptor = new ResponseInterceptor<T>(new Reflector());
  return firstValueFrom(
    interceptor.intercept(context, { handle: () => of(value) }),
  );
}

describe('ResponseInterceptor', () => {
  it.each([
    { value: 'Hello World!' },
    { value: 0 },
    { value: false },
    { value: null },
    { value: '' },
    { value: [1, 2] },
    { value: { id: 1 } },
    { value: { data: '业务数据', meta: { source: 'ERP' } } },
  ])('普通返回值 $value 只包装一层 data', async ({ value }) => {
    expect(await executeInterceptor(value)).toStrictEqual({ data: value });
  });

  it('与分页实例同形的普通对象仍是业务数据', async () => {
    const value = {
      items: [1],
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1,
    };
    const response = await executeInterceptor(value);
    expectTypeOf(response).toEqualTypeOf<
      typeof value | ApiResponse<typeof value>
    >();
    expect(response).toStrictEqual({ data: value });
  });

  it('将分页记录和分页元数据分别放入 data 和 meta.pagination', async () => {
    const page = new PaginatedResult({
      items: [{ id: 3 }, { id: 4 }],
      page: 2,
      pageSize: 2,
      total: 105,
    });
    const response = await executeInterceptor(page);
    expectTypeOf(response).toEqualTypeOf<
      typeof page | PaginatedResponse<{ id: number }>
    >();
    expect(response).toStrictEqual({
      data: [{ id: 3 }, { id: 4 }],
      meta: {
        pagination: { page: 2, pageSize: 2, total: 105, totalPages: 53 },
      },
    });
  });

  it('空分页保留分页信息', async () => {
    const page = new PaginatedResult({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    expect(await executeInterceptor(page)).toStrictEqual({
      data: [],
      meta: { pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 } },
    });
  });

  it('跳过包装时只调用一次 handle，直接传递原始分页实例', async () => {
    const page = new PaginatedResult({
      items: [1],
      page: 1,
      pageSize: 10,
      total: 1,
    });
    const handle = vi.fn(() => of(page));
    const interceptor = new ResponseInterceptor<typeof page>(new Reflector());
    const response = await firstValueFrom(
      interceptor.intercept(rawContext, { handle }),
    );
    expect(response).toBe(page);
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it.each([new Error('业务执行失败'), new BadRequestException()])(
    '原样传递 $name',
    async (error) => {
      const response = new ResponseInterceptor<never>(
        new Reflector(),
      ).intercept(context, {
        handle: () => throwError(() => error),
      });
      await expect(firstValueFrom(response)).rejects.toBe(error);
    },
  );
});
