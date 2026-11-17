import { identityAuth } from "../../../../lib/auth";
import { currentAccount } from "../../../../lib/access";
import { financeAccess } from "../../../../lib/finance-access";

const routes = new Set([
  "sign-in/email", "sign-out", "request-password-reset", "reset-password",
  "two-factor/enable", "two-factor/verify-totp", "two-factor/verify-backup-code",
]);

export async function POST(request: Request, { params }: { params: Promise<{ all: string[] }> }) {
  const route = (await params).all.join("/");
  if (!routes.has(route)) return new Response(null, { status: 404 });
  if (route === "two-factor/enable") {
    const account = await currentAccount(request.headers);
    const finance = account && await financeAccess(request.headers);
    if (!account || (account.club_role !== "admin" && !finance) || account.enrolled) {
      return new Response(null, { status: 403 });
    }
  }
  return identityAuth().handler(request);
}
