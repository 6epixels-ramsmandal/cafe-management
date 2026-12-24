import { createHash, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import type { FastifyInstance } from 'fastify';
import { pool } from '../../db/client.js';
import {
  hashToken,
  getSessionUser,
  requireAdmin,
  hasValidOrigin,
} from '../auth/session.js';

const COOKIE_NAME = 'cafe_session';
const INVITATION_HOURS = 72;
const SESSION_HOURS = 12;

type CreateBody = {
  channel?: string;
};

type TokenBody = {
  token?: string;
};

type AcceptBody = {
  token?: string;
  password?: string;
};

function validToken(token: unknown): token is string {
  return typeof token === 'string' &&
    /^[A-Za-z0-9_-]{40,60}$/.test(token);
}

function validPassword(password: unknown): password is string {
  return typeof password === 'string' &&
    password.length >= 8 &&
    password.length <= 128;
}

function audit(
  userId: number | null,
  eventType: string,
  request: { ip: string; headers: { 'user-agent'?: string } },
  details: Record<string, unknown> = {},
) {
  return pool.query(
    `INSERT INTO auth_audit_logs
      (user_id, event_type, ip_address, user_agent, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      userId,
      eventType,
      request.ip,
      request.headers['user-agent']?.slice(0, 500) ?? null,
      JSON.stringify(details),
    ],
  );
}

function cookieOptions() {
  return {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: SESSION_HOURS * 60 * 60,
  };
}

export async function invitationRoutes(app: FastifyInstance) {
  app.post<{ Params: { userId: string }; Body: CreateBody }>(
    '/api/v1/users/:userId/invitations',
    async (request, reply) => {
      if (!hasValidOrigin(request)) {
        return reply.code(403).send({ error: 'INVALID_ORIGIN' });
      }

      const admin = await requireAdmin(request, reply);
      if (!admin) return;

      const userId = Number(request.params.userId);
      if (!Number.isSafeInteger(userId) || userId < 1) {
        return reply.code(400).send({ error: 'INVALID_USER_ID' });
      }

      const channel = request.body?.channel ?? 'manual';
      if (channel !== 'manual') {
        return reply.code(400).send({
          error: 'DELIVERY_PROVIDER_NOT_CONFIGURED',
          message: 'Only manual invitation sharing is currently available.',
        });
      }

      const client = await pool.connect();
      const token = randomBytes(32).toString('base64url');
      const tokenHash = hashToken(token);

      try {
        await client.query('BEGIN');

        const userResult = await client.query<{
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
           WHERE id = $1
           FOR UPDATE`,
          [userId],
        );

        const user = userResult.rows[0];

        if (!user || !user.isActive) {
          await client.query('ROLLBACK');
          return reply.code(404).send({ error: 'USER_NOT_AVAILABLE' });
        }

        if (!user.passwordResetRequired) {
          await client.query('ROLLBACK');
          return reply.code(409).send({
            error: 'ACCOUNT_ALREADY_ENROLLED',
            message: 'This account is already enrolled. Use the account reset workflow instead.',
          });
        }

        await client.query(
          `UPDATE user_invitations
           SET revoked_at = now()
           WHERE user_id = $1
             AND used_at IS NULL
             AND revoked_at IS NULL`,
          [userId],
        );

        const invitationResult = await client.query<{ id: string; expiresAt: Date }>(
          `INSERT INTO user_invitations
             (user_id, created_by, token_hash, channel, delivery_status, expires_at)
           VALUES ($1, $2, $3, 'manual', 'not_sent',
                   now() + interval '${INVITATION_HOURS} hours')
           RETURNING id::text AS id, expires_at AS "expiresAt"`,
          [userId, admin.id, tokenHash],
        );

        await client.query(
          `INSERT INTO auth_audit_logs
             (user_id, event_type, ip_address, user_agent, details)
           VALUES ($1, 'invitation_created', $2, $3, $4)`,
          [
            userId,
            request.ip,
            request.headers['user-agent']?.slice(0, 500) ?? null,
            JSON.stringify({
              invitationId: invitationResult.rows[0].id,
              channel: 'manual',
              createdBy: admin.id,
            }),
          ],
        );

        await client.query('COMMIT');

        return reply.code(201).send({
          data: {
            invitationId: invitationResult.rows[0].id,
            username: user.username,
            name: user.name,
            token,
            expiresAt: invitationResult.rows[0].expiresAt,
            channel: 'manual',
            deliveryStatus: 'not_sent',
          },
        });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  );

  app.get<{ Params: { userId: string } }>(
    '/api/v1/users/:userId/invitations',
    async (request, reply) => {
      const admin = await requireAdmin(request, reply);
      if (!admin) return;

      const userId = Number(request.params.userId);
      if (!Number.isSafeInteger(userId) || userId < 1) {
        return reply.code(400).send({ error: 'INVALID_USER_ID' });
      }

      const result = await pool.query(
        `SELECT
           i.id::text AS id,
           i.channel,
           i.delivery_status AS "deliveryStatus",
           i.provider_message_id AS "providerMessageId",
           i.failure_reason AS "failureReason",
           i.expires_at AS "expiresAt",
           i.delivered_at AS "deliveredAt",
           i.used_at AS "usedAt",
           i.revoked_at AS "revokedAt",
           i.created_at AS "createdAt",
           creator.name AS "createdByName",
           CASE
             WHEN i.used_at IS NOT NULL THEN 'enrolled'
             WHEN i.revoked_at IS NOT NULL THEN 'revoked'
             WHEN i.expires_at <= now() THEN 'expired'
             ELSE 'pending'
           END AS status
         FROM user_invitations i
         LEFT JOIN users creator ON creator.id = i.created_by
         WHERE i.user_id = $1
         ORDER BY i.created_at DESC`,
        [userId],
      );

      return { data: result.rows };
    },
  );

  app.post<{ Params: { invitationId: string } }>(
    '/api/v1/invitations/:invitationId/revoke',
    async (request, reply) => {
      if (!hasValidOrigin(request)) {
        return reply.code(403).send({ error: 'INVALID_ORIGIN' });
      }

      const admin = await requireAdmin(request, reply);
      if (!admin) return;

      const invitationId = request.params.invitationId;
      if (!/^[0-9]+$/.test(invitationId)) {
        return reply.code(400).send({ error: 'INVALID_INVITATION_ID' });
      }

      const result = await pool.query<{ userId: number }>(
        `UPDATE user_invitations
         SET revoked_at = now()
         WHERE id = $1
           AND used_at IS NULL
           AND revoked_at IS NULL
           AND expires_at > now()
         RETURNING user_id AS "userId"`,
        [invitationId],
      );

      if (!result.rows[0]) {
        return reply.code(404).send({
          error: 'INVITATION_NOT_REVOCABLE',
          message: 'The invitation is unavailable, expired, used or already revoked.',
        });
      }

      await audit(
        result.rows[0].userId,
        'invitation_revoked',
        request,
        { invitationId, revokedBy: admin.id },
      );

      return { data: { revoked: true } };
    },
  );

  app.post<{ Body: TokenBody }>(
    '/api/v1/invitations/validate',
    async (request, reply) => {
      const { token } = request.body ?? {};

      if (!validToken(token)) {
        return reply.code(400).send({ error: 'INVALID_INVITATION' });
      }

      const result = await pool.query<{
        username: string;
        name: string;
        expiresAt: Date;
      }>(
        `SELECT u.username, u.name,
                i.expires_at AS "expiresAt"
         FROM user_invitations i
         JOIN users u ON u.id = i.user_id
         WHERE i.token_hash = $1
           AND i.used_at IS NULL
           AND i.revoked_at IS NULL
           AND i.expires_at > now()
           AND u.is_active = true
           AND u.password_reset_required = true
         LIMIT 1`,
        [hashToken(token)],
      );

      const invitation = result.rows[0];

      if (!invitation) {
        return reply.code(400).send({
          error: 'INVITATION_INVALID_OR_EXPIRED',
          message: 'This invitation is invalid, expired or already used.',
        });
      }

      return {
        data: {
          valid: true,
          username: invitation.username,
          name: invitation.name,
          expiresAt: invitation.expiresAt,
        },
      };
    },
  );

  app.post<{ Body: AcceptBody }>(
    '/api/v1/invitations/accept',
    async (request, reply) => {
      if (!hasValidOrigin(request)) {
        return reply.code(403).send({ error: 'INVALID_ORIGIN' });
      }

      const { token, password } = request.body ?? {};

      if (!validToken(token) || !validPassword(password)) {
        return reply.code(400).send({
          error: 'INVALID_INPUT',
          message: 'A valid invitation and a password of 8–128 characters are required.',
        });
      }

      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });

      const client = await pool.connect();

      try {
        await client.query('BEGIN');

        const invitationResult = await client.query<{
          id: string;
          userId: number;
          username: string;
          name: string;
        }>(
          `SELECT i.id::text AS id,
                  u.id AS "userId",
                  u.username,
                  u.name
           FROM user_invitations i
           JOIN users u ON u.id = i.user_id
           WHERE i.token_hash = $1
             AND i.used_at IS NULL
             AND i.revoked_at IS NULL
             AND i.expires_at > now()
             AND u.is_active = true
             AND u.password_reset_required = true
           FOR UPDATE OF i, u`,
          [hashToken(token)],
        );

        const invitation = invitationResult.rows[0];

        if (!invitation) {
          await client.query('ROLLBACK');
          return reply.code(400).send({
            error: 'INVITATION_INVALID_OR_EXPIRED',
            message: 'This invitation is invalid, expired or already used.',
          });
        }

        await client.query(
          `UPDATE users
           SET password_hash = $1,
               password_reset_required = false,
               enrollment_code_hash = NULL,
               enrollment_expires_at = NULL,
               failed_login_attempts = 0,
               locked_until = NULL,
               password_changed_at = now()
           WHERE id = $2`,
          [passwordHash, invitation.userId],
        );

        await client.query(
          `UPDATE user_invitations
           SET used_at = now()
           WHERE id = $1`,
          [invitation.id],
        );

        await client.query(
          `UPDATE user_invitations
           SET revoked_at = now()
           WHERE user_id = $1
             AND id <> $2
             AND used_at IS NULL
             AND revoked_at IS NULL`,
          [invitation.userId, invitation.id],
        );

        await client.query(
          `DELETE FROM auth_sessions WHERE user_id = $1`,
          [invitation.userId],
        );

        const sessionToken = randomBytes(32).toString('base64url');

        await client.query(
          `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
           VALUES ($1, $2, now() + interval '${SESSION_HOURS} hours')`,
          [invitation.userId, hashToken(sessionToken)],
        );

        await client.query(
          `INSERT INTO auth_audit_logs
             (user_id, event_type, ip_address, user_agent, details)
           VALUES ($1, 'invitation_accepted', $2, $3, $4)`,
          [
            invitation.userId,
            request.ip,
            request.headers['user-agent']?.slice(0, 500) ?? null,
            JSON.stringify({ invitationId: invitation.id }),
          ],
        );

        await client.query('COMMIT');

        reply.setCookie(COOKIE_NAME, sessionToken, cookieOptions());

        return {
          data: {
            enrolled: true,
            user: {
              id: invitation.userId,
              username: invitation.username,
              name: invitation.name,
            },
          },
        };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  );
}
