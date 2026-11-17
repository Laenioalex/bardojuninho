"use server";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveFinance } from "../../lib/finance";

export async function financeForm(data: FormData) {
  const result = await saveFinance(await headers(),data);
  if (result === "forbidden") notFound();
  if (result === "saved") revalidatePath("/financeiro");
  redirect(result === "saved" ? "/financeiro?salvo=1" : "/financeiro?erro=1");
}
