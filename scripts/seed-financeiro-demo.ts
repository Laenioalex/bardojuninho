/**
 * Dados FICTÍCIOS de financeiro para testar localmente. Nunca rode em produção.
 * Uso: npm run db:seed-financeiro   (só roda se o caixa estiver vazio)
 */
import mysql from "mysql2/promise";

if (process.env.NODE_ENV === "production") {
  console.error("Seed de demonstração bloqueado em produção.");
  process.exit(1);
}

const c = await mysql.createConnection({ uri: process.env.DATABASE_URL!, dateStrings: true });
const contar = async (t: string) => Number(((await c.query(`SELECT COUNT(*) n FROM ${t}`)) as unknown as [[{ n: number }]])[0][0].n);
if ((await contar("lancamentos")) + (await contar("mensalidades")) > 0) {
  console.error("Já existem dados financeiros. Seed cancelado.");
  process.exit(1);
}

const [jog] = (await c.query("SELECT id FROM jogadores WHERE ativo = 1 ORDER BY id")) as unknown as [{ id: number }[]];
if (!jog.length) {
  console.error("Cadastre jogadores (ou rode npm run db:seed) antes.");
  process.exit(1);
}

const hoje = new Date();
const comp = (n: number) => {
  const d = new Date(Date.UTC(hoje.getFullYear(), hoje.getMonth() - n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const lanc = async (data: string, tipo: "entrada" | "saida", categoria: string, valor: number, descricao: string, jogadorId: number | null = null) => {
  const [r] = (await c.execute(
    "INSERT INTO lancamentos (data, tipo, categoria, descricao, valor_centavos, jogador_id) VALUES (?,?,?,?,?,?)",
    [data, tipo, categoria, descricao, valor, jogadorId],
  )) as unknown as [{ insertId: number }];
  return r.insertId;
};

await lanc(`${comp(4)}-01`, "entrada", "Saldo inicial", 50000, "Saldo que já estava no caixa");
await lanc(`${comp(3)}-15`, "saida", "Uniforme / material", 38000, "Bolas e coletes");
await lanc(`${comp(2)}-20`, "entrada", "Patrocínio", 30000, "Patrocínio da barraca do espetinho");

let semente = 3;
const rnd = () => ((semente = (semente * 9301 + 49297) % 233280) / 233280);

for (let n = 3; n >= 0; n--) {
  const c0 = comp(n);
  // custos dos jogos do mês
  const [jogos] = (await c.query("SELECT id, data_hora, mando FROM partidas WHERE status='finalizada' AND DATE_FORMAT(data_hora, '%Y-%m') = ?", [c0])) as unknown as [{ id: number; data_hora: string; mando: string }[]];
  for (const g of jogos) {
    const d = String(g.data_hora).slice(0, 10);
    await c.execute("INSERT INTO lancamentos (data, tipo, categoria, descricao, valor_centavos, partida_id) VALUES (?, 'saida', 'Arbitragem', 'Arbitragem do jogo', 12000, ?)", [d, g.id]);
    if (g.mando === "casa") await c.execute("INSERT INTO lancamentos (data, tipo, categoria, descricao, valor_centavos, partida_id) VALUES (?, 'saida', 'Aluguel de campo', 'Aluguel do campo', 20000, ?)", [d, g.id]);
  }
  // mensalidades: meses antigos quase todos pagos, mês atual metade
  for (const [i, j] of jog.entries()) {
    const isento = i === 0; // goleiro isento, só para mostrar
    const paga = !isento && rnd() < (n === 0 ? 0.5 : 0.85);
    let lancamentoId: number | null = null;
    const pagoEm = paga ? `${c0}-0${1 + Math.floor(rnd() * 9)}` : null;
    if (paga) lancamentoId = await lanc(pagoEm!, "entrada", "Mensalidade", 7500, `Mensalidade ${c0}`, j.id);
    await c.execute(
      "INSERT INTO mensalidades (jogador_id, competencia, valor_centavos, isento, pago_em, lancamento_id) VALUES (?,?,?,?,?,?)",
      [j.id, c0, 7500, isento, pagoEm, lancamentoId],
    );
  }
}

await c.end();
console.log(`Financeiro demo criado: 4 meses de mensalidades para ${jog.length} atletas, custos de jogos e entradas avulsas.`);
