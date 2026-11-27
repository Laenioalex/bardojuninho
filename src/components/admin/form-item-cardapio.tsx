import Link from "next/link";
import type { CategoriaCardapio, ItemCardapio } from "@/lib/db/schema";
import { salvarItem } from "@/app/admin/(painel)/bar/actions";
import { Campo, Enviar, FormAcao } from "./form-acao";
import { ImagemInput } from "./imagem-input";

export function FormItemCardapio({ item, categorias, categoriaInicial }: { item?: ItemCardapio; categorias: CategoriaCardapio[]; categoriaInicial?: number }) {
  const preco = item?.precoCentavos != null ? (item.precoCentavos / 100).toFixed(2).replace(".", ",") : "";
  return (
    <FormAcao action={salvarItem} className="card space-y-5 p-5">
      {item && <input type="hidden" name="id" value={item.id} />}
      <ImagemInput atualId={item?.fotoId} redondo={false} livre rotulo="Foto (opcional)" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Nome *" className="sm:col-span-2"><input name="nome" required maxLength={120} defaultValue={item?.nome} placeholder="Ex.: X-Salada" /></Campo>
        <Campo label="Categoria *">
          <select name="categoriaId" required defaultValue={item?.categoriaId ?? categoriaInicial ?? ""}>
            <option value="">Selecione…</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <Campo label="Preço (R$)" dica="Deixe vazio para mostrar “Consulte”.">
          <input name="preco" inputMode="decimal" defaultValue={preco} placeholder="25,00" />
        </Campo>
        <Campo label="Descrição" className="sm:col-span-2">
          <textarea name="descricao" rows={2} maxLength={300} defaultValue={item?.descricao ?? ""} placeholder="Ingredientes, tamanho, acompanhamentos…" />
        </Campo>
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2 normal-case tracking-normal text-text">
          <input type="checkbox" name="disponivel" defaultChecked={item ? item.disponivel : true} /> Disponível
        </label>
        <label className="flex items-center gap-2 normal-case tracking-normal text-text">
          <input type="checkbox" name="destaque" defaultChecked={item?.destaque} /> ★ Destaque na página inicial
        </label>
      </div>
      <div className="flex gap-2">
        <Enviar>{item ? "Salvar item" : "Adicionar ao cardápio"}</Enviar>
        <Link href="/admin/bar/cardapio" className="btn-ghost">Cancelar</Link>
      </div>
    </FormAcao>
  );
}
