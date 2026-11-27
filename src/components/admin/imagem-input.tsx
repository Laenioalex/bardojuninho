"use client";
import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

/** Escolhe uma imagem, recorta em quadrado, reduz para 512px e envia como data URL no campo "imagem". */
export function ImagemInput({ atualId, redondo = true, rotulo = "Foto", livre = false }: { atualId?: number | null; redondo?: boolean; rotulo?: string; livre?: boolean }) {
  const [preview, setPreview] = useState<string | null>(atualId ? `/img/${atualId}` : null);
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function escolher(f: File | undefined) {
    setErro("");
    if (!f) return;
    if (!f.type.startsWith("image/")) return setErro("Escolha um arquivo de imagem.");
    try {
      const bmp = await createImageBitmap(f);
      if (livre) {
        // foto livre (galeria, cardápio): mantém a proporção, lado maior até 1280px
        const esc = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas");
        c.width = Math.round(bmp.width * esc);
        c.height = Math.round(bmp.height * esc);
        c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
        let url = c.toDataURL("image/webp", 0.82);
        if (!url.startsWith("data:image/webp")) url = c.toDataURL("image/jpeg", 0.85);
        setPreview(url);
        setValor(url);
        return;
      }
      const lado = Math.min(bmp.width, bmp.height);
      const tam = Math.min(512, lado);
      const c = document.createElement("canvas");
      c.width = c.height = tam;
      const ctx = c.getContext("2d")!;
      // escudo: mantém inteiro (contain); foto: recorta no centro (cover)
      if (redondo) {
        ctx.drawImage(bmp, (bmp.width - lado) / 2, (bmp.height - lado) / 2, lado, lado, 0, 0, tam, tam);
      } else {
        const esc = Math.min(tam / bmp.width, tam / bmp.height);
        const w = bmp.width * esc, h = bmp.height * esc;
        ctx.drawImage(bmp, (tam - w) / 2, (tam - h) / 2, w, h);
      }
      let url = c.toDataURL("image/webp", 0.85);
      if (!url.startsWith("data:image/webp")) url = c.toDataURL("image/png");
      setPreview(url);
      setValor(url);
    } catch {
      setErro("Não foi possível ler essa imagem.");
    }
  }

  return (
    <div className="flex items-center gap-4">
      <input type="hidden" name="imagem" value={valor} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`grid size-20 shrink-0 place-items-center overflow-hidden border-2 border-dashed border-line bg-surface-2 hover:border-gold ${redondo ? "rounded-full" : "rounded-xl"}`}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className={`size-full ${redondo ? "object-cover" : "object-contain"}`} />
        ) : (
          <ImagePlus className="size-6 text-muted" />
        )}
      </button>
      <div className="space-y-1">
        <label className="block">{rotulo}</label>
        <div className="flex gap-2">
          <button type="button" onClick={() => input.current?.click()} className="btn-ghost px-3 py-1.5 text-xs">
            {preview ? "Trocar" : "Escolher"}
          </button>
          {preview && (
            <button type="button" onClick={() => { setPreview(null); setValor("remover"); }} className="btn-ghost px-2 py-1.5 text-xs" aria-label="Remover imagem">
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
        {erro && <p className="text-xs text-loss">{erro}</p>}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => escolher(e.target.files?.[0])} />
    </div>
  );
}
