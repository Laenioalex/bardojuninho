"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { respondToInvitation } from "../../lib/attendance";

export async function respondForm(data: FormData) {
  if (!(data instanceof FormData)) notFound();
  const result = await respondToInvitation(await headers(), String(data.get("id") ?? ""),
    String(data.get("response") ?? ""), String(data.get("version") ?? ""));
  if (result === "forbidden") notFound();
  if (result === "saved") {
    revalidatePath("/atleta");
    revalidatePath("/admin/convocacoes");
  }
  redirect(result === "saved" ? "/atleta?salvo=1" : "/atleta?erro=1");
}
