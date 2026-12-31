import { AppError, type AppErrorOptions } from './app.error.js';
import { CommonErrorCode } from './common-error-code.js';
import { ErrorKind } from './error-kind.js';

describe('AppError', () => {
  const defaultOptions = {
    kind: ErrorKind.NOT_FOUND,
    code: CommonErrorCode.RESOURCE_NOT_FOUND,
    message: '资源不存在',
  } satisfies AppErrorOptions;

  class TestAppError extends AppError {}

  describe('基础行为', () => {
    it('应该继承原生 Error', () => {
      const error = new AppError(defaultOptions);

      expect(error).toBeInstanceOf(Error);
    });

    it('应该正确初始化异常属性', () => {
      const error = new AppError({
        ...defaultOptions,
        publicMessage: '未找到指定用户',
      });

      expect(error.name).toBe('AppError');
      expect(error.kind).toBe(defaultOptions.kind);
      expect(error.code).toBe(defaultOptions.code);
      expect(error.message).toBe(defaultOptions.message);
      expect(error.publicMessage).toBe('未找到指定用户');
    });
  });

  describe('可选参数', () => {
    it('不应该使用内部消息作为默认公开消息', () => {
      const error = new AppError(defaultOptions);

      expect(error.publicMessage).toBeUndefined();
    });

    it('未提供 cause 时应该为 undefined', () => {
      const error = new AppError(defaultOptions);

      expect(error.cause).toBeUndefined();
    });

    it('未提供 issues 时应该为 undefined', () => {
      const error = new AppError(defaultOptions);

      expect(error.issues).toBeUndefined();
    });

    it('应该原样保留 issues 校验问题列表', () => {
      const issues = [
        { pointer: '/quantity', code: 'TOO_SMALL', message: '数量必须大于 0' },
      ];
      const error = new AppError({
        kind: ErrorKind.VALIDATION,
        code: CommonErrorCode.VALIDATION_FAILED,
        message: '字段校验失败',
        issues,
      });

      expect(error.issues).toEqual(issues);
    });
  });

  describe('异常链', () => {
    it('应该保留原始 Error 引用', () => {
      const cause = new Error('原始错误');
      const error = new AppError({ ...defaultOptions, cause });

      expect(error.cause).toBe(cause);
    });

    it.each([
      { cause: '原始错误' },
      { cause: 0 },
      { cause: false },
      { cause: null },
      { cause: { reason: '连接失败' } },
    ])('应该保留原始异常值 $cause', ({ cause }) => {
      const error = new AppError({
        ...defaultOptions,
        cause,
      });

      expect(error.cause).toBe(cause);
    });
  });

  describe('子类扩展', () => {
    it('应该使用子类名称并保持继承关系', () => {
      const error = new TestAppError(defaultOptions);

      expect(error.name).toBe('TestAppError');
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(TestAppError);
    });
  });
});
