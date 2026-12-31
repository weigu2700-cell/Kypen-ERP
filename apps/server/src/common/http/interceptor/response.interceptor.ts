import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Observable, map } from 'rxjs';
import type {
  ApiResponse,
  PaginatedResponse,
} from '../contracts/api-response.js';
import { PaginatedResult } from '../../pagination/paginated-result.js';
import { SkipResponseTransform } from '../decorators/skip-response.decorator.js';

type WrappedResponse<T> =
  T extends PaginatedResult<infer TItem>
    ? PaginatedResponse<TItem>
    : ApiResponse<T>;

type ResponseResult<T> = T | WrappedResponse<T>;

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ResponseResult<T>
> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ResponseResult<T>> {
    const skipTransform = this.reflector.getAllAndOverride(
      SkipResponseTransform,
      [context.getHandler(), context.getClass()],
    );

    if (skipTransform) {
      return next.handle();
    }
    return next.handle().pipe(map((result) => this.transformResponse(result)));
  }

  private transformResponse(result: T): WrappedResponse<T>;
  private transformResponse(
    result: unknown,
  ): ApiResponse<unknown> | PaginatedResponse<unknown> {
    if (!(result instanceof PaginatedResult)) {
      return { data: result };
    }

    const { items, page, pageSize, total, totalPages } = result;
    return {
      data: items,
      meta: { pagination: { page, pageSize, total, totalPages } },
    };
  }
}
