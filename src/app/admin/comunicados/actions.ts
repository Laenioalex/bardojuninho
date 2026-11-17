"use server";
import { headers } from "next/headers";
import { redirect,notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { openWhatsApp,saveCommunication } from "../../../lib/communication";

export async function communicationForm(data:FormData) {
  const result = await saveCommunication(await headers(),data);
  if (result === "forbidden") notFound();
  if (result === "saved") {
    revalidatePath("/admin/comunicados");
    revalidatePath("/comunicados");
  }
  redirect(result === "saved" ? "/admin/comunicados?salvo=1" : "/admin/comunicados?erro=1");
}

export async function openWhatsAppForm(data:FormData) {
  if (!(data instanceof FormData)) notFound();
  const url = await openWhatsApp(await headers(),String(data.get("id") ?? ""));
  if (!url) redirect("/admin/comunicados?erro=1");
  revalidatePath("/admin/comunicados");
  redirect(url);
}
