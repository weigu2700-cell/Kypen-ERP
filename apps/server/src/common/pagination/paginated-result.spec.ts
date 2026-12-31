import { PaginatedResult } from './paginated-result.js';

describe('PaginatedResult', () => {
  const options = {
    items: [
      { id: 3, name: '张三' },
      { id: 4, name: '李四' },
    ],
    page: 2,
    pageSize: 2,
    total: 105,
  };

  it('保留当前页记录和分页参数，按总记录数计算总页数', () => {
    const result = new PaginatedResult(options);

    expect(result).toBeInstanceOf(PaginatedResult);
    expect(result.items).toEqual(options.items);
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(2);
    expect(result.total).toBe(105);
    expect(result.totalPages).toBe(53);
  });

  it('没有记录时保留第一页，返回空列表和零个总页数', () => {
    const result = new PaginatedResult({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });

    expect(result.items).toEqual([]);
    expect(result.page).toBe(1);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });

  it.each([
    { total: 1, pageSize: 20, expected: 1 },
    { total: 19, pageSize: 20, expected: 1 },
    { total: 20, pageSize: 20, expected: 1 },
    { total: 21, pageSize: 20, expected: 2 },
    { total: 40, pageSize: 20, expected: 2 },
    { total: 41, pageSize: 20, expected: 3 },
    { total: 105, pageSize: 20, expected: 6 },
    { total: 105, pageSize: 1, expected: 105 },
  ])(
    '共 $total 条，每页 $pageSize 条时应有 $expected 页',
    ({ total, pageSize, expected }) => {
      const items = Array.from(
        { length: Math.min(total, pageSize) },
        (_, i) => i,
      );
      const result = new PaginatedResult({ items, page: 1, pageSize, total });

      expect(result.totalPages).toBe(expected);
    },
  );

  const invalidCounts = [-1, 1.5, NaN, Infinity, -Infinity];

  describe.each(['page', 'pageSize'] as const)('%s 参数校验', (field) => {
    it.each([0, ...invalidCounts])('拒绝非法值 %s', (value) => {
      expect(() => new PaginatedResult({ ...options, [field]: value })).toThrow(
        RangeError,
      );
    });
  });

  it.each(invalidCounts)('拒绝非法的 total 值 %s', (total) => {
    expect(() => new PaginatedResult({ ...options, total })).toThrow(
      RangeError,
    );
  });
});
