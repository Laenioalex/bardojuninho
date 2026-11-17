"use server";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveMonthlyFinance } from "../../../lib/monthly-finance";

export async function monthlyForm(data: FormData) {
  const result = await saveMonthlyFinance(await headers(),data);
  if (result === "forbidden") notFound();
  if (result === "saved") {
    revalidatePath("/financeiro");
    revalidatePath("/financeiro/mensalidades");
  }
  redirect(result === "saved" ? "/financeiro/mensalidades?salvo=1" : "/financeiro/mensalidades?erro=1");
}
