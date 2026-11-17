"use server";
import { headers } from "next/headers";
import { notFound,redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { saveStatement } from "../../../lib/statements";

export async function statementForm(data: FormData) {
  const outcome = await saveStatement(await headers(),data);
  if (outcome === "forbidden") notFound();
  if (outcome === "saved") revalidatePath("/financeiro/prestacoes");
  redirect("/financeiro/prestacoes?resultado="+outcome);
}
