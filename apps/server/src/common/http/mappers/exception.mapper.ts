import { AppError } from '../../errors/app.error.js';
import { ErrorKind } from '../../errors/error-kind.js';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import { HttpException } from '@nestjs/common';
import type { ProblemDetails } from '../contracts/problem-details.js';
import { ERROR_KIND_MAPPING } from './error-kind.mapping.js';
import { getHttpExceptionMapping } from './http-exception.mapping.js';

function createProblemType(code: string): string {
  return `urn:kypen:problem:${code.toLowerCase().replaceAll('_', '-')}`;
}

function mapUnknownException(requestId: string): ProblemDetails {
  const mapping = ERROR_KIND_MAPPING[ErrorKind.INTERNAL];
  const code: typeof CommonErrorCode.INTERNAL_ERROR =
    CommonErrorCode.INTERNAL_ERROR;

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
  const detail = exception.publicMessage ?? mapping.detail;

  const problem: ProblemDetails<TCode> = {
    type: createProblemType(exception.code),
    title: mapping.title,
    status: mapping.status,
    code: exception.code,
    detail,
    requestId,
  } satisfies ProblemDetails<TCode>;

  // 携带字段级校验错误时原样透传；
  // VALIDATION 类型未携带时合成交整体级错误，保证 VALIDATION_FAILED 契约恒成立
  if (exception.issues?.length) {
    problem.errors = exception.issues;
  } else if (exception.kind === ErrorKind.VALIDATION) {
    problem.errors = [{ pointer: '', code: exception.code, message: detail }];
  }

  return problem;
}

function mapHttpException(
  exception: HttpException,
  requestId: string,
): ProblemDetails {
  const status = exception.getStatus();

  // 非法状态码（NaN、小数、400-599 之外）一律按内部错误兜底
  if (!Number.isInteger(status) || status < 400 || status > 599) {
    return mapUnknownException(requestId);
  }

  const mapping = getHttpExceptionMapping(status);

  return {
    type: createProblemType(mapping.code),
    title: mapping.title,
    status,
    code: mapping.code,
    detail: mapping.detail,
    requestId,
  } satisfies ProblemDetails;
}

/**
 * 将异常映射为 ProblemDetails 对象
 * @param exception 异常对象
 * @param requestId 请求 ID
 */
export function mapException(
  exception: unknown,
  requestId: string,
): ProblemDetails {
  if (exception instanceof AppError) {
    if (exception.kind === ErrorKind.INTERNAL) {
      return mapUnknownException(requestId);
    }

    return mapAppError(exception, requestId);
  }

  if (exception instanceof HttpException) {
    return mapHttpException(exception, requestId);
  }

  return mapUnknownException(requestId);
}
