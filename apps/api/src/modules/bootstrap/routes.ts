import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { pool } from '../../db/client.js';
import { hashToken, hasValidOrigin } from '../auth/session.js';

export async function bootstrapRoutes(app: FastifyInstance) {
  app.post('/api/v1/auth/bootstrap', async (request, reply) => {
    const isLocalAddress = [
      '127.0.0.1',
      '::1',
      '::ffff:127.0.0.1',
    ].includes(request.ip);

    if (process.env.NODE_ENV === 'production' || !isLocalAddress) {
      return reply.code(404).send({ error: 'NOT_FOUND' });
    }

    if (!hasValidOrigin(request)) {
      return reply.code(403).send({ error: 'INVALID_ORIGIN' });
    }

    const client = await pool.connect();
    const token = randomBytes(32).toString('base64url');

    try {
      await client.query('BEGIN');

      const primaryAdmin = await client.query<{
        id: number;
        username: string;
        name: string;
        isActive: boolean;
        passwordResetRequired: boolean;
      }>(
        `SELECT id, username, name,
                is_active AS "isActive",
                password_reset_required AS "passwordResetRequired"
         FROM users
         WHERE id = 1 AND legacy_role = 'admin'
         FOR UPDATE`,
      );

      const admin = primaryAdmin.rows[0];

      if (!admin || !admin.isActive || !admin.passwordResetRequired) {
        await client.query('ROLLBACK');
        return reply.code(409).send({
          error: 'BOOTSTRAP_UNAVAILABLE',
          message: 'The primary administrator account is unavailable or already enrolled.',
        });
      }

      const enrolledAdmin = await client.query(
        `SELECT id
         FROM users
         WHERE legacy_role = 'admin'
           AND is_active = true
           AND password_reset_required = false
         LIMIT 1`,
      );

      if (enrolledAdmin.rows.length > 0) {
        await client.query('ROLLBACK');
        return reply.code(409).send({
          error: 'ADMIN_ALREADY_ENROLLED',
          message: 'An administrator has already completed initial setup.',
        });
      }

      await client.query(
        `UPDATE user_invitations
         SET revoked_at = now()
         WHERE user_id = $1
           AND used_at IS NULL
           AND revoked_at IS NULL`,
        [admin.id],
      );

      const invitation = await client.query<{ id: string; expiresAt: Date }>(
        `INSERT INTO user_invitations
           (user_id, created_by, token_hash, channel, delivery_status, expires_at)
         VALUES ($1, NULL, $2, 'manual', 'not_sent', now() + interval '30 minutes')
         RETURNING id::text AS id, expires_at AS "expiresAt"`,
        [admin.id, hashToken(token)],
      );

      await client.query(
        `INSERT INTO auth_audit_logs
           (user_id, event_type, ip_address, user_agent, details)
         VALUES ($1, 'admin_bootstrap_invitation_created', $2, $3, $4)`,
        [
          admin.id,
          request.ip,
          request.headers['user-agent']?.slice(0, 500) ?? null,
          JSON.stringify({ invitationId: invitation.rows[0].id }),
        ],
      );

      await client.query('COMMIT');

      return reply.code(201).send({
        data: {
          token,
          username: admin.username,
          name: admin.name,
          expiresAt: invitation.rows[0].expiresAt,
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  });
}
