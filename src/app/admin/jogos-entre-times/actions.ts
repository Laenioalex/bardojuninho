"use server";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { saveNeutralMatch } from "../../../lib/neutral-matches";

export async function saveNeutralForm(form: FormData) {
  const result = await saveNeutralMatch(await headers(), form);
  if (result === "forbidden") notFound();
  redirect(result === "saved" ? "/admin/jogos-entre-times?salvo=1" : "/admin/jogos-entre-times?erro=1");
}
