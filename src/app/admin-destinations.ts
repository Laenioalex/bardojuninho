export const adminDestinations = {
  overview: { path: "/admin", label: "Visão geral", icon: "overview" },
  contas: { path: "/admin/contas", label: "Contas e acesso", icon: "opponents" },
  cadastros: { path: "/admin/cadastros", label: "Cadastros", icon: "opponents" },
  partidas: { path: "/admin/partidas", label: "Partidas", icon: "schedule" },
  "jogos-entre-times": { path: "/admin/jogos-entre-times", label: "Jogos entre times", icon: "ball" },
  convocacoes: { path: "/admin/convocacoes", label: "Convocações", icon: "whistle" },
  artilharia: { path: "/admin/artilharia", label: "Artilharia", icon: "goal" },
  comunicados: { path: "/admin/comunicados", label: "Comunicados", icon: "schedule" },
} as const;

export type AdminSection = keyof typeof adminDestinations;

export function adminDestination(value: unknown) {
  return Object.values(adminDestinations).find((destination) => destination.path === value);
}
