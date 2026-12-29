import { HttpStatus } from '@nestjs/common';
import { CommonErrorCode } from '../../errors/common-error-code.js';
import { ErrorKind } from '../../errors/error-kind.js';
import { ERROR_KIND_MAPPING } from './error-kind.mapping.js';

interface HttpExceptionMapping {
  readonly code: string;
  readonly title: string;
  readonly detail: string;
}

/**
 * 仅存在于 HTTP 协议层、无对应业务 ErrorKind 的错误码。
 */
export const HttpErrorCode = {
  METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
  NOT_ACCEPTABLE: 'NOT_ACCEPTABLE',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  RESOURCE_GONE: 'RESOURCE_GONE',
  PRECONDITION_FAILED: 'PRECONDITION_FAILED',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  BAD_GATEWAY: 'BAD_GATEWAY',
  GATEWAY_TIMEOUT: 'GATEWAY_TIMEOUT',
  HTTP_VERSION_NOT_SUPPORTED: 'HTTP_VERSION_NOT_SUPPORTED',
} as const;

const INTERNAL_FALLBACK: HttpExceptionMapping = {
  code: CommonErrorCode.INTERNAL_ERROR,
  title: ERROR_KIND_MAPPING[ErrorKind.INTERNAL].title,
  detail: ERROR_KIND_MAPPING[ErrorKind.INTERNAL].detail,
};

const CLIENT_ERROR_FALLBACK: HttpExceptionMapping = {
  code: CommonErrorCode.INVALID_REQUEST,
  title: '请求无法处理',
  detail: '服务当前无法处理该请求，请检查请求后重试',
};

const SERVER_ERROR_FALLBACK: HttpExceptionMapping = {
  code: CommonErrorCode.SERVICE_UNAVAILABLE,
  title: '请求处理失败',
  detail: '服务处理该请求时出现问题，请稍后再试',
};

/**
 * HTTP 状态码到错误码与展示文案的映射。
 * 覆盖 NestJS 内置 HttpException 可能抛出的状态码。
 */
export const HTTP_EXCEPTION_MAPPING: Partial<
  Record<HttpStatus, HttpExceptionMapping>
