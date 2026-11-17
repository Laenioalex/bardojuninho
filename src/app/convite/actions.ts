"use server";

import { redeemInvitation } from "../../lib/invitations";

export async function acceptInvitation(data: FormData) {
  return redeemInvitation(String(data.get("code") ?? "").trim(), String(data.get("name") ?? ""), String(data.get("password") ?? ""));
}
