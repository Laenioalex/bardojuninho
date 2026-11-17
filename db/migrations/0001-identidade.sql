BEGIN;

CREATE TABLE "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  "emailVerified" boolean NOT NULL,
  image text,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL,
  "twoFactorEnabled" boolean DEFAULT false,
  club_role text NOT NULL DEFAULT 'member' CHECK (club_role IN ('member', 'admin')),
  club_status text NOT NULL DEFAULT 'active' CHECK (club_status IN ('active', 'suspended'))
);

CREATE TABLE session (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  token text UNIQUE NOT NULL,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL,
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "mfaVerified" boolean NOT NULL DEFAULT false
);
CREATE INDEX session_user_id ON session ("userId");

CREATE TABLE account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL,
  UNIQUE ("providerId", "accountId")
);
CREATE INDEX account_user_id ON account ("userId");

CREATE TABLE verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL
);
CREATE INDEX verification_identifier ON verification (identifier);

CREATE TABLE "twoFactor" (
  id text PRIMARY KEY,
  secret text NOT NULL,
  "backupCodes" text NOT NULL,
  "userId" text UNIQUE NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  verified boolean DEFAULT true,
  "failedVerificationCount" integer DEFAULT 0,
  "lockedUntil" timestamptz
);

CREATE TABLE "rateLimit" (
  id text PRIMARY KEY,
  key text UNIQUE NOT NULL,
  count integer NOT NULL,
  "lastRequest" bigint NOT NULL
);

CREATE TABLE identity_invite (
  id uuid PRIMARY KEY,
  token_hash text UNIQUE NOT NULL,
  email text NOT NULL,
  club_role text NOT NULL CHECK (club_role IN ('member', 'admin')),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);

CREATE TABLE identity_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id text,
  action text NOT NULL,
  target_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE identity_local_mail (
  recipient text PRIMARY KEY,
  reset_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
