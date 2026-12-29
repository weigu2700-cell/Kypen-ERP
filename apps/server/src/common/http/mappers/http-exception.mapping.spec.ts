import { CommonErrorCode } from '../../errors/common-error-code.js';
import {
  HttpErrorCode,
  getHttpExceptionMapping,
} from './http-exception.mapping.js';

describe('HTTP_EXCEPTION_MAPPING', () => {
  describe('业务错误状态码', () => {
    it('401 应该映射为需要认证', () => {
      const mapping = getHttpExceptionMapping(401);

      expect(mapping.code).toBe(CommonErrorCode.AUTHENTICATION_REQUIRED);
      expect(mapping.title).toBe('身份认证失败');
    });

    it('404 应该映射为资源不存在', () => {
      const mapping = getHttpExceptionMapping(404);

      expect(mapping.code).toBe(CommonErrorCode.RESOURCE_NOT_FOUND);
      expect(mapping.title).toBe('资源不存在');
    });

    it('429 应该映射为请求频率过高', () => {
      const mapping = getHttpExceptionMapping(429);

      expect(mapping.code).toBe(CommonErrorCode.RATE_LIMIT_EXCEEDED);
      expect(mapping.title).toBe('请求频率过高');
    });
  });

  describe('HTTP 协议层错误码', () => {
    it('413 应该映射为请求内容过大', () => {
      const mapping = getHttpExceptionMapping(413);

      expect(mapping.code).toBe(HttpErrorCode.PAYLOAD_TOO_LARGE);
      expect(mapping.title).toBe('请求内容过大');
    });

    it('405 应该映射为请求方法不支持', () => {
      const mapping = getHttpExceptionMapping(405);

      expect(mapping.code).toBe(HttpErrorCode.METHOD_NOT_ALLOWED);
    });
  });

  describe('服务不可用', () => {
    it('503 应该映射为服务暂不可用', () => {
      const mapping = getHttpExceptionMapping(503);

      expect(mapping.code).toBe(CommonErrorCode.SERVICE_UNAVAILABLE);
      expect(mapping.title).toBe('服务暂不可用');
    });
  });

  describe('未覆盖状态码兜底', () => {
    it.each([418, 428])(
      '未覆盖的客户端错误状态码 %s 应该按通用客户端错误兜底',
      (status) => {
        const mapping = getHttpExceptionMapping(status);

        expect(mapping.code).toBe(CommonErrorCode.INVALID_REQUEST);
        expect(mapping.title).toBe('请求无法处理');
      },
    );

    it.each([511, 599])(
      '未覆盖的服务端错误状态码 %s 应该按通用服务端错误兜底',
      (status) => {
        const mapping = getHttpExceptionMapping(status);

        expect(mapping.code).toBe(CommonErrorCode.SERVICE_UNAVAILABLE);
        expect(mapping.title).toBe('请求处理失败');
      },
    );

    it.each([NaN, 399, 600, 999])(
      '非法状态码 %s 应该兜底为内部错误',
      (status) => {
        const mapping = getHttpExceptionMapping(status);

        expect(mapping.code).toBe(CommonErrorCode.INTERNAL_ERROR);
        expect(mapping.title).toBe('内部错误');
      },
    );
  });

  describe('422 错误契约', () => {
    it('普通 422 不应该占用 VALIDATION_FAILED 错误码', () => {
      const mapping = getHttpExceptionMapping(422);

      expect(mapping.code).not.toBe(CommonErrorCode.VALIDATION_FAILED);
      expect(mapping.code).toBe(CommonErrorCode.INVALID_REQUEST);
    });
  });
});
