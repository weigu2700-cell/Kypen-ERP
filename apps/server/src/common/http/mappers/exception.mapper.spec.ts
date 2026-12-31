import { AppError } from '../../errors/app.error.js';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import { ErrorKind } from '../../errors/error-kind.js';
import { HttpException, NotFoundException } from '@nestjs/common';
import { mapException } from './exception.mapper.js';

/**
 * ProblemDetails 的固定字段集，用于断言响应不携带任何额外字段。
 */
const PROBLEM_DETAIL_KEYS = [
  'code',
  'detail',
  'requestId',
  'status',
  'title',
  'type',
].sort();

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
      expect(problem.detail).toBe('请确认请求的资源是否存在或标识是否正确');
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

    it('未覆盖的客户端错误状态码应该保留状态码并按通用文案兜底', () => {
      const exception = new HttpException('茶壶', 418);

      const problem = mapException(exception, requestId);

      expect(problem.status).toBe(418);
      expect(problem.code).toBe(CommonErrorCode.INVALID_REQUEST);
      expect(problem.title).toBe('请求无法处理');
    });

    it('错误状态码范围之外的状态码应该按内部错误处理', () => {
      const exception = new HttpException('非错误响应', 200);

      const problem = mapException(exception, requestId);

      expect(problem.status).toBe(500);
      expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
    });

    it.each([399, 600, Number.NaN, 400.5])(
      '非法状态码 %s 应该兜底为内部错误',
      (status) => {
        const exception = new HttpException('非法状态', status);

        const problem = mapException(exception, requestId);

        expect(problem.status).toBe(500);
        expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
      },
    );

    it.each([400, 599])('边界状态码 %s 应该正常映射', (status) => {
      const exception = new HttpException('边界状态', status);

      const problem = mapException(exception, requestId);

      expect(problem.status).toBe(status);
    });
  });

  describe('安全防泄漏', () => {
    describe('未知异常（普通 Error 与非 Error 对象）', () => {
      it('普通 Error 的 message、stack、cause 不应该出现在响应中', () => {
        const cause = new Error('内部下游错误: AK=ak-xxxxxxxxxxxx');
        const error = new Error('数据库查询失败: 表 order_item 不存在', {
          cause,
        });

        const problem = mapException(error, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(500);
        expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
        expect(serialized).not.toContain('order_item');
        expect(serialized).not.toContain('ak-xxxxxxxxxxxx');
        expect(serialized).not.toContain('stack');
        expect(serialized).not.toContain('数据库查询失败');
      });

      it('非 Error 对象的内部属性不应该出现在响应中', () => {
        const exception = {
          connectionString: 'postgres://admin:secret@10.0.0.1/db',
          rows: [{ salary: 999999 }],
          password: 'p@ssw0rd',
        };

        const problem = mapException(exception, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(500);
        expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
        expect(serialized).not.toContain('secret@10.0.0.1');
        expect(serialized).not.toContain('salary');
        expect(serialized).not.toContain('p@ssw0rd');
      });
    });

    describe('内部 AppError', () => {
      it('自定义内部错误码、message、publicMessage 都不应该泄露', () => {
        const error = new AppError({
          kind: ErrorKind.INTERNAL,
          code: 'DB_POOL_EXHAUSTED' as never,
          message: '连接池耗尽: postgres://admin:secret@10.0.0.1/db',
          publicMessage: '这条消息也不应该出现',
        });

        const problem = mapException(error, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(500);
        expect(problem.title).toBe('内部错误');
        expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
        expect(serialized).not.toContain('DB_POOL_EXHAUSTED');
        expect(serialized).not.toContain('secret@10.0.0.1');
        expect(serialized).not.toContain('这条消息也不应该出现');
      });
    });

    describe('HTTP 原始对象', () => {
      it('字符串响应的原始错误消息不应该泄露', () => {
        const exception = new HttpException(
          '死锁: UPDATE order_row 行 order-7f3a 被事务 12345 占用',
          409,
        );

        const problem = mapException(exception, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(409);
        expect(problem.code).toBe(CommonErrorCode.RESOURCE_CONFLICT);
        expect(serialized).not.toContain('死锁');
        expect(serialized).not.toContain('order-7f3a');
        expect(serialized).not.toContain('12345');
        expect(serialized).not.toContain('事务');
      });

      it('对象响应的任意额外字段不应该泄露，响应只包含固定字段集', () => {
        const exception = new HttpException(
          {
            message: '业务校验失败',
            sqlState: '23505',
            internalId: 'task-9f8e7d',
            stackRows: ['at Service.execute (service.ts:88)'],
          },
          409,
        );

        const problem = mapException(exception, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(409);
        expect(Object.keys(problem).sort()).toEqual(PROBLEM_DETAIL_KEYS);
        expect(serialized).not.toContain('23505');
        expect(serialized).not.toContain('task-9f8e7d');
        expect(serialized).not.toContain('service.ts:88');
      });
    });

    describe('404 查询参数', () => {
      it('NotFoundException 消息中的原始 URL 查询参数不应该泄露', () => {
        const exception = new NotFoundException(
          '用户 /api/users?token=super-secret-token&role=admin 不存在',
        );

        const problem = mapException(exception, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(404);
        expect(problem.code).toBe(CommonErrorCode.RESOURCE_NOT_FOUND);
        expect(serialized).not.toContain('super-secret-token');
        expect(serialized).not.toContain('role=admin');
        expect(serialized).not.toContain('/api/users');
      });
    });

    describe('公开消息与内部消息隔离', () => {
      it('普通业务 AppError 应该输出 publicMessage 并隔离内部 message 与 cause', () => {
        const cause = new Error('行级锁等待超时: order_id=12345');
        const error = new AppError({
          kind: ErrorKind.CONFLICT,
          code: CommonErrorCode.RESOURCE_CONFLICT,
          message: '订单 12345 状态机流转冲突: PAID -> SHIPPED 被拒绝',
          publicMessage: '订单状态已发生变化，请刷新后重试',
          cause,
        });

        const problem = mapException(error, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.status).toBe(409);
        expect(problem.detail).toBe('订单状态已发生变化，请刷新后重试');
        expect(serialized).not.toContain('PAID -> SHIPPED');
        expect(serialized).not.toContain('order_id=12345');
        expect(serialized).not.toContain('行级锁');
      });

      it('未提供 publicMessage 时应该回退到 kind 默认文案而非内部 message', () => {
        const error = new AppError({
          kind: ErrorKind.CONFLICT,
          code: CommonErrorCode.RESOURCE_CONFLICT,
          message: '库存扣减失败: SKU-8871 数量为负',
        });

        const problem = mapException(error, requestId);

        const serialized = JSON.stringify(problem);
        expect(problem.detail).toBe('资源当前状态与请求不一致，请刷新后重试');
        expect(serialized).not.toContain('SKU-8871');
      });
    });
  });

  describe('映射器边界', () => {
    it('非校验类 AppError 未携带 issues 时响应字段集应该恒定为固定字段', () => {
      const error = new AppError({
        kind: ErrorKind.NOT_FOUND,
        code: CommonErrorCode.RESOURCE_NOT_FOUND,
        message: '内部校验细节',
        publicMessage: '提交的数据有误',
      });

      const problem = mapException(error, requestId);

      expect(Object.keys(problem).sort()).toEqual(PROBLEM_DETAIL_KEYS);
      expect('errors' in problem).toBe(false);
    });

    describe('业务校验异常携带 errors', () => {
      const issues = [
        { pointer: '/quantity', code: 'TOO_SMALL', message: '数量必须大于 0' },
        { pointer: '/dueDate', code: 'INVALID_FORMAT', message: '日期格式不正确' },
      ];

      it('VALIDATION AppError 携带 issues 时应该原样透传为 errors', () => {
        const error = new AppError({
          kind: ErrorKind.VALIDATION,
          code: CommonErrorCode.VALIDATION_FAILED,
          message: '字段校验失败',
          publicMessage: '提交的数据有误',
          issues,
        });

        const problem = mapException(error, requestId);

        expect(problem.status).toBe(422);
        expect(problem.code).toBe(CommonErrorCode.VALIDATION_FAILED);
        expect(problem.errors).toEqual(issues);
        expect(Object.keys(problem).sort()).toEqual(
          [...PROBLEM_DETAIL_KEYS, 'errors'].sort(),
        );
      });

      it('VALIDATION AppError 未携带 issues 时应该合成交整体级错误以满足契约', () => {
        const error = new AppError({
          kind: ErrorKind.VALIDATION,
          code: CommonErrorCode.VALIDATION_FAILED,
          message: '内部校验细节',
          publicMessage: '提交的数据有误',
        });

        const problem = mapException(error, requestId);

        expect(problem.status).toBe(422);
        expect(problem.errors).toEqual([
          {
            pointer: '',
            code: CommonErrorCode.VALIDATION_FAILED,
            message: '提交的数据有误',
          },
        ]);
        expect(Object.keys(problem).sort()).toEqual(
          [...PROBLEM_DETAIL_KEYS, 'errors'].sort(),
        );
      });

      it('合成的 errors 不应该泄露内部 message', () => {
        const error = new AppError({
          kind: ErrorKind.VALIDATION,
          code: CommonErrorCode.VALIDATION_FAILED,
          message: 'SKU-8871 库存行锁校验失败: postgres://admin:secret@10.0.0.1/db',
        });

        const serialized = JSON.stringify(mapException(error, requestId));

        expect(serialized).not.toContain('SKU-8871');
        expect(serialized).not.toContain('secret@10.0.0.1');
        expect(serialized).toContain('请检查提交数据的格式与内容');
      });
    });

    it('响应字段集应该恒定为 ProblemDetails 固定字段（未知异常路径）', () => {
      const problem = mapException(Symbol('symbol 异常'), requestId);

      expect(Object.keys(problem).sort()).toEqual(PROBLEM_DETAIL_KEYS);
    });

    it('错误码中的下划线应该在 type URN 中转换为连字符', () => {
      const error = new AppError({
        kind: ErrorKind.RATE_LIMITED,
        code: CommonErrorCode.RATE_LIMIT_EXCEEDED,
        message: '限流',
      });

      const problem = mapException(error, requestId);

      expect(problem.type).toBe('urn:kypen:problem:rate-limit-exceeded');
    });

    it.each([new Error('意外错误'), '字符串异常', 42, null, undefined, {}, []])(
      '未知异常（%j）应该映射为内部错误',
      (exception) => {
        const problem = mapException(exception, requestId);

        expect(problem.status).toBe(500);
        expect(problem.code).toBe(CommonErrorCode.INTERNAL_ERROR);
        expect(problem.title).toBe('内部错误');
        expect(problem.requestId).toBe(requestId);
      },
    );

    it('空字符串 requestId 应该原样透传', () => {
      const error = new AppError({
        kind: ErrorKind.NOT_FOUND,
        code: CommonErrorCode.RESOURCE_NOT_FOUND,
        message: '资源不存在',
      });

      const problem = mapException(error, '');

      expect(problem.requestId).toBe('');
    });

    it('含特殊字符的 requestId 应该原样透传', () => {
      const specialRequestId = 'req=="x&<script>alert(1)</script>';

      const problem = mapException(new Error('内部错误'), specialRequestId);

      expect(problem.requestId).toBe(specialRequestId);
    });
  });
});
