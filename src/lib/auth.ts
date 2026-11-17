import "server-only";

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";
import { database } from "./db";

function configureAuth() {
  const baseURL = process.env.BETTER_AUTH_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!baseURL || !["127.0.0.1", "localhost"].includes(new URL(baseURL).hostname) || !secret || secret.length < 32) {
    throw new Error("Configure BETTER_AUTH_URL local e BETTER_AUTH_SECRET com pelo menos 32 caracteres.");
  }

  return betterAuth({
    appName: "Bar do Juninho FC",
    baseURL,
    secret,
    database: database(),
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path.startsWith("/two-factor/verify-") && ctx.body?.trustDevice === true) {
          throw new APIError("BAD_REQUEST", { message: "Esta configuração exige MFA a cada novo login." });
        }
      }),
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      resetPasswordTokenExpiresIn: 900,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, token }) {
        await database().query(
          `INSERT INTO identity_local_mail (recipient, reset_token) VALUES ($1, $2)
           ON CONFLICT (recipient) DO UPDATE SET reset_token = EXCLUDED.reset_token, created_at = now()`,
          [user.email, token],
        );
      },
    },
    session: {
      additionalFields: {
        mfaVerified: { type: "boolean", required: true, defaultValue: false, input: false, returned: false },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session, ctx) => {
            const active = await database().query(
              'SELECT 1 FROM "user" WHERE id = $1 AND club_status = \'active\'',
              [session.userId],
            );
            if (!active.rowCount) {
              throw new APIError("UNAUTHORIZED", { message: "Credenciais inválidas." });
            }
            const mfaVerified = ctx?.path === "/two-factor/verify-totp" || ctx?.path === "/two-factor/verify-backup-code";
            return { data: { ...session, mfaVerified } };
          },
        },
      },
    },
    rateLimit: { enabled: true, storage: "database" },
    telemetry: { enabled: false },
    plugins: [twoFactor()],
  });
}

let auth: ReturnType<typeof configureAuth> | undefined;

export function identityAuth() {
  auth ??= configureAuth();
  return auth;
}
