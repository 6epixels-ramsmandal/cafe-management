import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import argon2 from 'argon2';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { pool } from '../../db/client.js';
import { hashToken, getSessionUser, hasValidOrigin } from './session.js';

const COOKIE_NAME = 'cafe_session';
const SESSION_HOURS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

type Credentials = {
  username?: string;
  password?: string;
};

type EnrollmentBody = {
  username?: string;
  code?: string;
  password?: string;
};

function cookieOptions() {
  return {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: SESSION_HOURS * 60 * 60,
  };
}

function audit(
  request: FastifyRequest,
  userId: number | null,
  eventType: string,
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

async function createSession(
  userId: number,
): Promise<{ token: string }> {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);

  await pool.query(
    `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '${SESSION_HOURS} hours')`,
    [userId, tokenHash],
  );

  return { token };
}

function validPassword(password: unknown): password is string {
  return (
    typeof password === 'string' &&
    password.length >= 12 &&
    password.length <= 128
  );
}

function validCode(code: unknown): code is string {
  return (
    typeof code === 'string' &&
    /^[A-Za-z0-9_-]{20,100}$/.test(code)
  );
}

export async function authRoutes(app: FastifyInstance) {
  app.post<{ Body: EnrollmentBody }>('/api/v1/auth/enroll', async (request, reply) => {
    if (!hasValidOrigin(request)) {
      return reply.code(403).send({ error: 'INVALID_ORIGIN' });
    }

    const { username, code, password } = request.body ?? {};

    if (
      typeof username !== 'string' ||
      username.length < 1 ||
      username.length > 50 ||
      !validCode(code) ||
      !validPassword(password)
    ) {
      return reply.code(400).send({
        error: 'INVALID_INPUT',
        message: 'Check your username, enrollment code and password. Passwords must be 12–128 characters.',
      });
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const codeHash = createHash('sha256').update(code).digest('hex');
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const result = await client.query<{
        id: number;
        enrollmentCodeHash: string | null;
        isActive: boolean;
        enrollmentExpiresAt: Date | null;
        passwordResetRequired: boolean;
      }>(
        `SELECT
           id,
           enrollment_code_hash AS "enrollmentCodeHash",
           is_active AS "isActive",
           enrollment_expires_at AS "enrollmentExpiresAt",
           password_reset_required AS "passwordResetRequired"
         FROM users
         WHERE username = $1
         FOR UPDATE`,
        [username],
      );

      const user = result.rows[0];

      if (
        !user ||
        !user.isActive ||
        !user.passwordResetRequired ||
        !user.enrollmentCodeHash ||
        !user.enrollmentExpiresAt ||
        user.enrollmentExpiresAt.getTime() <= Date.now()
      ) {
        await client.query('ROLLBACK');
        return reply.code(400).send({
          error: 'ENROLLMENT_FAILED',
          message: 'The enrollment details are invalid or expired.',
        });
      }

      const storedHash = Buffer.from(user.enrollmentCodeHash, 'hex');
      const submittedHash = Buffer.from(codeHash, 'hex');

      if (
        storedHash.length !== submittedHash.length ||
        !timingSafeEqual(storedHash, submittedHash)
      ) {
        await client.query('ROLLBACK');
        return reply.code(400).send({
          error: 'ENROLLMENT_FAILED',
          message: 'The enrollment details are invalid or expired.',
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
        [passwordHash, user.id],
      );

      const token = randomBytes(32).toString('base64url');

      await client.query(
        `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + interval '${SESSION_HOURS} hours')`,
        [user.id, hashToken(token)],
      );

      await client.query(
        `INSERT INTO auth_audit_logs
          (user_id, event_type, ip_address, user_agent, details)
         VALUES ($1, 'enrollment_completed', $2, $3, '{}'::jsonb)`,
        [
          user.id,
          request.ip,
          request.headers['user-agent']?.slice(0, 500) ?? null,
        ],
      );

      await client.query('COMMIT');

      reply.setCookie(COOKIE_NAME, token, cookieOptions());

      return reply.send({
        data: {
          enrolled: true,
          message: 'Password setup completed.',
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  });

  app.post<{ Body: Credentials }>('/api/v1/auth/login', async (request, reply) => {
    if (!hasValidOrigin(request)) {
      return reply.code(403).send({ error: 'INVALID_ORIGIN' });
    }

    const { username, password } = request.body ?? {};

    if (
      typeof username !== 'string' ||
      username.length < 1 ||
      username.length > 50 ||
      typeof password !== 'string' ||
      password.length > 128
    ) {
      return reply.code(400).send({
        error: 'INVALID_INPUT',
        message: 'Enter your username and password.',
      });
    }

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const result = await client.query<{
        id: number;
        username: string;
        name: string;
        legacyRole: string;
        passwordHash: string;
        isActive: boolean;
        passwordResetRequired: boolean;
        failedLoginAttempts: number;
        lockedUntil: Date | null;
      }>(
        `SELECT
           id,
           username,
           name,
           legacy_role AS "legacyRole",
           password_hash AS "passwordHash",
           is_active AS "isActive",
           password_reset_required AS "passwordResetRequired",
           failed_login_attempts AS "failedLoginAttempts",
           locked_until AS "lockedUntil"
         FROM users
         WHERE username = $1
         FOR UPDATE`,
        [username],
      );

      const user = result.rows[0];

      if (!user || !user.isActive) {
        await client.query('ROLLBACK');
        return reply.code(401).send({
          error: 'INVALID_CREDENTIALS',
          message: 'Username or password is incorrect.',
        });
      }

      if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        await client.query('ROLLBACK');
        return reply.code(423).send({
          error: 'ACCOUNT_LOCKED',
          message: 'Too many failed attempts. Try again later.',
        });
      }

      if (user.passwordResetRequired) {
        await client.query('ROLLBACK');
        return reply.code(403).send({
          error: 'PASSWORD_SETUP_REQUIRED',
          message: 'Complete your one-time account enrollment before signing in.',
        });
      }

      const passwordMatches = await argon2.verify(
        user.passwordHash,
        password,
      );

      if (!passwordMatches) {
        const attempts = user.failedLoginAttempts + 1;
        const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;

        await client.query(
          `UPDATE users
           SET failed_login_attempts = $1,
               locked_until = CASE
                 WHEN $2 THEN now() + interval '${LOCK_MINUTES} minutes'
                 ELSE locked_until
               END
           WHERE id = $3`,
          [shouldLock ? 0 : attempts, shouldLock, user.id],
        );

        await client.query(
          `INSERT INTO auth_audit_logs
            (user_id, event_type, ip_address, user_agent, details)
           VALUES ($1, 'login_failed', $2, $3, $4)`,
          [
            user.id,
            request.ip,
            request.headers['user-agent']?.slice(0, 500) ?? null,
            JSON.stringify({ locked: shouldLock }),
          ],
        );

        await client.query('COMMIT');

        return reply.code(401).send({
          error: 'INVALID_CREDENTIALS',
          message: 'Username or password is incorrect.',
        });
      }

      const token = randomBytes(32).toString('base64url');

      await client.query(
        `UPDATE users
         SET failed_login_attempts = 0,
             locked_until = NULL
         WHERE id = $1`,
        [user.id],
      );

      await client.query(
        `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + interval '${SESSION_HOURS} hours')`,
        [user.id, hashToken(token)],
      );

      await client.query(
        `INSERT INTO auth_audit_logs
          (user_id, event_type, ip_address, user_agent, details)
         VALUES ($1, 'login_success', $2, $3, '{}'::jsonb)`,
        [
          user.id,
          request.ip,
          request.headers['user-agent']?.slice(0, 500) ?? null,
        ],
      );

      await client.query('COMMIT');

      reply.setCookie(COOKIE_NAME, token, cookieOptions());

      return reply.send({
        data: {
          user: {
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.legacyRole,
          },
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  });

  app.post('/api/v1/auth/logout', async (request, reply) => {
    if (!hasValidOrigin(request)) {
      return reply.code(403).send({ error: 'INVALID_ORIGIN' });
    }

    const token = request.cookies[COOKIE_NAME];

    if (token) {
      const user = await getSessionUser(request);

      await pool.query(
        'DELETE FROM auth_sessions WHERE token_hash = $1',
        [hashToken(token)],
      );

      if (user) {
        await audit(request, user.id, 'logout');
      }
    }

    reply.clearCookie(COOKIE_NAME, { path: '/' });

    return reply.send({ data: { loggedOut: true } });
  });

  app.get('/api/v1/auth/me', async (request, reply) => {
    const user = await getSessionUser(request);

    if (!user) {
      return reply.code(401).send({
        error: 'UNAUTHORIZED',
        message: 'Please sign in to continue.',
      });
    }

    return reply.send({
      data: {
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.legacyRole,
        },
      },
    });
  });
}
