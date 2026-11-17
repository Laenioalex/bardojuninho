"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { administrator, suspendOrRevoke } from "../../../lib/access";
import { issueInvitation } from "../../../lib/invitations";

export async function inviteAccount(_state: string | null, data: FormData) {
  const actor = await administrator(await headers());
  if (!actor) return null;
  return issueInvitation(String(data.get("email") ?? ""), actor.id);
}

export async function changeAccount(data: FormData) {
  const actor = await administrator(await headers());
  const operation = data.get("operation");
  const id = data.get("id");
  if (!actor || typeof id !== "string" || (operation !== "suspend" && operation !== "revoke")) return;
  if (await suspendOrRevoke(actor, id, operation)) revalidatePath("/admin/contas");
}
