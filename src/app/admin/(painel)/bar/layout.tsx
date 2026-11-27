import { exigirAdmin } from "@/lib/auth";
import { AbasBar } from "./abas";

export const metadata = { title: "Bar" };

export default async function BarAdminLayout({ children }: { children: React.ReactNode }) {
  await exigirAdmin("bar"); // administrador do bar ou admin geral
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Site do bar</div>
        <h1 className="text-3xl font-extrabold">Bar do Juninho</h1>
      </div>
      <AbasBar />
      {children}
    </div>
  );
}
