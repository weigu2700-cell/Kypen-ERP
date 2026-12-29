/**
 * 通用 API 成功响应
 *
 * @typeParam TData - 业务数据类型
 * @typeParam TMeta - 响应元数据类型
 */
export interface ApiResponse<TData, TMeta = never> {
  data: TData;
  meta?: TMeta;
}

/**
 * 分页元信息
 */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedMeta {
  pagination: PaginationMeta;
}

/**
 * 分页响应
 *
 * @typeParam TItem - 业务数据类型
 * @typeParam TMeta - 响应元数据类型
 */
export interface PaginatedResponse<
  TItem,
  TMeta extends PaginatedMeta = PaginatedMeta,
> extends ApiResponse<TItem[], TMeta> {
  meta: TMeta;
}
