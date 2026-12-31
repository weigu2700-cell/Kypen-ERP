import { HttpException, Logger } from '@nestjs/common';
import type {
  FastifyError,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from 'fastify';

import { mapException } from '../mappers/exception.mapper.js';

function normalizeStatus(error: FastifyError): number {
  const statusCode = error.statusCode;

  if (
    typeof statusCode === 'number' &&
    Number.isInteger(statusCode) &&
    statusCode >= 400 &&
    statusCode <= 599
  ) {
    return statusCode;
  }

  return 500;
}

/**
 * 注册 Fastify 层错误处理器。
 * 覆盖不经过 Nest 请求生命周期的框架级错误（如 URL 解析失败 FST_ERR_BAD_URL、
 * 请求体解析失败、内容类型不支持），统一映射为 ProblemDetails 响应，
 * 避免 Fastify 默认错误格式（code/message/error/statusCode）旁路统一契约。
 */
export function registerFastifyErrorHandler(fastify: FastifyInstance): void {
  const logger = new Logger('FastifyErrorHandler');

  fastify.setErrorHandler(
    (error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
      if (reply.sent || reply.raw.headersSent) {
        logger.error({
          event: 'http.fastify_error_after_response_started',
          requestId: request.id,
        });

        return;
      }

      const status = normalizeStatus(error);

      // Fastify 错误不是 HttpException，包装后复用统一映射；
      // message 只用于映射器内部，不会进入响应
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

      void reply
        .code(problem.status)
        .type('application/problem+json')
        .send(problem);
    },
  );
}
