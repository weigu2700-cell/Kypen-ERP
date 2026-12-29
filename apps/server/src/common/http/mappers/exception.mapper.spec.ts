import { AppError } from '../../errors/app.error.js';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import { ErrorKind } from '../../errors/error-kind.js';
import { HttpException, NotFoundException } from '@nestjs/common';
import { mapException } from './exception.mapper.js';

describe('mapException', () => {
  const requestId = 'req-001';

  describe('AppError 映射', () => {
    it('应该按 ErrorKind 映射状态码和文案', () => {
      const error = new AppError({
        kind: ErrorKind.NOT_FOUND,
        code: CommonErrorCode.RESOURCE_NOT_FOUND,
        message: '资源不存在',
      });

      const problem = mapException(error, requestId);

      expect(problem.status).toBe(404);
      expect(problem.title).toBe('资源不存在');
      expect(problem.detail).toBe('请检查请求参数');
    });

    it('应该保留错误码并生成 urn:type', () => {
      const error = new AppError({
        kind: ErrorKind.UNAUTHENTICATED,
        code: CommonErrorCode.AUTHENTICATION_REQUIRED,
        message: '未登录',
      });

      const problem = mapException(error, requestId);

      expect(problem.code).toBe(CommonErrorCode.AUTHENTICATION_REQUIRED);
      expect(problem.type).toBe('urn:kypen:problem:authentication-required');
    });

    it('应该保留 requestId', () => {
      const error = new AppError({
        kind: ErrorKind.FORBIDDEN,
        code: CommonErrorCode.ACCESS_DENIED,
        message: '无权限',
      });

      const problem = mapException(error, requestId);

      expect(problem.requestId).toBe(requestId);
    });
  });

  describe('HttpException 映射', () => {
    it('应该按状态码映射为 ProblemDetails', () => {
      const exception = new NotFoundException();

      const problem = mapException(exception, requestId);

      expect(problem.status).toBe(404);
      expect(problem.code).toBe(CommonErrorCode.RESOURCE_NOT_FOUND);
      expect(problem.title).toBe('资源不存在');
      expect(problem.requestId).toBe(requestId);
    });

    it('未覆盖的状态码应该兜底为内部错误', () => {
      const exception = new HttpException('茶壶', 418);

      const problem = mapException(exception, requestId);

      expect(problem.status).toBe(418);
      expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
      expect(problem.title).toBe('内部错误');
    });

    it('错误状态码范围之外的状态码应该按内部错误处理', () => {
      const exception = new HttpException('非错误响应', 200);

      const problem = mapException(exception, requestId);

      expect(problem.status).toBe(500);
      expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
    });
  });

  describe('publicMessage 优先级', () => {
    it('提供 publicMessage 时应该优先于 kind 默认文案', () => {
      const error = new AppError({
        kind: ErrorKind.NOT_FOUND,
        code: CommonErrorCode.RESOURCE_NOT_FOUND,
        message: '资源不存在',
        publicMessage: '未找到指定用户',
      });

      const problem = mapException(error, requestId);

      expect(problem.detail).toBe('未找到指定用户');
    });
  });

  describe('未知异常兜底', () => {
    it.each([new Error('意外错误'), '字符串异常', 42, null, undefined])(
      '应该将非 AppError 异常（%s）映射为内部错误',
      (exception) => {
        const problem = mapException(exception, requestId);

        expect(problem.status).toBe(500);
        expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
        expect(problem.title).toBe('内部错误');
        expect(problem.requestId).toBe(requestId);
      },
    );
  });
});
