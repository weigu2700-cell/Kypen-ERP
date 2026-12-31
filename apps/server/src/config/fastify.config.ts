import { randomUUID } from 'node:crypto';
import { FastifyAdapter } from '@nestjs/platform-fastify';

import { registerFastifyErrorHandler } from '../common/http/filters/fastify-error.handler.js';

export function createFastifyAdapter(): FastifyAdapter {
  const adapter = new FastifyAdapter({
    requestIdHeader: false,
    genReqId: () => randomUUID(),
  });

  const fastify = adapter.getInstance();

  fastify.addHook('onRequest', (request, reply, done) => {
    reply.header('X-Request-Id', request.id);
    done();
  });

  registerFastifyErrorHandler(fastify);

  return adapter;
}
