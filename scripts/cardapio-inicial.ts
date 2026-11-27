/**
 * Cria as categorias do cardápio do Bar do Juninho (sem itens e sem preços inventados).
 * Pode rodar em produção: só age se o cardápio estiver vazio.
 * Uso: npm run cardapio:inicial
 * Depois, cadastre os itens e preços em /admin/bar/cardapio.
 */
import mysql from "mysql2/promise";

const CATEGORIAS: [string, string | null][] = [
  ["Espetipão", null],
  ["Espetinho", null],
  ["Porções", "Para dividir com a turma"],
  ["Janta", null],
  ["Hambúrguer", null],
  ["Bebidas", "Cerveja gelada, refrigerante e mais"],
];

const c = await mysql.createConnection(process.env.DATABASE_URL!);
const [[{ n }]] = (await c.query("SELECT COUNT(*) n FROM cardapio_categorias")) as unknown as [[{ n: number }]];
if (Number(n) > 0) {
  console.log("O cardápio já tem categorias. Nada foi alterado.");
  await c.end();
  process.exit(0);
}
for (const [i, [nome, descricao]] of CATEGORIAS.entries())
  await c.execute("INSERT INTO cardapio_categorias (nome, descricao, ordem) VALUES (?,?,?)", [nome, descricao, i + 1]);
await c.end();
console.log(`${CATEGORIAS.length} categorias criadas: ${CATEGORIAS.map((x) => x[0]).join(", ")}.`);
