import { toJsonPointer } from './to-json-pointer.js';

type ToJsonPointerCase = [
  path: Parameters<typeof toJsonPointer>[0],
  expected: string,
];

const cases: ToJsonPointerCase[] = [
  [undefined, ''],
  [[], ''],
  [['name'], '/name'],
  [['address', 'city'], '/address/city'],
  [['items', 0, 'quantity'], '/items/0/quantity'],
  [['items', 12, 'price'], '/items/12/price'],
  [['a/b'], '/a~1b'],
  [['a~b'], '/a~0b'],
  [['a~/b'], '/a~0~1b'],
  [['a/b/c'], '/a~1b~1c'],
  [['~1'], '/~01'],
  [[''], '/'],
  [['items', '', 0, ''], '/items//0/'],
  [['~~//', '~0', '~1'], '/~0~0~1~1/~00/~01'],
  [['a b', '10%', '#tag'], '/a b/10%/#tag'],
  [['员工', '姓名'], '/员工/姓名'],
  [[{ key: 'items' }, { key: 0 }], '/items/0'],
  [['items', { key: 1 }, 'price'], '/items/1/price'],
  [[{ key: 'a/b' }, 0, { key: 'x~y' }], '/a~1b/0/x~0y'],
  [[Symbol('internal')], ''],
  [['items', Symbol('internal')], ''],
  [['items', { key: Symbol('internal') }, 'price'], ''],
];

describe('toJsonPointer', () => {
  it.each(cases)('输入 %p 应返回 %p', (pathSegments, expected) => {
    expect(toJsonPointer(pathSegments)).toBe(expected);
  });

  it('转义对象形式的路径片段时保留原始 key', () => {
    const segment = Object.freeze({ key: 'a~/b' });
    const path = Object.freeze([segment, { key: 0 }]);

    expect(toJsonPointer(path)).toBe('/a~0~1b/0');
    expect(segment.key).toBe('a~/b');
  });

  it('不会修改输入数组', () => {
    const path = Object.freeze(['items', 0, 'quantity']);

    expect(toJsonPointer(path)).toBe('/items/0/quantity');
    expect(path).toEqual(['items', 0, 'quantity']);
  });
});
