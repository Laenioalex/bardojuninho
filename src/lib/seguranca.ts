/** Regras de segurança do login — funções puras e testadas. */

/* ---------------- Força da senha ---------------- */

const COMUNS = new Set([
  "1234567890", "12345678910", "0123456789", "senha12345", "senha123456", "senhasenha", "qwertyuiop", "asdfghjkl1",
  "abcdefghij", "1111111111", "abc1234567", "password12", "iloveyou12", "brasil2026", "criciuma10", "futebol123",
  "bardojuninho", "juninho123", "juninho2026", "admin12345", "administrador",
]);

export const SENHA_MINIMA = 10;

/** Devolve a mensagem de erro, ou null se a senha for aceitável. */
export function validarSenha(senha: string, contexto: { email?: string; nome?: string } = {}): string | null {
  if (senha.length < SENHA_MINIMA) return `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`;
  if (senha.length > 200) return "Senha longa demais.";
  const s = senha.toLowerCase();
  if (COMUNS.has(s)) return "Essa senha é muito comum. Escolha outra.";
  if (/^(.)\1+$/.test(s)) return "Não use o mesmo caractere repetido.";
  if (/^\d+$/.test(s) && "01234567890123456789".includes(s)) return "Não use números em sequência.";
  const usuario = contexto.email?.split("@")[0]?.toLowerCase();
  if (usuario && usuario.length >= 4 && s.includes(usuario)) return "A senha não pode conter o seu e-mail.";
  return null;
}

/* ---------------- Limite de tentativas (força bruta) ---------------- */

export const JANELA_MIN = 15; // olha as falhas dos últimos 15 minutos
export const MAX_FALHAS_EMAIL = 5; // por conta: protege a senha de uma pessoa
export const MAX_FALHAS_IP = 20; // por endereço: segura robôs testando várias contas

/** Decide se o login deve ser recusado antes mesmo de conferir a senha. */
export function decidirBloqueio(falhas: { email: number; ip: number }) {
  return falhas.email >= MAX_FALHAS_EMAIL || falhas.ip >= MAX_FALHAS_IP;
}

/** Primeiro IP do X-Forwarded-For (a Hostinger fica atrás de um proxy), validado. */
export function ipDoCliente(xff: string | null, xRealIp: string | null) {
  const bruto = (xff?.split(",")[0] ?? xRealIp ?? "").trim();
  return /^[0-9a-fA-F:.]{3,45}$/.test(bruto) ? bruto : "desconhecido";
}
