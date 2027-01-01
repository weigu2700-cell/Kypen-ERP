import { AppError } from '../../errors/app.error.js';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import { mapValidationIssues } from './validation-issue.mapper.js';
import { ErrorKind } from '../../errors/error-kind.js';

type SchemaIssues = Parameters<typeof mapValidationIssues>[0];

// NestJS 的 Pipe 负责抛出工厂返回的异常。
export function createValidationException(
  issues: SchemaIssues,
): AppError<typeof CommonErrorCode.VALIDATION_FAILED> {
  const fieldErrors = mapValidationIssues(issues);

  return new AppError({
    kind: ErrorKind.VALIDATION,
    code: CommonErrorCode.VALIDATION_FAILED,
    message: '请求参数校验失败',
    issues: fieldErrors,
  });
}
