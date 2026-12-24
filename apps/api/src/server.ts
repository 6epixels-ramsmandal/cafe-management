import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { healthRoutes } from './modules/health/routes.js';
import { menuRoutes } from './modules/menu/routes.js';
import { usersRoutes } from './modules/users/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { invitationRoutes } from './modules/invitations/routes.js';
import { bootstrapRoutes } from './modules/bootstrap/routes.js';

const app = Fastify({ logger: true });
const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? '127.0.0.1';
const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:5173';

await app.register(cors, {
  origin: webOrigin,
  credentials: true,
});

await app.register(cookie);
await app.register(healthRoutes);
await app.register(authRoutes);
await app.register(invitationRoutes);
await app.register(bootstrapRoutes);
await app.register(menuRoutes);
await app.register(usersRoutes);

app.setErrorHandler((error, _request, reply) => {
  app.log.error(error);
  return reply.code(500).send({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred.',
  });
});

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
