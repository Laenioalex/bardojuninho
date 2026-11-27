import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return new Response("Não encontrado", { status: 404 });
  const [img] = await db.select().from(schema.imagens).where(eq(schema.imagens.id, id)).limit(1);
  if (!img) return new Response("Não encontrado", { status: 404 });
  // imagens nunca mudam (trocar a foto cria uma imagem nova), então o cache pode ser eterno
  return new Response(new Uint8Array(img.dados), {
    headers: { "Content-Type": img.mime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
