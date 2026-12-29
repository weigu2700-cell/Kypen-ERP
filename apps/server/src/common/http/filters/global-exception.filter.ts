import {
  Catch,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';

import type { FastifyReply, FastifyRequest } from 'fastify';

import { mapException } from '../mappers/exception.mapper.js';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter<unknown> {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<FastifyRequest>();
    const reply = context.getResponse<FastifyReply>();
    const requestId = request.id;

    if (reply.sent || reply.raw.headersSent) {
      this.logger.error({
        event: 'http.exception_after_response_started',
        requestId,
      });

      return;
    }

    const problem = mapException(exception, requestId);

    if (problem.status >= 500) {
      this.logger.error({
        event: 'http.exception',
        requestId,
        status: problem.status,
        code: problem.code,
        msg: 'HTTP 请求处理失败',
      });
    }

    void reply
      .code(problem.status)
      .type('application/problem+json')
      .send(problem);
  }
}
