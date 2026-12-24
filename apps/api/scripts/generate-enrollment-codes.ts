import 'dotenv/config';
import { createHash, randomBytes } from 'node:crypto';
import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
});

const expiresInHours = 72;
const rotate = process.argv.includes('--rotate');

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function main() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query<{
      id: number;
      username: string;
      name: string;
      is_active: boolean;
      password_reset_required: boolean;
      enrollment_code_hash: string | null;
    }>(`
      SELECT
        id,
        username,
        name,
        is_active,
        password_reset_required,
        enrollment_code_hash
      FROM public.users
      ORDER BY id
      FOR UPDATE
    `);

    if (existing.rowCount !== 7) {
      throw new Error(
        `Expected 7 existing staff accounts, found ${existing.rowCount ?? 0}. No codes generated.`,
      );
    }

    if (existing.rows.some(user => !user.is_active)) {
      throw new Error(
        'An inactive account exists. Review accounts before generating enrollment codes.',
      );
    }

    if (
      !rotate &&
      existing.rows.some(user => user.enrollment_code_hash !== null)
    ) {
      throw new Error(
        'Enrollment codes already exist. Use --rotate only if you intentionally want to invalidate and replace them.',
      );
    }

    const expiresAt = new Date(
      Date.now() + expiresInHours * 60 * 60 * 1000,
    );

    const generated: Array<{
      username: string;
      name: string;
      code: string;
    }> = [];

    for (const user of existing.rows) {
      const code = randomBytes(24).toString('base64url');

      await client.query(
        `UPDATE public.users
         SET enrollment_code_hash = $1,
             enrollment_expires_at = $2,
             password_reset_required = true,
             failed_login_attempts = 0,
             locked_until = NULL
         WHERE id = $3`,
        [hashToken(code), expiresAt, user.id],
      );

      generated.push({
        username: user.username,
        name: user.name,
        code,
      });
    }

    await client.query('COMMIT');

    console.log('');
    console.log('STAFF ENROLLMENT CODES');
    console.log(`Expiry: ${expiresAt.toISOString()}`);
    console.log('Each code is single-use. Distribute privately.');
    console.log('Do not paste these codes into chat or commit them to Git.');
    console.log('');

    for (const item of generated) {
      console.log(`${item.name} (${item.username})`);
      console.log(item.code);
      console.log('');
    }
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch(error => {
    console.error('Enrollment code generation failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
