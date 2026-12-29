import type { ErrorKind } from './error-kind.js';

export interface AppErrorOptions<TCode extends string = string> {
  kind: ErrorKind;
  code: TCode;
  message: string;
  publicMessage?: string;
  cause?: unknown;
}

export class AppError<TCode extends string = string> extends Error {
  readonly kind: ErrorKind;
  readonly code: TCode;
  readonly publicMessage: string | undefined;

  constructor(options: AppErrorOptions<TCode>) {
    super(options.message, {
      cause: options.cause,
    });
    this.name = new.target.name;
    this.kind = options.kind;
    this.code = options.code;
    this.publicMessage = options.publicMessage;
  }
}
