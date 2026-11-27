/**
 * Cria (ou redefine a senha de) um administrador.
 * Uso: npm run admin:create -- email@exemplo.com "Nome" "senha-forte-com-10+"
 * Redefinir a senha desconecta todos os aparelhos daquele admin.
 */
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { validarSenha } from "../src/lib/seguranca";
import { configBanco } from "../src/lib/conexao";

const [emailBruto, nome, senha] = process.argv.slice(2);
const email = (emailBruto ?? "").trim().toLowerCase();
if (!email || !nome || !senha) {
  console.error('Uso: npm run admin:create -- email "Nome" "senha"');
  process.exit(1);
}
const fraca = validarSenha(senha, { email, nome });
if (fraca) {
  console.error(`Senha recusada: ${fraca}`);
  process.exit(1);
}

const conn = await mysql.createConnection(configBanco());
const hash = await bcrypt.hash(senha, 12);
await conn.execute(
  `INSERT INTO admins (nome, email, senha_hash, papel) VALUES (?, ?, ?, 'admin')
   ON DUPLICATE KEY UPDATE nome = VALUES(nome), senha_hash = VALUES(senha_hash), ativo = 1, sessao_versao = sessao_versao + 1`,
  [nome, email, hash],
);
await conn.end();
console.log(`Administrador ${email} pronto.`);
