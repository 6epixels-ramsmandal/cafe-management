import { createHash } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { pool } from '../../db/client.js';

export type AuthUser = {
  id: number;
  username: string;
  name: string;
  legacyRole: string;
  isActive: boolean;
};

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function getSessionUser(
  request: FastifyRequest,
): Promise<AuthUser | null> {
  const token = request.cookies.cafe_session;

  if (!token) return null;

  const result = await pool.query<AuthUser>(
    `SELECT
       u.id,
       u.username,
       u.name,
       u.legacy_role AS "legacyRole",
       u.is_active AS "isActive"
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1
       AND s.expires_at > now()
       AND u.is_active = true
     LIMIT 1`,
    [hashToken(token)],
  );

  if (!result.rows[0]) return null;

  await pool.query(
    `UPDATE auth_sessions
     SET last_seen_at = now()
     WHERE token_hash = $1`,
    [hashToken(token)],
  );

  return result.rows[0];
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<AuthUser | null> {
  const user = await getSessionUser(request);

  if (!user) {
    await reply.code(401).send({
      error: 'UNAUTHORIZED',
      message: 'Please sign in to continue.',
    });
    return null;
  }

  return user;
}

export async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<AuthUser | null> {
  const user = await requireAuth(request, reply);

  if (!user) return null;

  if (user.legacyRole !== 'admin') {
    await reply.code(403).send({
      error: 'FORBIDDEN',
      message: 'Administrator access is required.',
    });
    return null;
  }

  return user;
}

export function hasValidOrigin(request: FastifyRequest): boolean {
  const expectedOrigin =
    process.env.WEB_ORIGIN ?? 'http://localhost:5173';

  return request.headers.origin === expectedOrigin;
}
