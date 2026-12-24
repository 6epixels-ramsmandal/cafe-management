import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { pool } from '../../db/client.js';
import { hashToken, requireAdmin, hasValidOrigin } from '../auth/session.js';

const INVITATION_HOURS = 72;
const ROLES = ['admin', 'cashier', 'waiter'] as const;
type Role = typeof ROLES[number];

type StaffBody = {
  username?: string;
  name?: string;
  phone?: string | null;
  legacyRole?: string;
  isActive?: boolean;
};

function userIdFrom(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validUsername(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9._-]{3,50}$/.test(value.trim());
}

function validName(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= 100;
}

function validPhone(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && value.trim().length <= 20);
}

function validRole(value: unknown): value is Role {
  return typeof value === 'string' && ROLES.includes(value as Role);
}

function newInvitation() {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashToken(token) };
}

async function audit(
  client: PoolClient,
  userId: number,
  event: string,
  adminId: number,
  request: FastifyRequest,
  details: Record<string, unknown> = {},
) {
  const agent = request.headers['user-agent'];
  await client.query(
    `INSERT INTO auth_audit_logs
       (user_id, event_type, ip_address, user_agent, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      userId,
      event,
      request.ip,
      typeof agent === 'string' ? agent.slice(0, 500) : null,
      JSON.stringify({ ...details, performedBy: adminId }),
    ],
  );
}

async function issueInvitation(
  client: PoolClient,
  userId: number,
  adminId: number,
  tokenHash: string,
) {
  await client.query(
    `UPDATE user_invitations
     SET revoked_at = now()
     WHERE user_id = $1 AND used_at IS NULL AND revoked_at IS NULL`,
    [userId],
  );

  return client.query<{ id: string; expiresAt: Date }>(
    `INSERT INTO user_invitations
       (user_id, created_by, token_hash, channel, delivery_status, expires_at)
     VALUES ($1, $2, $3, 'manual', 'not_sent', now() + interval '${INVITATION_HOURS} hours')
     RETURNING id::text AS id, expires_at AS "expiresAt"`,
    [userId, adminId, tokenHash],
  );
}

export async function usersRoutes(app: FastifyInstance) {
  app.get('/api/v1/users', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const result = await pool.query(
      `SELECT id, username, name, phone,
              legacy_role AS "legacyRole",
              is_active AS "isActive",
              password_reset_required AS "passwordResetRequired",
              created_at AS "createdAt"
       FROM users ORDER BY id ASC`,
    );
    return { data: result.rows };
  });

  app.post<{ Body: StaffBody }>('/api/v1/users', async (request, reply) => {
    if (!hasValidOrigin(request)) return reply.code(403).send({ error: 'INVALID_ORIGIN' });

    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = request.body ?? {};
    if (
      !validUsername(body.username) ||
      !validName(body.name) ||
      !validRole(body.legacyRole) ||
      !validPhone(body.phone ?? null)
    ) {
      return reply.code(400).send({ error: 'INVALID_STAFF_DETAILS' });
    }

    const username = body.username.trim();
    const name = body.name.trim();
    const phone = typeof body.phone === 'string' ? body.phone.trim() || null : null;
    const { token, tokenHash } = newInvitation();

    const passwordHash = await argon2.hash(randomBytes(32).toString('hex'), {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const created = await client.query<{ id: number; username: string; name: string }>(
        `INSERT INTO users
           (username, password_hash, legacy_role, name, phone, is_active, password_reset_required)
         VALUES ($1, $2, $3, $4, $5, true, true)
         RETURNING id, username, name`,
        [username, passwordHash, body.legacyRole, name, phone],
      );
      const user = created.rows[0];

      const invitation = await issueInvitation(client, user.id, admin.id, tokenHash);
      await audit(client, user.id, 'staff_created', admin.id, request, {
        username, role: body.legacyRole, invitationId: invitation.rows[0].id,
      });

      await client.query('COMMIT');
      return reply.code(201).send({
        data: {
          ...user,
          phone,
          legacyRole: body.legacyRole,
          isActive: true,
          passwordResetRequired: true,
          invitation: {
            id: invitation.rows[0].id,
            token,
            expiresAt: invitation.rows[0].expiresAt,
          },
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return reply.code(409).send({ error: 'USERNAME_ALREADY_EXISTS' });
      }
      throw error;
    } finally {
      client.release();
    }
  });

  app.patch<{ Params: { userId: string }; Body: StaffBody }>(
    '/api/v1/users/:userId',
    async (request, reply) => {
      if (!hasValidOrigin(request)) return reply.code(403).send({ error: 'INVALID_ORIGIN' });

      const admin = await requireAdmin(request, reply);
      if (!admin) return;

      const id = userIdFrom(request.params.userId);
      if (!id) return reply.code(400).send({ error: 'INVALID_USER_ID' });

      const body = request.body ?? {};
      if (
        (body.username !== undefined && !validUsername(body.username)) ||
        (body.name !== undefined && !validName(body.name)) ||
        (body.phone !== undefined && !validPhone(body.phone)) ||
        (body.legacyRole !== undefined && !validRole(body.legacyRole)) ||
        (body.isActive !== undefined && typeof body.isActive !== 'boolean')
      ) {
        return reply.code(400).send({ error: 'INVALID_STAFF_DETAILS' });
      }
      if (!Object.keys(body).length) return reply.code(400).send({ error: 'NO_CHANGES_PROVIDED' });

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const found = await client.query<{
          legacyRole: Role;
          isActive: boolean;
        }>(
          `SELECT legacy_role AS "legacyRole", is_active AS "isActive"
           FROM users WHERE id = $1 FOR UPDATE`,
          [id],
        );
        const current = found.rows[0];
        if (!current) {
          await client.query('ROLLBACK');
          return reply.code(404).send({ error: 'USER_NOT_FOUND' });
        }

        const nextRole = body.legacyRole ?? current.legacyRole;
        const nextActive = body.isActive ?? current.isActive;

        if (current.isActive && current.legacyRole === 'admin' &&
            (!nextActive || nextRole !== 'admin')) {
          const admins = await client.query(
            `SELECT id FROM users
             WHERE legacy_role = 'admin' AND is_active = true
             FOR UPDATE`,
          );
          if (admins.rows.length <= 1) {
            await client.query('ROLLBACK');
            return reply.code(409).send({ error: 'LAST_ACTIVE_ADMIN' });
          }
        }

        const updated = await client.query(
          `UPDATE users SET
             username = COALESCE($2, username),
             name = COALESCE($3, name),
             phone = CASE WHEN $4::boolean THEN $5::varchar ELSE phone END,
             legacy_role = COALESCE($6, legacy_role),
             is_active = COALESCE($7, is_active)
           WHERE id = $1
           RETURNING id, username, name, phone,
                     legacy_role AS "legacyRole",
                     is_active AS "isActive",
                     password_reset_required AS "passwordResetRequired"`,
          [
            id,
            body.username?.trim() ?? null,
            body.name?.trim() ?? null,
            body.phone !== undefined,
            typeof body.phone === 'string' ? body.phone.trim() || null : null,
            body.legacyRole ?? null,
            body.isActive ?? null,
          ],
        );

        if (!nextActive) {
          await client.query('DELETE FROM auth_sessions WHERE user_id = $1', [id]);
        }

        await audit(client, id, 'staff_updated', admin.id, request, { changes: body });
        await client.query('COMMIT');
        return { data: updated.rows[0] };
      } catch (error) {
        await client.query('ROLLBACK');
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
          return reply.code(409).send({ error: 'USERNAME_ALREADY_EXISTS' });
        }
        throw error;
      } finally {
        client.release();
      }
    },
  );

  app.post<{ Params: { userId: string } }>(
    '/api/v1/users/:userId/reset-access',
    async (request, reply) => {
      if (!hasValidOrigin(request)) return reply.code(403).send({ error: 'INVALID_ORIGIN' });

      const admin = await requireAdmin(request, reply);
      if (!admin) return;

      const id = userIdFrom(request.params.userId);
      if (!id) return reply.code(400).send({ error: 'INVALID_USER_ID' });

      const { token, tokenHash } = newInvitation();
      const client = await pool.connect();

      try {
        await client.query('BEGIN');
        const found = await client.query<{
          username: string;
          name: string;
          isActive: boolean;
        }>(
          `SELECT username, name, is_active AS "isActive"
           FROM users WHERE id = $1 FOR UPDATE`,
          [id],
        );
        const user = found.rows[0];

        if (!user || !user.isActive) {
          await client.query('ROLLBACK');
          return reply.code(404).send({ error: 'USER_NOT_AVAILABLE' });
        }

        await client.query(
          `UPDATE users SET password_reset_required = true,
             enrollment_code_hash = NULL, enrollment_expires_at = NULL,
             failed_login_attempts = 0, locked_until = NULL
           WHERE id = $1`,
          [id],
        );
        await client.query('DELETE FROM auth_sessions WHERE user_id = $1', [id]);

        const invitation = await issueInvitation(client, id, admin.id, tokenHash);
        await audit(client, id, 'staff_access_reset', admin.id, request, {
          invitationId: invitation.rows[0].id,
        });

        await client.query('COMMIT');
        return {
          data: {
            userId: id,
            username: user.username,
            name: user.name,
            invitation: {
              id: invitation.rows[0].id,
              token,
              expiresAt: invitation.rows[0].expiresAt,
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
