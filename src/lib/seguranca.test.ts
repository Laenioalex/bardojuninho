import { test } from "node:test";
import assert from "node:assert/strict";
import { decidirBloqueio, ipDoCliente, validarSenha } from "./seguranca";

test("força da senha", () => {
  assert.match(validarSenha("curta")!, /pelo menos 10/);
  assert.match(validarSenha("1234567890")!, /comum/);
  assert.match(validarSenha("aaaaaaaaaaaa")!, /repetido/);
  assert.match(validarSenha("BarDoJuninho")!, /comum/);
  assert.match(validarSenha("juninho.bar.2026", { email: "juninho.bar@gmail.com" })!, /e-mail/);
  assert.equal(validarSenha("espetinho-na-brasa-48"), null);
  assert.equal(validarSenha("trocar-esta-senha"), null);
});

test("bloqueio por excesso de falhas", () => {
  assert.equal(decidirBloqueio({ email: 4, ip: 4 }), false);
  assert.equal(decidirBloqueio({ email: 5, ip: 5 }), true); // 5 erros na mesma conta
  assert.equal(decidirBloqueio({ email: 1, ip: 20 }), true); // robô testando várias contas
});

test("IP do cliente atrás de proxy", () => {
  assert.equal(ipDoCliente("189.1.2.3, 10.0.0.1", null), "189.1.2.3");
  assert.equal(ipDoCliente(null, "2804:14c::1"), "2804:14c::1");
  assert.equal(ipDoCliente("<script>", null), "desconhecido");
  assert.equal(ipDoCliente(null, null), "desconhecido");
});
