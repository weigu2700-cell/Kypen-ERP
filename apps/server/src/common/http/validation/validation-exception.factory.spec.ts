import { StandardSchemaValidationPipe } from '@nestjs/common';
import { z } from 'zod';
import { AppError } from '../../errors/app.error.js';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import { ErrorKind } from '../../errors/error-kind.js';
import { mapException } from '../mappers/exception.mapper.js';
import { createValidationException } from './validation-exception.factory.js';

const REQUEST_ID = 'req-validation';

describe('createValidationException', () => {
  it('返回带 VALIDATION 分类和 VALIDATION_FAILED 错误码的 AppError', () => {
    const issues = [
      {
        code: 'too_small',
        message: 'SECRET_MESSAGE',
        input: 'SECRET_INPUT',
        path: ['quantity'],
      },
    ];
    const error = createValidationException(issues);

    expect(error).toBeInstanceOf(AppError);
    expect(error.kind).toBe(ErrorKind.VALIDATION);
    expect(error.code).toBe(CommonErrorCode.VALIDATION_FAILED);
    expect(error.issues).toStrictEqual([
      {
        pointer: '/quantity',
        code: 'TOO_SMALL',
        message: '字段值低于允许范围',
      },
    ]);
  });

  it('真实 Zod strictObject 下 too_small 与 unrecognized_keys 按原顺序映射', () => {
    const schema = z.strictObject({ quantity: z.int().positive() });
    const result = schema.safeParse({
      quantity: 0,
      approved: true,
      createdBy: 1,
    });

    if (result.success) throw new Error('测试输入应触发校验错误');
    const error = createValidationException(result.error.issues);

    expect(error.issues).toStrictEqual([
      {
        pointer: '/quantity',
        code: 'TOO_SMALL',
        message: '字段值低于允许范围',
      },
      {
        pointer: '/approved',
        code: 'UNKNOWN_FIELD',
        message: '包含不允许的字段',
      },
      {
        pointer: '/createdBy',
        code: 'UNKNOWN_FIELD',
        message: '包含不允许的字段',
      },
    ]);
  });

  it('原始 issue 的 message 和 input 不泄露到响应中', () => {
    const issues = [
      {
        code: 'too_small',
        message: 'SECRET_MESSAGE 数量必须大于 0',
        input: 'SECRET_INPUT',
        path: ['quantity'],
      },
      {
        code: 'custom',
        message: 'SECRET_MESSAGE 业务校验失败',
        input: { token: 'SECRET_INPUT' },
        path: ['remark'],
      },
    ];
    const error = createValidationException(issues);
    expect(error.message).not.toContain('SECRET_');
    const problem = mapException(error, REQUEST_ID);
    const serialized = JSON.stringify(problem);

    expect(problem.status).toBe(422);
    expect(problem.code).toBe(CommonErrorCode.VALIDATION_FAILED);
    expect(problem.errors).toStrictEqual([
      {
        pointer: '/quantity',
        code: 'TOO_SMALL',
        message: '字段值低于允许范围',
      },
      {
        pointer: '/remark',
        code: 'INVALID_VALUE',
        message: '字段值不符合要求',
      },
    ]);
    expect(serialized).not.toContain('SECRET_MESSAGE');
    expect(serialized).not.toContain('SECRET_INPUT');
    expect(serialized).toContain('字段值低于允许范围');
    expect(String(error.message)).not.toContain('SECRET_MESSAGE');
    expect(error.publicMessage ?? '').not.toContain('SECRET_MESSAGE');
  });

  it('空 issue 数组经 mapException 后 422 仅保留一个根路径整体错误', () => {
    const problem = mapException(createValidationException([]), REQUEST_ID);

    expect(problem.status).toBe(422);
    expect(problem.code).toBe(CommonErrorCode.VALIDATION_FAILED);
    expect(problem.errors).toStrictEqual([
      {
        pointer: '',
        code: CommonErrorCode.VALIDATION_FAILED,
        message: expect.any(String),
      },
    ]);
  });

  it('作为 exceptionFactory 接入实际 StandardSchemaValidationPipe 时抛出校验错误', async () => {
    const schema = z.strictObject({ quantity: z.int().positive() });
    const pipe = new StandardSchemaValidationPipe({
      exceptionFactory: createValidationException,
    });

    await expect(
      pipe.transform({ quantity: 0 }, { type: 'body', schema }),
    ).rejects.toMatchObject({
      kind: ErrorKind.VALIDATION,
      code: CommonErrorCode.VALIDATION_FAILED,
      issues: [{ pointer: '/quantity', code: 'TOO_SMALL' }],
    });
  });
});
