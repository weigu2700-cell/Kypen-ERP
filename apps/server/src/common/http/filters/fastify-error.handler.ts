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
    logger.error(error.message, error);
    return;
  }

  reply.header('X-Request-Id', request.id);

  const status = normalizeStatus(error.statusCode);
  const problem = mapException(
    new HttpException(error.message, status),
    request.id,
  );

  reply.code(problem.status).type('application/problem+json').send(problem);
}
