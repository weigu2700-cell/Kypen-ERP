import { Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleFastifyError } from './fastify-error.handler.js';

const requestId = 'test-request-id';

function exerciseHandler(
  statusCode: number,
  sent = false,
  headersSent = false,
) {
  const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  const error = Object.assign(new Error('token=SECRET_MESSAGE'), {
    code: 'SECRET_RAW_CODE',
    statusCode,
    cause: new Error('SECRET_CAUSE'),
  });
  const reply = {
    sent,
    raw: { headersSent },
    header: vi.fn().mockReturnThis(),
    code: vi.fn().mockReturnThis(),
    type: vi.fn().mockReturnThis(),
    send: vi.fn(),
  };

  handleFastifyError(
    error,
    { id: requestId } as FastifyRequest,
    reply as unknown as FastifyReply,
  );
  return { log, reply };
}

describe('handleFastifyError 日志', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('400 正常响应，不记录 error 日志', () => {
    const { log, reply } = exerciseHandler(400);
    expect(log).not.toHaveBeenCalled();
    expect(reply.code).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledTimes(1);
  });

  it.each([
    { input: 500, status: 500, code: 'INTERNAL_ERROR' },
    { input: 503, status: 503, code: 'SERVICE_UNAVAILABLE' },
    { input: 600, status: 500, code: 'INTERNAL_ERROR' },
  ])(
    '状态码 $input 只记录一次映射后的 $status 日志并发送响应',
    ({ input, status, code }) => {
      const { log, reply } = exerciseHandler(input);
      // 严格检查全部调用参数，避免额外传入原始异常或堆栈。
      expect(log.mock.calls).toStrictEqual([
        [
          {
            event: 'http.fastify_error',
            requestId,
            status,
            code,
            msg: 'Fastify 层请求处理失败',
          },
        ],
      ]);
      expect(reply.code).toHaveBeenCalledWith(status);
      expect(reply.send).toHaveBeenCalledTimes(1);
      expect(reply.send).toHaveBeenCalledWith(
        expect.objectContaining({ status, code, requestId }),
      );
    },
  );

  it.each([
    { flag: 'reply.sent', sent: true, headersSent: false },
    { flag: 'reply.raw.headersSent', sent: false, headersSent: true },
  ])(
    '$flag 为真时不再写响应，只记录一次固定安全消息',
    ({ sent, headersSent }) => {
      const { log, reply } = exerciseHandler(500, sent, headersSent);
      expect(reply.header).not.toHaveBeenCalled();
      expect(reply.code).not.toHaveBeenCalled();
      expect(reply.type).not.toHaveBeenCalled();
      expect(reply.send).not.toHaveBeenCalled();
      expect(log.mock.calls).toStrictEqual([
        [
          {
            event: 'http.exception_after_response_started',
            requestId,
            msg: '响应开始后发生 Fastify 异常',
          },
        ],
      ]);
    },
  );
});
