import { HttpException, Logger } from '@nestjs/common';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

import { mapException } from '../mappers/exception.mapper.js';

const logger = new Logger('FastifyErrorHandler');

function normalizeStatus(status: unknown): number {
  if (
    typeof status === 'number' &&
    Number.isInteger(status) &&
    status >= 400 &&
    status <= 599
  ) {
    return status;
  }

  return 500;
}

export function handleFastifyError(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  if (reply.sent || reply.raw.headersSent) {
    logger.error({
      event: 'http.exception_after_response_started',
      requestId: request.id,
      msg: '响应开始后发生 Fastify 异常',
    });
    return;
  }

  reply.header('X-Request-Id', request.id);

  const status = normalizeStatus(error.statusCode);
  const problem = mapException(
    new HttpException(error.message, status),
    request.id,
  );
  if (problem.status >= 500) {
    logger.error({
      event: 'http.fastify_error',
      requestId: request.id,
      status: problem.status,
      code: problem.code,
      msg: 'Fastify 层请求处理失败',
    });
  }
  reply.code(problem.status).type('application/problem+json').send(problem);
}
