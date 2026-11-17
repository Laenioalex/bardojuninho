import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";
import { administrator, currentAccount, suspendOrRevoke } from "../src/lib/access";
import { database } from "../src/lib/db";
import { issueInvitation, redeemInvitation } from "../src/lib/invitations";

const url = process.env.DATABASE_URL;
const config = url ? new URL(url) : null;
assert.ok(config && config.pathname === "/bar_juninho_identity_test" &&
  ["127.0.0.1", "localhost"].includes(config.hostname), "Use um banco isolado bar_juninho_identity_test em loopback.");

const base = "http://127.0.0.1:3222";
process.env.BETTER_AUTH_URL = base;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");

after(async () => database().end());

function totp(uri: string) {
  const secret = new URL(uri).searchParams.get("secret")!;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = Array.from(secret, (char) => alphabet.indexOf(char).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((chunk) => parseInt(chunk, 2)));
  const message = Buffer.alloc(8);
  message.writeBigInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hmac = createHmac("sha1", key).update(message).digest();
  const value = hmac.readUInt32BE(hmac[hmac.length - 1] & 15) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, "0");
}

class Browser {
  cookies = new Map<string, string>();
  constructor(private ip: string) {}

  headers() {
    return new Headers({ cookie: Array.from(this.cookies.values()).join("; "), origin: base, "x-forwarded-for": this.ip });
  }

  async post(path: string, input: object = {}) {
    const headers = this.headers();
    headers.set("Content-Type", "application/json");
    const response = await POST(new Request(`${base}/api/auth/${path}`, {
      method: "POST", headers, body: JSON.stringify(input),
    }), { params: Promise.resolve({ all: path.split("/") }) });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      const key = pair.slice(0, pair.indexOf("="));
      if (pair.endsWith("=")) this.cookies.delete(key);
      else this.cookies.set(key, pair);
    }
    return response;
  }
}

test("convites, MFA, recuperação, revogação e suspensão com PostgreSQL", async () => {
  const sql = await readFile("db/migrations/0001-identidade.sql", "utf8");
  await database().query(sql);
  const visitor = new Browser("192.0.2.1");
  const adminBrowser = new Browser("192.0.2.2");
  const memberBrowser = new Browser("192.0.2.3");
  const fresh = new Browser("192.0.2.4");
  const adminEmail = "fake-admin@example.test";
  const memberEmail = "fake-member@example.test";
  const password = randomBytes(18).toString("hex");
  const signin = (browser: Browser, email: string, secret = password) => browser.post("sign-in/email", { email, password: secret });

  assert.equal(await currentAccount(visitor.headers()), null);
  assert.equal(await administrator(visitor.headers()), null);
  assert.equal((await visitor.post("sign-up/email", { email: memberEmail })).status, 404);

  const adminInvite = await issueInvitation(adminEmail, null);
  assert.ok(adminInvite);
  assert.equal(await issueInvitation("another@example.test", null), null);
  assert.equal(await redeemInvitation(adminInvite, "FAKE Admin", password), true);
  assert.equal((await signin(adminBrowser, adminEmail)).status, 200);
  assert.equal(await administrator(adminBrowser.headers()), null);
  const enrollment = await adminBrowser.post("two-factor/enable", { password });
  assert.equal(enrollment.status, 200, await enrollment.clone().text());
  const { totpURI } = await enrollment.json();
  assert.equal((await adminBrowser.post("two-factor/verify-totp", { code: totp(totpURI) })).status, 200);
  const admin = await administrator(adminBrowser.headers());
  assert.ok(admin, "A sessão que verificou o autenticador deve ter acesso administrativo.");
  assert.equal((await adminBrowser.post("two-factor/disable", { password })).status, 404);

  const mfaChallenge = await signin(fresh, adminEmail);
  assert.equal((await mfaChallenge.json()).twoFactorRedirect, true);
  assert.equal(await administrator(fresh.headers()), null);
  assert.equal((await fresh.post("two-factor/verify-totp", { code: totp(totpURI), trustDevice: true })).status, 400);
  assert.equal((await fresh.post("two-factor/verify-totp", { code: totp(totpURI) })).status, 200);
  assert.ok(await administrator(fresh.headers()));

  const expired = await issueInvitation("expired@example.test", admin.id);
  assert.ok(expired);
  await database().query("UPDATE identity_invite SET expires_at = now() WHERE email = $1", ["expired@example.test"]);
  assert.equal(await redeemInvitation(expired, "FAKE Expirado", password), false);
  const memberInvite = await issueInvitation(memberEmail, admin.id);
  assert.ok(memberInvite);
  const competingAttempts = await Promise.all([
    redeemInvitation(memberInvite, "FAKE Member", password),
    redeemInvitation(memberInvite, "FAKE Member", password),
  ]);
  assert.deepEqual(competingAttempts.sort(), [false, true]);

  assert.equal((await signin(memberBrowser, memberEmail)).status, 200);
  const member = await currentAccount(memberBrowser.headers());
  assert.ok(member);
  assert.equal(await administrator(memberBrowser.headers()), null);
  assert.equal((await memberBrowser.post("two-factor/enable", { password })).status, 403);
  assert.equal(await suspendOrRevoke(admin, admin.id, "suspend"), false);
  assert.ok(await suspendOrRevoke(admin, member.id, "revoke"));
  assert.equal(await currentAccount(memberBrowser.headers()), null);

  const resetBrowser = new Browser("192.0.2.5");
  assert.equal((await signin(resetBrowser, memberEmail)).status, 200);
  assert.equal((await visitor.post("request-password-reset", { email: memberEmail, redirectTo: "/redefinir-senha" })).status, 200);
  const { rows: [message] } = await database().query<{ reset_token: string }>(
    "SELECT reset_token FROM identity_local_mail WHERE recipient = $1", [memberEmail],
  );
  assert.ok(message);
  const newPassword = randomBytes(18).toString("hex");
  assert.equal((await visitor.post("reset-password", { token: message.reset_token, newPassword })).status, 200);
  assert.equal(await currentAccount(resetBrowser.headers()), null);
  assert.equal((await visitor.post("reset-password", { token: message.reset_token, newPassword })).status, 400);
  assert.equal((await signin(resetBrowser, memberEmail, newPassword)).status, 200);
  assert.ok(await suspendOrRevoke(admin, member.id, "suspend"));
  assert.equal(await currentAccount(resetBrowser.headers()), null);
  assert.equal((await signin(new Browser("192.0.2.6"), memberEmail, newPassword)).status, 401);
});
