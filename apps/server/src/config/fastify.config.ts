import { randomUUID } from 'node:crypto';
import { FastifyAdapter } from '@nestjs/platform-fastify';

import { handleFastifyError } from '../common/http/filters/fastify-error.handler.js';

export function createFastifyAdapter(): FastifyAdapter {
  const adapter = new FastifyAdapter({
    requestIdHeader: false,
    genReqId: () => randomUUID(),
    frameworkErrors: handleFastifyError,
  });

  const fastify = adapter.getInstance();

  fastify.addHook('onRequest', (request, reply, done) => {
    reply.header('X-Request-Id', request.id);
    done();
  });

  return adapter;
}
