/**
 * Dados FICTÍCIOS para testar o site localmente. Nunca rode em produção.
 * Uso: npm run db:seed            (só roda com o banco vazio)
 */
import { randomBytes } from "node:crypto";
import mysql from "mysql2/promise";

if (process.env.NODE_ENV === "production") {
  console.error("Seed de demonstração bloqueado em produção.");
  process.exit(1);
}

const c = await mysql.createConnection(process.env.DATABASE_URL!);
const [[{ n }]] = (await c.query("SELECT COUNT(*) AS n FROM jogadores")) as unknown as [[{ n: number }]];
if (Number(n) > 0) {
  console.error("O banco já tem jogadores. Seed cancelado para não misturar dados.");
  process.exit(1);
}

const nomes: [string, string | null, number, string][] = [
  ["Goleiro Demo", "Paredão", 1, "GOL"],
  ["Lateral Direito Demo", "Lelo", 2, "LAT"],
  ["Zagueiro Um Demo", "Xerife", 3, "ZAG"],
  ["Zagueiro Dois Demo", "Muralha", 4, "ZAG"],
  ["Volante Um Demo", "Pitbull", 5, "VOL"],
  ["Lateral Esquerdo Demo", "Canhota", 6, "LAT"],
  ["Meia Direita Demo", "Maestro", 7, "MEI"],
  ["Volante Dois Demo", "Motorzinho", 8, "VOL"],
  ["Centroavante Demo", "Matador", 9, "ATA"],
  ["Meia Armador Demo", "Camisa 10", 10, "MEI"],
  ["Ponta Demo", "Foguete", 11, "ATA"],
  ["Reserva Um Demo", "Coringa", 12, "MEI"],
  ["Reserva Dois Demo", "Tanque", 13, "ATA"],
  ["Reserva Três Demo", null, 14, "ZAG"],
];
const jog: number[] = [];
for (const [nome, apelido, numero, posicao] of nomes) {
  const nasc = `19${85 + (numero % 12)}-${String((numero % 12) + 1).padStart(2, "0")}-${String(numero + 5).padStart(2, "0")}`;
  const [r] = (await c.execute("INSERT INTO jogadores (nome, apelido, numero, posicao, nascimento, ativo, desde) VALUES (?,?,?,?,?,1,'2024-01-15')", [nome, apelido, numero, posicao, nasc])) as unknown as [{ insertId: number }];
  jog.push(r.insertId);
}

const locais: number[] = [];
for (const [nome, bairro, tipo] of [["Campo do Bar (demo)", "Centro", "Society"], ["Estádio da Várzea (demo)", "Vila Nova", "Campo (grama natural)"], ["Arena Sintética (demo)", "Jardim", "Campo (sintético)"]]) {
  const [r] = (await c.execute("INSERT INTO locais (nome, bairro, cidade, tipo_campo, maps_url) VALUES (?,?,?,?,?)", [nome, bairro, "Cidade Demo", tipo, "https://maps.google.com"])) as unknown as [{ insertId: number }];
  locais.push(r.insertId);
}

const advs: number[] = [];
for (const [i, nome] of ["Unidos da Esquina FC", "Botequim United", "Real Churrasco", "Atlético Pastel", "Sport Clube Resenha"].entries()) {
  const [r] = (await c.execute("INSERT INTO adversarios (nome, bairro, cidade, contato_nome, local_id) VALUES (?,?,?,?,?)", [nome, `Bairro ${i + 1}`, "Cidade Demo", `Contato ${i + 1}`, locais[i % 3]])) as unknown as [{ insertId: number }];
  advs.push(r.insertId);
}
const [rc] = (await c.execute("INSERT INTO competicoes (nome, tipo) VALUES ('Copa dos Bares (demo)', 'copa')")) as unknown as [{ insertId: number }];

// gerador determinístico
let semente = 7;
const rnd = () => ((semente = (semente * 9301 + 49297) % 233280) / 233280);
const escolhe = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const tok = () => randomBytes(18).toString("base64url");

const ano = new Date().getFullYear();
const datas: string[] = [];
for (let a = ano - 1; a <= ano; a++) for (let m = 1; m <= 12; m += 1) for (const d of [7, 21]) datas.push(`${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")} 15:00:00`);
const hoje = new Date().toISOString().slice(0, 10);
const passadas = datas.filter((d) => d.slice(0, 10) < hoje).slice(-30);
const futuras = datas.filter((d) => d.slice(0, 10) >= hoje).slice(0, 3);

for (const dh of passadas) {
  const adv = escolhe(advs);
  const mando = rnd() < 0.55 ? "casa" : "fora";
  const gp = Math.floor(rnd() * 5);
  const gc = Math.floor(rnd() * 3.5);
  const [r] = (await c.execute(
    "INSERT INTO partidas (data_hora, adversario_id, local_id, competicao_id, mando, status, gols_pro, gols_contra) VALUES (?,?,?,?,?, 'finalizada', ?, ?)",
    [dh, adv, mando === "casa" ? locais[0] : escolhe(locais), rnd() < 0.3 ? rc.insertId : null, mando, gp, gc],
  )) as unknown as [{ insertId: number }];
  const pid = r.insertId;
  const elenco = [...jog].sort(() => rnd() - 0.5).slice(0, 11 + Math.floor(rnd() * 3));
  if (!elenco.includes(jog[0])) elenco[0] = jog[0];
  for (const j of elenco) await c.execute("INSERT INTO participacoes (partida_id, jogador_id, convocado, resposta, jogou, token) VALUES (?,?,1,'confirmado',1,?)", [pid, j, tok()]);
  const atacantes = elenco.filter((j) => j !== jog[0]);
  const pesos = atacantes.flatMap((j) => (j === jog[8] ? [j, j, j, j] : j === jog[9] || j === jog[10] ? [j, j, j] : [j]));
  for (let g = 0; g < gp; g++) {
    const autor = escolhe(pesos);
    const assist = rnd() < 0.6 ? escolhe(atacantes.filter((x) => x !== autor)) : null;
    await c.execute("INSERT INTO eventos (partida_id, tipo, jogador_id, assistente_id, minuto) VALUES (?, 'gol', ?, ?, ?)", [pid, autor, assist, 5 + Math.floor(rnd() * 85)]);
  }
  if (rnd() < 0.6) await c.execute("INSERT INTO eventos (partida_id, tipo, jogador_id, minuto) VALUES (?, 'amarelo', ?, ?)", [pid, escolhe(elenco), Math.floor(rnd() * 90)]);
  if (rnd() < 0.08) await c.execute("INSERT INTO eventos (partida_id, tipo, jogador_id, minuto) VALUES (?, 'vermelho', ?, ?)", [pid, escolhe(elenco), Math.floor(rnd() * 90)]);
  await c.execute("UPDATE partidas SET melhor_em_campo_id = ? WHERE id = ?", [escolhe(atacantes), pid]);
}

for (const dh of futuras) {
  const [r] = (await c.execute("INSERT INTO partidas (data_hora, adversario_id, local_id, mando, status) VALUES (?,?,?, 'casa', 'agendada')", [dh, escolhe(advs), locais[0]])) as unknown as [{ insertId: number }];
  for (const j of jog.slice(0, 12)) await c.execute("INSERT INTO participacoes (partida_id, jogador_id, convocado, resposta, token) VALUES (?,?,1,?,?)", [r.insertId, j, escolhe(["pendente", "confirmado", "confirmado", "recusou"]), tok()]);
}

await c.end();
console.log(`Demo criada: ${jog.length} jogadores, ${advs.length} adversários, ${passadas.length} jogos finalizados, ${futuras.length} agendados.`);
