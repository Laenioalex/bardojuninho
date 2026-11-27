import { exigirAdmin } from "@/lib/auth";

/** Páginas do time: só editores e o admin geral (o administrador do bar não entra). */
export default async function TimeAdminLayout({ children }: { children: React.ReactNode }) {
  await exigirAdmin("editor");
  return children;
}
