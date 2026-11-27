import { Vazio } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { lerConfig } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estatuto" };

export default async function Estatuto() {
  const cfg = await lerConfig();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="eyebrow">Regras e valores</div>
        <h1 className="text-4xl font-extrabold">Estatuto</h1>
      </div>
      {cfg.estatuto.trim() ? (
        <article className="card p-5 md:p-8">
          <Markdown texto={cfg.estatuto} />
        </article>
      ) : (
        <Vazio>O estatuto ainda não foi publicado.</Vazio>
      )}
    </div>
  );
}
