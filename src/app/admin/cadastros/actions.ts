"use server";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { saveRegistry } from "../../../lib/registry";

export async function saveRegistryForm(data: FormData) {
  const result = await saveRegistry(await headers(), data);
  if (result === "forbidden") notFound();
  redirect(result === "saved" ? "/admin/cadastros?salvo=1" : "/admin/cadastros?erro=1");
}
