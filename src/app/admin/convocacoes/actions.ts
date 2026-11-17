"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { inviteAthlete } from "../../../lib/attendance";

export async function inviteAthleteForm(data: FormData) {
  if (!(data instanceof FormData)) notFound();
  const result = await inviteAthlete(await headers(), String(data.get("match") ?? ""), String(data.get("athlete") ?? ""));
  if (result === "forbidden") notFound();
  if (result === "saved") {
    revalidatePath("/atleta");
    revalidatePath("/admin/convocacoes");
  }
  redirect(result === "saved" ? "/admin/convocacoes?salvo=1" : "/admin/convocacoes?erro=1");
}
