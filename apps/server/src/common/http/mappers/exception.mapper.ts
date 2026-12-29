import { AppError } from '../../errors/app.error.js';
import { ErrorKind } from '../../errors/error-kind.js';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import type { ProblemDetails } from '../contracts/problem-details.js';
import { ERROR_KIND_MAPPING } from './error-kind.mapping.js';

function createProblemType(code: string): string {
  return `urn:kypen:problem:${code.toLowerCase().replaceAll('_', '-')}`;
}

function mapUnknownException(requestId: string): ProblemDetails {
  const mapping = ERROR_KIND_MAPPING[ErrorKind.INTERNAL];
  const code = CommonErrorCode.INTERNAL_ERROR;

  return {
    type: createProblemType(code),
    title: mapping.title,
    status: mapping.status,
    code,
    detail: mapping.detail,
    requestId,
  } satisfies ProblemDetails;
}

function mapAppError<TCode extends string>(
  exception: AppError<TCode>,
  requestId: string,
): ProblemDetails<TCode> {
  const mapping = ERROR_KIND_MAPPING[exception.kind];
  return {
    type: createProblemType(exception.code),
    title: mapping.title,
    status: mapping.status,
    code: exception.code,
    detail: mapping.detail,
    requestId,
  } satisfies ProblemDetails<TCode>;
}

export function mapException(
  exception: unknown,
  requestId: string,
): ProblemDetails {
  if (exception instanceof AppError) {
    return mapAppError(exception, requestId);
  }
  return mapUnknownException(requestId);
}
