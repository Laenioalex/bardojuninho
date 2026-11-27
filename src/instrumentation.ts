/**
 * Roda uma vez quando o servidor do site inicia:
 * cria/atualiza as tabelas, o segredo de sessão, as categorias do cardápio e o primeiro admin.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { default: mysql } = await import("mysql2/promise");
  const { configBanco } = await import("./lib/conexao");
  const { prepararBanco } = await import("./lib/inicializacao");
  const log = (m: string) => console.log(`[inicialização] ${m}`);
  let conn;
  try {
    conn = await mysql.createConnection(configBanco());
    await prepararBanco(conn, log);
    log("banco pronto ✔");
  } catch (e) {
    // não derruba o site: o erro aparece no log da Hostinger para corrigir
    console.error(`[inicialização] ERRO: ${(e as Error).message}`);
  } finally {
    await conn?.end().catch(() => {});
  }
}
