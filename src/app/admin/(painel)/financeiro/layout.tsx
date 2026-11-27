import { exigirAdmin } from "@/lib/auth";
import { AbasFinanceiro } from "./abas";

export const metadata = { title: "Financeiro" };

export default async function FinanceiroLayout({ children }: { children: React.ReactNode }) {
  await exigirAdmin("admin"); // editores não veem dinheiro
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Só administradores</div>
        <h1 className="text-3xl font-extrabold">Financeiro</h1>
      </div>
      <AbasFinanceiro />
      {children}
    </div>
  );
}
