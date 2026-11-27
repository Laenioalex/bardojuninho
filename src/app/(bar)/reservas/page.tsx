import { lerConfig } from "@/lib/config";
import { cardapioPublico } from "@/lib/queries-bar";
import { FormReserva } from "./form-reserva";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reservas" };

export default async function Reservas() {
  const [cfg, cats] = await Promise.all([lerConfig(), cardapioPublico()]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid items-start gap-8 md:grid-cols-[1fr_1.1fr]">
        <div className="subir md:sticky md:top-24">
          <div className="text-6xl">🍻</div>
          <div className="eyebrow mt-4">Junta a turma e vem pro Juninho!</div>
          <h1 className="mt-1 text-5xl font-extrabold">Reservas</h1>
          <p className="mt-4 text-text/85">{cfg.bar_eventos}</p>
          <ul className="mt-6 space-y-2 text-sm">
            {["🎂 Aniversário com os amigos", "🍻 Encontro da turma", "🏢 Confraternização", "🎱 Sinuca e 🥌 bocha com a galera", "⚽ Assistir o jogo juntos"].map((t) => (
              <li key={t} className="card flex items-center gap-3 px-4 py-3">{t}</li>
            ))}
          </ul>
        </div>
        <div className="subir" style={{ animationDelay: "0.1s" }}>
          <FormReserva whatsapp={cfg.bar_whatsapp} nomeBar={cfg.bar_nome} categorias={cats.map((c) => c.nome)} />
        </div>
      </div>
    </div>
  );
}