> = {
  [HttpStatus.BAD_REQUEST]: {
    code: CommonErrorCode.INVALID_REQUEST,
    title: ERROR_KIND_MAPPING[ErrorKind.INVALID_REQUEST].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.INVALID_REQUEST].detail,
  },

  [HttpStatus.UNAUTHORIZED]: {
    code: CommonErrorCode.AUTHENTICATION_REQUIRED,
    title: ERROR_KIND_MAPPING[ErrorKind.UNAUTHENTICATED].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.UNAUTHENTICATED].detail,
  },

  [HttpStatus.FORBIDDEN]: {
    code: CommonErrorCode.ACCESS_DENIED,
    title: ERROR_KIND_MAPPING[ErrorKind.FORBIDDEN].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.FORBIDDEN].detail,
  },

  [HttpStatus.NOT_FOUND]: {
    code: CommonErrorCode.RESOURCE_NOT_FOUND,
    title: ERROR_KIND_MAPPING[ErrorKind.NOT_FOUND].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.NOT_FOUND].detail,
  },

  [HttpStatus.METHOD_NOT_ALLOWED]: {
    code: HttpErrorCode.METHOD_NOT_ALLOWED,
    title: '请求方法不支持',
    detail: '请检查请求方法',
  },

  [HttpStatus.NOT_ACCEPTABLE]: {
    code: HttpErrorCode.NOT_ACCEPTABLE,
    title: '无法提供可接受的内容',
    detail: '请检查请求头中的 Accept',
  },

  [HttpStatus.REQUEST_TIMEOUT]: {
    code: HttpErrorCode.REQUEST_TIMEOUT,
    title: '请求超时',
    detail: '请求耗时过长，请重试',
  },

  [HttpStatus.CONFLICT]: {
    code: CommonErrorCode.RESOURCE_CONFLICT,
    title: ERROR_KIND_MAPPING[ErrorKind.CONFLICT].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.CONFLICT].detail,
  },

  [HttpStatus.GONE]: {
    code: HttpErrorCode.RESOURCE_GONE,
    title: '资源已失效',
    detail: '请求的资源已永久删除',
  },

  [HttpStatus.PRECONDITION_FAILED]: {
    code: HttpErrorCode.PRECONDITION_FAILED,
    title: '请求前提条件失败',
    detail: '请检查请求头中的前提条件',
  },

  [HttpStatus.PAYLOAD_TOO_LARGE]: {
    code: HttpErrorCode.PAYLOAD_TOO_LARGE,
    title: '请求内容过大',
    detail: '提交的数据超过允许的大小',
  },

  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: {
    code: HttpErrorCode.UNSUPPORTED_MEDIA_TYPE,
    title: '不支持的内容类型',
    detail: '请检查请求的 Content-Type',
  },

  [HttpStatus.UNPROCESSABLE_ENTITY]: {
    // VALIDATION_FAILED 受 ValidationProblemDetails 契约约束（必须携带 errors），
    // 普通 422 HttpException 不携带验证错误，因此不使用该错误码。
    code: CommonErrorCode.INVALID_REQUEST,
    title: ERROR_KIND_MAPPING[ErrorKind.VALIDATION].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.VALIDATION].detail,
  },

  [HttpStatus.TOO_MANY_REQUESTS]: {
    code: CommonErrorCode.RATE_LIMIT_EXCEEDED,
    title: ERROR_KIND_MAPPING[ErrorKind.RATE_LIMITED].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.RATE_LIMITED].detail,
  },

  [HttpStatus.INTERNAL_SERVER_ERROR]: INTERNAL_FALLBACK,

  [HttpStatus.NOT_IMPLEMENTED]: {
    code: HttpErrorCode.NOT_IMPLEMENTED,
    title: '功能未实现',
    detail: '该功能暂未开放',
  },

  [HttpStatus.BAD_GATEWAY]: {
    code: HttpErrorCode.BAD_GATEWAY,
    title: '上游服务异常',
    detail: '请稍后再试',
  },

  [HttpStatus.SERVICE_UNAVAILABLE]: {
    code: CommonErrorCode.SERVICE_UNAVAILABLE,
    title: ERROR_KIND_MAPPING[ErrorKind.UNAVAILABLE].title,
    detail: ERROR_KIND_MAPPING[ErrorKind.UNAVAILABLE].detail,
  },

  [HttpStatus.GATEWAY_TIMEOUT]: {
    code: HttpErrorCode.GATEWAY_TIMEOUT,
    title: '上游服务超时',
    detail: '请稍后再试',
  },

  [HttpStatus.HTTP_VERSION_NOT_SUPPORTED]: {
    code: HttpErrorCode.HTTP_VERSION_NOT_SUPPORTED,
    title: 'HTTP 版本不支持',
    detail: '请更换客户端使用的 HTTP 版本',
  },
} satisfies Partial<Record<HttpStatus, HttpExceptionMapping>>;

/**
 * 获取状态码对应的映射：
 * - 已配置的状态码返回对应映射；
 * - 未配置的 4xx/5xx 分别按客户端错误 / 服务端错误的通用文案兜底；
 * - 非整数或 400-599 范围外的状态码按内部错误兜底。
 */
export function getHttpExceptionMapping(status: number): HttpExceptionMapping {
  if (!Number.isInteger(status)) {
    return INTERNAL_FALLBACK;
  }

  const mapped = HTTP_EXCEPTION_MAPPING[status as HttpStatus];
  if (mapped) {
    return mapped;
  }

  if (status >= 400 && status < 500) {
    return CLIENT_ERROR_FALLBACK;
  }

  if (status >= 500 && status <= 599) {
    return SERVER_ERROR_FALLBACK;
  }

  return INTERNAL_FALLBACK;
}
