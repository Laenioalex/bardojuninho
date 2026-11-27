/**
 * Build pensado para hospedagem compartilhada (Hostinger), que limita processos e threads:
 * - usa o webpack (o Turbopack abre muitas threads e quebra com "Resource temporarily unavailable")
 * - limita as threads dos compiladores nativos (SWC/rayon) e do Node antes de o Next carregar
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const env = {
  ...process.env,
  RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS ?? "2",
  UV_THREADPOOL_SIZE: process.env.UV_THREADPOOL_SIZE ?? "2",
  NEXT_TELEMETRY_DISABLED: "1",
};
const next = join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const r = spawnSync(process.execPath, [next, "build", "--webpack"], { stdio: "inherit", env });
process.exit(r.status ?? 1);
