import { envSchema } from './env.schema.js';

describe('envSchema', () => {
  describe('默认配置', () => {
    it('未提供环境变量时应该使用默认值', () => {
      const result = envSchema.parse({});

      expect(result).toEqual({
        NODE_ENV: 'development',
        HOST: '127.0.0.1',
        PORT: 3000,
        LOG_LEVEL: 'info',
      });
    });

    it('仅提供端口时其他字段应该使用默认值', () => {
      const result = envSchema.parse({
        PORT: '8080',
      });

      expect(result).toEqual({
        NODE_ENV: 'development',
        HOST: '127.0.0.1',
        PORT: 8080,
        LOG_LEVEL: 'info',
      });
    });
  });

  describe('NODE_ENV', () => {
    it.each(['development', 'production', 'test'])(
      '应该接受合法的 NODE_ENV %s',
      (env) => {
        const result = envSchema.safeParse({
          NODE_ENV: env,
        });

        expect(result.success).toBe(true);
      },
    );

    it.each(['staging', ''])('应该拒绝非法的 NODE_ENV %s', (env) => {
      const result = envSchema.safeParse({
        NODE_ENV: env,
      });

      expect(result.success).toBe(false);
    });
  });

  describe('HOST', () => {
    it.each(['0.0.0.0', '127.0.0.1', 'localhost'])(
      '应该接受合法的 HOST %s',
      (host) => {
        const result = envSchema.safeParse({
          HOST: host,
        });

        expect(result.success).toBe(true);
      },
    );

    it('应该移除 HOST 首尾空格', () => {
      const result = envSchema.parse({
        HOST: '  localhost  ',
      });

      expect(result.HOST).toBe('localhost');
    });

    it.each(['', ' '])('应该拒绝非法的 HOST %s', (host) => {
      const result = envSchema.safeParse({
        HOST: host,
      });

      expect(result.success).toBe(false);
    });
  });

  describe('PORT', () => {
    it.each(['8080', '1', '65535'])('应该接受合法的端口 %s', (port) => {
      const result = envSchema.safeParse({
        PORT: port,
      });

      expect(result.success).toBe(true);
    });

    it.each([
      ['8080', 8080],
      ['1', 1],
      ['65535', 65535],
    ] as const)('应该将端口 %s 转换为数字 %i', (input, expected) => {
      const result = envSchema.parse({
        PORT: input,
      });

      expect(result.PORT).toBe(expected);
    });

    it.each(['0', '-1', '65536', '3.14', 'abc', ''])(
      '应该拒绝非法端口 %s',
      (port) => {
        const result = envSchema.safeParse({
          PORT: port,
        });

        expect(result.success).toBe(false);
      },
    );
  });

  describe('LOG_LEVEL', () => {
    it.each(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'])(
      '应该接受合法的 LOG_LEVEL %s',
      (level) => {
        const result = envSchema.safeParse({
          LOG_LEVEL: level,
        });

        expect(result.success).toBe(true);
      },
    );

    it.each(['string', 'number', '123', '&^%'])(
      '应该拒绝非法的 LOG_LEVEL %s',
      (level) => {
        const result = envSchema.safeParse({
          LOG_LEVEL: level,
        });

        expect(result.success).toBe(false);
      },
    );

    it.each(['', ' '])('应该拒绝空的 LOG_LEVEL %s', (level) => {
      const result = envSchema.safeParse({
        LOG_LEVEL: level,
      });

      expect(result.success).toBe(false);
    });
  });
});
