import {
  type CallHandler,
  type ExecutionContext,
  HttpStatus,
  Injectable,
  type NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Observable, map } from 'rxjs';
import type {
  ApiResponse,
  PaginatedResponse,
} from '../contracts/api-response.js';
import { PaginatedResult } from '../../pagination/paginated-result.js';
import { SkipResponseTransform } from '../decorators/skip-response.decorator.js';
import { type FastifyReply } from 'fastify';

type WrappedResponse<T> =
  T extends PaginatedResult<infer TItem>
    ? PaginatedResponse<TItem>
    : ApiResponse<T>;

type ResponseResult<T> = T | WrappedResponse<T>;

const NO_BODY_STATUS_CODES = new Set<number>([
  HttpStatus.NO_CONTENT,
  HttpStatus.RESET_CONTENT,
  HttpStatus.NOT_MODIFIED,
]);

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
    const reply = context.switchToHttp().getResponse<FastifyReply>();

    const skipTransform = this.reflector.getAllAndOverride(
      SkipResponseTransform,
      [context.getHandler(), context.getClass()],
    );

    if (skipTransform) {
      return next.handle();
    }

    return next
      .handle()
      .pipe(
        map((result) =>
          this.shouldSkipResponseTransform(result, reply)
            ? result
            : this.transformResponse(result),
        ),
      );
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

  private shouldSkipResponseTransform(
    result: unknown,
    reply: FastifyReply,
  ): boolean {
    const isNoBody = NO_BODY_STATUS_CODES.has(reply.statusCode);
    const isStreamableFile = result instanceof StreamableFile;
    const isSent = reply.sent || reply.raw.headersSent;

    return isNoBody || isStreamableFile || isSent;
  }
}
