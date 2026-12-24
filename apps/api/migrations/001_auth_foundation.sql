BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS password_reset_required boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS enrollment_code_hash varchar(64),
  ADD COLUMN IF NOT EXISTS enrollment_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS failed_login_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_until timestamptz,
  ADD COLUMN IF NOT EXISTS password_changed_at timestamptz;

CREATE INDEX IF NOT EXISTS users_enrollment_expiry_idx
  ON public.users (enrollment_expires_at)
  WHERE enrollment_code_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.auth_sessions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash varchar(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS auth_sessions_user_id_idx
  ON public.auth_sessions(user_id);

CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx
  ON public.auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS public.auth_audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer REFERENCES public.users(id) ON DELETE SET NULL,
  event_type varchar(60) NOT NULL,
  ip_address varchar(64),
  user_agent varchar(500),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS auth_audit_logs_user_idx
  ON public.auth_audit_logs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS auth_audit_logs_event_idx
  ON public.auth_audit_logs(event_type, created_at DESC);

COMMIT;
