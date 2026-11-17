"use server";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveMatch } from "../../../lib/matches";

export async function saveMatchForm(data: FormData) {
  const outcome = await saveMatch(await headers(), data);
  if (outcome === "forbidden") notFound();
  if (outcome === "saved") {
    revalidatePath("/");
    revalidatePath("/admin/partidas");
  }
  redirect(outcome === "saved" ? "/admin/partidas?salvo=1" : "/admin/partidas?erro=1");
}
