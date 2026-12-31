export class PaginatedResult<TItem> {
  // 仅用于类型检查，避免同形的普通对象被推断为分页实例。
  declare protected readonly paginationBrand: void;

  readonly items: TItem[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;

  constructor(result: {
    items: TItem[];
    total: number;
    page: number;
    pageSize: number;
  }) {
    if (!Number.isInteger(result.page) || result.page < 1) {
      throw new RangeError('page 必须为正整数');
    }
    if (!Number.isInteger(result.pageSize) || result.pageSize < 1) {
      throw new RangeError('pageSize 必须为正整数');
    }
    if (!Number.isInteger(result.total) || result.total < 0) {
      throw new RangeError('total 必须为非负整数');
    }

    this.items = result.items;
    this.total = result.total;
    this.page = result.page;
    this.pageSize = result.pageSize;
  }

  get totalPages(): number {
    return Math.ceil(this.total / this.pageSize);
  }
}
