BEGIN;

CREATE TABLE public.user_invitations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_by integer REFERENCES public.users(id) ON DELETE SET NULL,
  token_hash varchar(64) NOT NULL UNIQUE,
  channel varchar(20) NOT NULL DEFAULT 'manual'
    CHECK (channel IN ('manual', 'whatsapp', 'sms', 'email')),
  delivery_status varchar(20) NOT NULL DEFAULT 'not_sent'
    CHECK (delivery_status IN ('not_sent', 'queued', 'sent', 'delivered', 'failed')),
  provider_message_id varchar(255),
  failure_reason varchar(500),
  expires_at timestamptz NOT NULL,
  delivered_at timestamptz,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX user_invitations_user_created_idx
  ON public.user_invitations(user_id, created_at DESC);

CREATE INDEX user_invitations_expiry_idx
  ON public.user_invitations(expires_at)
  WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE UNIQUE INDEX user_invitations_one_pending_per_user_idx
  ON public.user_invitations(user_id)
  WHERE used_at IS NULL AND revoked_at IS NULL;

COMMIT;
