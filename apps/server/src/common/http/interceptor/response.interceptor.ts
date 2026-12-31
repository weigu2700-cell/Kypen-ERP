import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { type Observable, map } from 'rxjs';
import type {
  ApiResponse,
  PaginatedResponse,
} from '../contracts/api-response.js';
import { PaginatedResult } from '../../pagination/paginated-result.js';

type ResponseResult<T> =
  T extends PaginatedResult<infer TItem>
    ? PaginatedResponse<TItem>
    : ApiResponse<T>;

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ResponseResult<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ResponseResult<T>> {
    return next.handle().pipe(map((result) => this.transformResponse(result)));
  }

  private transformResponse(result: T): ResponseResult<T>;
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
