import { z } from 'zod';
import { mapValidationIssues } from './validation-issue.mapper.js';

describe('mapValidationIssues', () => {
  it('没有错误时返回空数组', () => {
    expect(mapValidationIssues([])).toStrictEqual([]);
  });

  it.each([
    ['invalid_type', 'INVALID_TYPE', '字段类型不正确'],
    ['too_small', 'TOO_SMALL', '字段值低于允许范围'],
    ['too_big', 'TOO_BIG', '字段值超出允许范围'],
    ['invalid_format', 'INVALID_FORMAT', '字段格式不正确'],
    ['invalid_value', 'INVALID_VALUE', '字段值不合法'],
    ['not_multiple_of', 'INVALID_MULTIPLE', '字段值不符合倍数要求'],
    ['invalid_union', 'INVALID_VALUE', '字段值不符合要求'],
    ['custom', 'INVALID_VALUE', '字段值不符合要求'],
  ])('将 %s 映射为 %s，隐藏原始消息和输入', (inputCode, code, message) => {
    const issue = {
      code: inputCode,
      message: 'SECRET_MESSAGE',
      input: 'SECRET_INPUT',
      path: ['items', { key: 0 }, 'quantity'],
    };
    expect(mapValidationIssues([issue])).toStrictEqual([
      { pointer: '/items/0/quantity', code, message },
    ]);
  });

  it.each([{}, { code: 42 }, { code: 'unknown' }, { code: 'constructor' }])(
    '缺少有效映射时安全回退到根路径 %j',
    (extra) => {
      const issue = { message: 'SECRET', ...extra };
      expect(mapValidationIssues([issue])).toStrictEqual([
        { pointer: '', code: 'INVALID_VALUE', message: '字段值不合法' },
      ]);
    },
  );

  describe('未知字段展开', () => {
    const unknownField = { code: 'UNKNOWN_FIELD', message: '包含不允许的字段' };

    it.each([
      { keys: undefined },
      { keys: [] },
      { keys: 'name' },
      { keys: [null, 42] },
    ])('keys 不可用时保留父路径 %#', ({ keys }) => {
      const issue = {
        code: 'unrecognized_keys',
        keys,
        path: ['items', 0],
        message: 'SECRET',
      };
      expect(mapValidationIssues([issue])).toStrictEqual([
        { pointer: '/items/0', ...unknownField },
      ]);
    });

    it('根对象的多个未知字段分别定位', () => {
      const issue = {
        code: 'unrecognized_keys',
        keys: ['approved', 'createdBy'],
        message: 'SECRET',
      };
      expect(mapValidationIssues([issue])).toStrictEqual([
        { pointer: '/approved', ...unknownField },
        { pointer: '/createdBy', ...unknownField },
      ]);
    });

    it('跳过非字符串，保留空字段名并正确转义，不修改原始路径', () => {
      const issue = Object.freeze({
        code: 'unrecognized_keys',
        message: 'SECRET',
        path: Object.freeze(['items', { key: 0 }]),
        keys: Object.freeze(['a/b', 42, '', '~id']),
      });
      expect(mapValidationIssues([issue])).toStrictEqual([
        { pointer: '/items/0/a~1b', ...unknownField },
        { pointer: '/items/0/', ...unknownField },
        { pointer: '/items/0/~0id', ...unknownField },
      ]);
    });

    it('对真实 Zod 错误按输入顺序展开，保留前后普通错误', () => {
      const schema = z.strictObject({ quantity: z.int().positive() });
      const result = schema.safeParse({
        quantity: 0,
        approved: true,
        createdBy: 1,
      });
      if (result.success) throw new Error('测试输入应触发校验错误');
      expect(
        mapValidationIssues([...result.error.issues, { message: 'SECRET' }]),
      ).toStrictEqual([
        {
          pointer: '/quantity',
          code: 'TOO_SMALL',
          message: '字段值低于允许范围',
        },
        { pointer: '/approved', ...unknownField },
        { pointer: '/createdBy', ...unknownField },
        { pointer: '', code: 'INVALID_VALUE', message: '字段值不合法' },
      ]);
    });
  });
});
