export interface ValidationIssue {
  pointer: string;
  code: string;
  message: string;
}

/**
 * 通用问题详情类型
 */
export interface ProblemDetails<TCode extends string = string> {
  type: string;
  title: string;
  status: number;
  code: TCode;
  detail?: string;
  requestId: string;
  errors?: ValidationIssue[];
}

/**
 * 验证问题详情类型
 */
export interface ValidationProblemDetails
  extends ProblemDetails<'VALIDATION_FAILED'> {
  status: 422;
  errors: [ValidationIssue, ...ValidationIssue[]];
}
