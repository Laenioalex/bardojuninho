"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, eq, gt, lt, desc, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { bool, num, txt, type Estado } from "@/lib/form";
import { paraCentavos } from "@/lib/financeiro";
import { DIAS, type Horarios } from "@/lib/bar";

const { cardapioCategorias: cats, cardapioItens: itens, galeria, imagens, configuracoes } = schema;

// o bar é administrado pelo papel "bar" (e pelo admin geral); editores cuidam só do time
const exigirBar = () => exigirAdmin("bar");

function atualizar() {
  revalidatePath("/", "layout");
}

async function salvarImagem(fd: FormData): Promise<number | null | undefined> {
  const v = fd.get("imagem");
  if (v === "remover") return null;
  if (typeof v !== "string" || !v.startsWith("data:image/")) return undefined;
  const m = v.match(/^data:(image\/(?:webp|jpeg|png));base64,(.+)$/);
  if (!m) throw new Error("Formato de imagem não suportado.");
  const dados = Buffer.from(m[2], "base64");
  if (dados.length > 3_000_000) throw new Error("Imagem muito grande.");
  const [r] = await db.insert(imagens).values({ mime: m[1], dados }).$returningId();
  return r.id;
}

/* ---------------- Informações e horários ---------------- */

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function salvarInfoBar(_: Estado, fd: FormData): Promise<Estado> {
  await exigirBar();
  const nome = txt(fd, "bar_nome", 80);
  if (!nome) return { erro: "Informe o nome do bar." };
  const maps = txt(fd, "bar_maps_url", 500);
  if (maps && !/^https:\/\//.test(maps)) return { erro: "O link do mapa precisa começar com https://" };

  // horários: cada dia tem abre/fecha ou está fechado
  const h: Horarios = { dom: null, seg: null, ter: null, qua: null, qui: null, sex: null, sab: null };
  for (const d of DIAS) {
    if (!bool(fd, `${d}_aberto`)) continue;
    const abre = txt(fd, `${d}_abre`, 5) ?? "";
    const fecha = txt(fd, `${d}_fecha`, 5) ?? "";
    if (!HHMM.test(abre) || !HHMM.test(fecha) || abre === fecha) return { erro: `Confira o horário de ${d.toUpperCase()}.` };
    h[d] = { abre, fecha };
  }

  const valores: Record<string, string> = {
    bar_nome: nome,
    bar_slogan: txt(fd, "bar_slogan", 200) ?? "",
    bar_sobre: txt(fd, "bar_sobre", 1500) ?? "",
    bar_eventos: txt(fd, "bar_eventos", 1500) ?? "",
    bar_endereco: txt(fd, "bar_endereco", 200) ?? "",
    bar_bairro: txt(fd, "bar_bairro", 80) ?? "",
    bar_cidade: txt(fd, "bar_cidade", 80) ?? "",
    bar_whatsapp: (txt(fd, "bar_whatsapp", 20) ?? "").replace(/[^\d()+\s-]/g, ""),
    bar_instagram: (txt(fd, "bar_instagram", 60) ?? "").replace(/[^\w.@]/g, ""),
    bar_maps_url: maps ?? "",
    bar_horarios: JSON.stringify(h),
  };
  for (const [chave, valor] of Object.entries(valores))
    await db.insert(configuracoes).values({ chave, valor }).onDuplicateKeyUpdate({ set: { valor } });
  atualizar();
  return { ok: "Informações do bar salvas." };
}

/* ---------------- Categorias ---------------- */

export async function salvarCategoria(_: Estado, fd: FormData): Promise<Estado> {
  await exigirBar();
  const nome = txt(fd, "nome", 80);
  if (!nome) return { erro: "Informe o nome da categoria." };
  const id = num(fd, "id");
  const descricao = txt(fd, "descricao", 200);
  if (id) await db.update(cats).set({ nome, descricao }).where(eq(cats.id, id));
  else {
    const [{ max }] = await db.select({ max: sql<number>`COALESCE(MAX(${cats.ordem}), 0)` }).from(cats);
    await db.insert(cats).values({ nome, descricao, ordem: Number(max) + 1 });
  }
  atualizar();
  return { ok: "Categoria salva." };
}

export async function alternarCategoria(id: number) {
  await exigirBar();
  await db.update(cats).set({ ativa: sql`NOT ${cats.ativa}` }).where(eq(cats.id, id));
  atualizar();
}

export async function excluirCategoria(id: number): Promise<Estado> {
  await exigirBar();
  const [{ n }] = await db.select({ n: sql<number>`COUNT(*)` }).from(itens).where(eq(itens.categoriaId, id));
  if (Number(n) > 0) return { erro: "Tire ou exclua os itens desta categoria antes." };
  await db.delete(cats).where(eq(cats.id, id));
  atualizar();
  return { ok: "Categoria excluída." };
}

/** Troca a posição com a vizinha de cima/baixo. */
export async function moverCategoria(id: number, direcao: "cima" | "baixo") {
  await exigirBar();
  const [atual] = await db.select().from(cats).where(eq(cats.id, id)).limit(1);
  if (!atual) return;
  const [vizinha] = await db
    .select()
    .from(cats)
    .where(direcao === "cima" ? lt(cats.ordem, atual.ordem) : gt(cats.ordem, atual.ordem))
    .orderBy(direcao === "cima" ? desc(cats.ordem) : asc(cats.ordem))
    .limit(1);
  if (!vizinha) return;
  await db.transaction(async (tx) => {
    await tx.update(cats).set({ ordem: vizinha.ordem }).where(eq(cats.id, atual.id));
    await tx.update(cats).set({ ordem: atual.ordem }).where(eq(cats.id, vizinha.id));
  });
  atualizar();
}

/* ---------------- Itens ---------------- */

export async function salvarItem(_: Estado, fd: FormData): Promise<Estado> {
  await exigirBar();
  const nome = txt(fd, "nome", 120);
  const categoriaId = num(fd, "categoriaId");
  if (!nome) return { erro: "Informe o nome do item." };
  if (!categoriaId) return { erro: "Escolha a categoria." };
  const precoTxt = txt(fd, "preco", 20);
  const precoCentavos = precoTxt ? paraCentavos(precoTxt) : null;
  if (precoTxt && precoCentavos == null) return { erro: "Preço inválido. Use, por exemplo, 25,00 (ou deixe vazio para “Consulte”)." };

  let fotoId: number | null | undefined;
  try {
    fotoId = await salvarImagem(fd);
  } catch (e) {
    return { erro: (e as Error).message };
  }
  const dados = {
    nome,
    categoriaId,
    descricao: txt(fd, "descricao", 300),
    precoCentavos,
    destaque: bool(fd, "destaque"),
    disponivel: bool(fd, "disponivel"),
    ...(fotoId !== undefined ? { fotoId } : {}),
  };
  const id = num(fd, "id");
  if (id) await db.update(itens).set(dados).where(eq(itens.id, id));
  else {
    const [{ max }] = await db.select({ max: sql<number>`COALESCE(MAX(${itens.ordem}), 0)` }).from(itens).where(eq(itens.categoriaId, categoriaId));
    await db.insert(itens).values({ ...dados, ordem: Number(max) + 1 });
  }
  atualizar();
  redirect("/admin/bar/cardapio");
}

export async function alternarItem(id: number, campo: "disponivel" | "destaque") {
  await exigirBar();
  const col = campo === "disponivel" ? itens.disponivel : itens.destaque;
  await db.update(itens).set({ [campo]: sql`NOT ${col}` }).where(eq(itens.id, id));
  atualizar();
}

export async function moverItem(id: number, direcao: "cima" | "baixo") {
  await exigirBar();
  const [atual] = await db.select().from(itens).where(eq(itens.id, id)).limit(1);
  if (!atual) return;
  const [vizinho] = await db
    .select()
    .from(itens)
    .where(and(eq(itens.categoriaId, atual.categoriaId), direcao === "cima" ? lt(itens.ordem, atual.ordem) : gt(itens.ordem, atual.ordem)))
    .orderBy(direcao === "cima" ? desc(itens.ordem) : asc(itens.ordem))
    .limit(1);
  if (!vizinho) return;
  await db.transaction(async (tx) => {
    await tx.update(itens).set({ ordem: vizinho.ordem }).where(eq(itens.id, atual.id));
    await tx.update(itens).set({ ordem: atual.ordem }).where(eq(itens.id, vizinho.id));
  });
  atualizar();
}

export async function excluirItem(id: number): Promise<Estado> {
  await exigirBar();
  await db.delete(itens).where(eq(itens.id, id));
  atualizar();
  redirect("/admin/bar/cardapio");
}

/* ---------------- Galeria ---------------- */

export async function adicionarFoto(_: Estado, fd: FormData): Promise<Estado> {
  await exigirBar();
  let imagemId: number | null | undefined;
  try {
    imagemId = await salvarImagem(fd);
  } catch (e) {
    return { erro: (e as Error).message };
  }
  if (!imagemId) return { erro: "Escolha uma foto." };
  const [{ max }] = await db.select({ max: sql<number>`COALESCE(MAX(${galeria.ordem}), 0)` }).from(galeria);
  await db.insert(galeria).values({ imagemId, legenda: txt(fd, "legenda", 120), ordem: Number(max) + 1 });
  atualizar();
  return { ok: "Foto adicionada à galeria." };
}

export async function excluirFoto(id: number) {
  await exigirBar();
  const [f] = await db.select().from(galeria).where(eq(galeria.id, id)).limit(1);
  if (!f) return;
  await db.delete(galeria).where(eq(galeria.id, id));
  await db.delete(imagens).where(eq(imagens.id, f.imagemId)); // a imagem só era usada aqui
  atualizar();
}
