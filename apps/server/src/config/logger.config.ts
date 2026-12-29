import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';
import type { Env } from './env.schema.js';

const sensitiveFields = [
  'password',
  'oldPassword',
  'newPassword',
  'confirmPassword',
  'passwordHash',
  'token',
  'accessToken',
  'refreshToken',
  'access_token',
  'refresh_token',
  'authorization',
  'cookie',
  'secret',
  'clientSecret',
  'apiKey',
  'privateKey',
  'Authorization',
  'Cookie',
  'api_key',
  'client_secret',
  'idToken',
  'id_token',
];

const redactPaths = sensitiveFields.flatMap((field) => [
  field,
  `*.${field}`,
  `*.*.${field}`,
]);

export function createLoggerConfig(config: ConfigService<Env>): Params {
  const nodeEnv = config.getOrThrow('NODE_ENV', { infer: true });
  const logLevel = config.getOrThrow('LOG_LEVEL', { infer: true });

  const isDevelopment = nodeEnv === 'development';
  const isTest = nodeEnv === 'test';

  return {
    assignResponse: true,
    pinoHttp: {
      level: isTest ? 'silent' : logLevel,

      redact: {
        paths: redactPaths,
        censor: '[REDACTED]',
      },

      ...(isDevelopment && {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            singleLine: true,
          },
        },
      }),

      serializers: {
        req: (req) => ({
          id: req.id,
          method: req.method,
          path: req.url?.split('?')[0],
        }),
        res: (res) => ({
          statusCode: res.statusCode,
        }),
      },
    },
  };
}
