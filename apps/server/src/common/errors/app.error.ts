import type { ValidationIssue } from '../http/contracts/problem-details.js';
import type { ErrorKind } from './error-kind.js';

export interface AppErrorOptions<TCode extends string = string> {
  kind: ErrorKind;
  code: TCode;
  message: string;
  publicMessage?: string;
  cause?: unknown;
  /**
   * 业务校验失败时的具体字段级错误。
   * kind 为 VALIDATION 时应在响应中携带（见 ValidationProblemDetails 契约）。
   */
  issues?: ValidationIssue[];
}

export class AppError<TCode extends string = string> extends Error {
  readonly kind: ErrorKind;
  readonly code: TCode;
  readonly publicMessage: string | undefined;
  readonly issues: ValidationIssue[] | undefined;

  constructor(options: AppErrorOptions<TCode>) {
    super(options.message, {
      cause: options.cause,
    });
    this.name = new.target.name;
    this.kind = options.kind;
    this.code = options.code;
    this.publicMessage = options.publicMessage;
    this.issues = options.issues;
  }
}
