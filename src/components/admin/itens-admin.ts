import { LayoutDashboard, CalendarDays, Users, Shield, MapPin, Trophy, Settings, Wallet, UtensilsCrossed, Store, Images, type LucideIcon } from "lucide-react";

export type Papel = "admin" | "editor" | "bar";
export type Grupo = "geral" | "bar" | "time";
/** `papeis`: quem vê o item, além do admin geral (que vê tudo). Vazio = só o admin geral. */
type Item = { href: string; label: string; curto?: string; icon: LucideIcon; grupo: Grupo; papeis: Papel[]; exato?: boolean };

export const GRUPOS: Record<Grupo, string> = { geral: "", bar: "🍺 Bar", time: "⚽ Time" };

const TODOS: Papel[] = ["editor", "bar"];

export const ITENS_ADMIN: Item[] = [
  { href: "/admin", label: "Painel", icon: LayoutDashboard, grupo: "geral", papeis: TODOS, exato: true },
  // Bar
  { href: "/admin/bar/cardapio", label: "Cardápio", icon: UtensilsCrossed, grupo: "bar", papeis: ["bar"] },
  { href: "/admin/bar", label: "Informações e horários", curto: "Horários", icon: Store, grupo: "bar", papeis: ["bar"], exato: true },
  { href: "/admin/bar/galeria", label: "Galeria", icon: Images, grupo: "bar", papeis: ["bar"] },
  // Time
  { href: "/admin/partidas", label: "Partidas", icon: CalendarDays, grupo: "time", papeis: ["editor"] },
  { href: "/admin/jogadores", label: "Jogadores", icon: Users, grupo: "time", papeis: ["editor"] },
  { href: "/admin/adversarios", label: "Adversários", icon: Shield, grupo: "time", papeis: ["editor"] },
  { href: "/admin/locais", label: "Locais", icon: MapPin, grupo: "time", papeis: ["editor"] },
  { href: "/admin/competicoes", label: "Competições", icon: Trophy, grupo: "time", papeis: ["editor"] },
  { href: "/admin/financeiro", label: "Financeiro do time", icon: Wallet, grupo: "time", papeis: [] },
  // Geral
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings, grupo: "geral", papeis: TODOS },
];

export const itensPara = (papel: Papel) => ITENS_ADMIN.filter((i) => papel === "admin" || i.papeis.includes(papel));

/** Os 4 atalhos da barra inferior no celular (o 5º é "Menu"). */
export function atalhosPara(papel: Papel) {
  const hrefs =
    papel === "admin"
      ? ["/admin", "/admin/bar/cardapio", "/admin/partidas", "/admin/jogadores"]
      : papel === "bar"
        ? ["/admin", "/admin/bar/cardapio", "/admin/bar", "/admin/bar/galeria"]
        : ["/admin", "/admin/partidas", "/admin/jogadores", "/admin/adversarios"];
  return hrefs.map((h) => ITENS_ADMIN.find((i) => i.href === h)!);
}

export function itemAtivo(path: string, i: Pick<Item, "href" | "exato">) {
  return i.exato ? path === i.href : path.startsWith(i.href);
}
