import type { FastifyInstance } from 'fastify';
import { sql } from 'drizzle-orm';
import { db } from '../../db/client.js';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async (_request, reply) => {
    try {
      await db.execute(sql`select 1`);
      return { status: 'ok', service: 'cafe-api', database: 'connected' };
    } catch {
      return reply.code(503).send({ status: 'error', service: 'cafe-api', database: 'unavailable' });
    }
  });
}
