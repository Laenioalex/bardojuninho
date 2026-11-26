import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { currentAccount } from "../../lib/access";
import { adminDestinations, type AdminSection } from "../admin-destinations";

export function adminPageHeaders() {
  if (process.env.MATCHES_DEMO === "1") notFound();
  return headers();
}

export async function adminNavigationDenied(requestHeaders: Headers, section: AdminSection): Promise<never> {
  const destination = encodeURIComponent(adminDestinations[section].path);
  const account = await currentAccount(requestHeaders);
  if (!account) redirect("/entrar?destino=" + destination);
  if (account.club_role === "admin") redirect("/conta?destino=" + destination);
  notFound();
}
