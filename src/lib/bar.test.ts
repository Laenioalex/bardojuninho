import { test } from "node:test";
import assert from "node:assert/strict";
import { diaDe, estadoAgora, lerHorarios, resumoHorarios } from "./bar";

// 2026-11-27 é sexta-feira
const h = lerHorarios(
  JSON.stringify({
    ter: { abre: "18:00", fecha: "23:00" },
    qua: { abre: "18:00", fecha: "23:00" },
    qui: { abre: "18:00", fecha: "23:00" },
    sex: { abre: "18:00", fecha: "02:00" },
    sab: { abre: "14:00", fecha: "02:00" },
    dom: { abre: "10:00", fecha: "20:00" },
    seg: null,
  }),
);

test("dia da semana", () => {
  assert.equal(diaDe("2026-11-27 10:00:00"), "sex");
  assert.equal(diaDe("2026-11-30"), "seg");
});

test("aberto, fechado e virada da meia-noite", () => {
  assert.deepEqual(estadoAgora(h, "2026-11-27 17:00:00"), { aberto: false, texto: "Fechado · abre hoje às 18:00" });
  assert.equal(estadoAgora(h, "2026-11-27 21:30:00").aberto, true);
  assert.equal(estadoAgora(h, "2026-11-27 23:59:00").aberto, true); // sexta vira a noite
  assert.deepEqual(estadoAgora(h, "2026-11-28 01:30:00"), { aberto: true, texto: "Aberto agora · fecha às 02:00" }); // madrugada de sábado
  assert.equal(estadoAgora(h, "2026-11-28 03:00:00").aberto, false);
  assert.equal(estadoAgora(h, "2026-11-30 12:00:00").texto, "Fechado · abre amanhã às 18:00"); // segunda fechado
  assert.equal(estadoAgora(h, "2026-11-26 23:30:00").aberto, false); // quinta fecha 23h
});

test("sem horários e JSON inválido", () => {
  assert.equal(estadoAgora(lerHorarios(""), "2026-11-27 20:00:00").texto, "Horários a confirmar");
  assert.equal(estadoAgora(lerHorarios("{lixo"), "2026-11-27 20:00:00").aberto, false);
  assert.equal(lerHorarios(JSON.stringify({ sex: { abre: "25:00", fecha: "02:00" } })).sex, null);
});

test("resumo agrupa dias iguais", () => {
  assert.deepEqual(resumoHorarios(h), [
    { dias: "Seg", horario: "Fechado" },
    { dias: "Ter a Qui", horario: "18:00–23:00" },
    { dias: "Sex", horario: "18:00–02:00" },
    { dias: "Sáb", horario: "14:00–02:00" }, // sábado abre mais cedo: não agrupa
    { dias: "Dom", horario: "10:00–20:00" },
  ]);
});

test("emoji por categoria", async () => {
  const { emojiCategoria } = await import("./bar");
  assert.equal(emojiCategoria("Espetipão"), "🥖");
  assert.equal(emojiCategoria("Espetinho"), "🍢");
  assert.equal(emojiCategoria("Hambúrguer"), "🍔");
  assert.equal(emojiCategoria("Porções"), "🍟");
  assert.equal(emojiCategoria("Janta"), "🍽️");
  assert.equal(emojiCategoria("Bebidas"), "🍺");
});
