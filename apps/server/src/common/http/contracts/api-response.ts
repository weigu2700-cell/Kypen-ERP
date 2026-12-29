/**
 * 通用接口响应类型
 * @param TData 数据类型
 * @param TMeta 元信息类型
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

// 分页接口响应类型
export interface PaginatedResponse<
  TItem,
  TMeta extends PaginatedMeta = PaginatedMeta
> extends ApiResponse<TItem[], TMeta>
{
  meta: TMeta;
}


