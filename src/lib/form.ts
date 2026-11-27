/** Helpers para ler FormData com segurança. */
export type Estado = { erro?: string; ok?: string } | undefined;

export function txt(fd: FormData, k: string, max = 255): string | null {
  const v = fd.get(k);
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t || null;
}

export function num(fd: FormData, k: string): number | null {
  const v = txt(fd, k, 20);
  if (v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export function bool(fd: FormData, k: string) {
  const v = fd.get(k);
  return v === "on" || v === "1" || v === "true";
}

export function umDe<T extends string>(fd: FormData, k: string, opcoes: readonly T[]): T | null {
  const v = txt(fd, k, 40);
  return v && (opcoes as readonly string[]).includes(v) ? (v as T) : null;
}

export function urlSegura(v: string | null) {
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
