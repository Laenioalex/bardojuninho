"use server";
import { headers } from "next/headers";
import { redirect,notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveCommunicationPreference } from "../../lib/communication";

export async function preferenceForm(data:FormData) {
  const result = await saveCommunicationPreference(await headers(),data);
  if (result === "forbidden") notFound();
  if (result === "saved") {
    revalidatePath("/comunicados");
    revalidatePath("/admin/comunicados");
  }
  redirect(result === "saved" ? "/comunicados?salvo=1" : "/comunicados?erro=1");
}
