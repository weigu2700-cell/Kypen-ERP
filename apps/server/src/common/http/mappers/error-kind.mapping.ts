import { HttpStatus } from '@nestjs/common';
import { ErrorKind } from '../../errors/error-kind.js';

interface ErrorKindMapping {
  readonly status: HttpStatus;
  readonly title: string;
  readonly detail: string;
}

export const ERROR_KIND_MAPPING = {
  [ErrorKind.INVALID_REQUEST]: {
    status: HttpStatus.BAD_REQUEST,
    title: '请求格式错误',
    detail: '请检查请求格式',
  },

  [ErrorKind.UNAUTHENTICATED]: {
    status: HttpStatus.UNAUTHORIZED,
    title: '身份认证失败',
    detail: '请先登录或重新进行身份认证',
  },

  [ErrorKind.FORBIDDEN]: {
    status: HttpStatus.FORBIDDEN,
    title: '访问被拒绝',
    detail: '当前账号没有执行该操作的权限',
  },

  [ErrorKind.NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    title: '资源不存在',
    detail: '请确认请求的资源是否存在或标识是否正确',
  },

  [ErrorKind.CONFLICT]: {
    status: HttpStatus.CONFLICT,
    title: '资源冲突',
    detail: '资源当前状态与请求不一致，请刷新后重试',
  },

  [ErrorKind.VALIDATION]: {
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    title: '验证失败',
    detail: '请检查提交数据的格式与内容',
  },

  [ErrorKind.RATE_LIMITED]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    title: '请求频率过高',
    detail: '请稍后再试',
  },

  [ErrorKind.UNAVAILABLE]: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    title: '服务暂不可用',
    detail: '请稍后再试',
  },

  [ErrorKind.INTERNAL]: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    title: '内部错误',
    detail:
      '服务出现未预期的错误，请稍后重试；如持续失败请联系管理员并提供请求 ID',
  },
} as const satisfies Record<ErrorKind, ErrorKindMapping>;
