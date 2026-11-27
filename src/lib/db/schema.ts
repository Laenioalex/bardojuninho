import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  date,
  datetime,
  timestamp,
  mysqlEnum,
  customType,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { relations, sql } from "drizzle-orm";

const mediumblob = customType<{ data: Buffer }>({
  dataType: () => "mediumblob",
});

const criadoEm = () => timestamp("criado_em").notNull().default(sql`CURRENT_TIMESTAMP`);

/* ---------- Acesso ---------- */

export const admins = mysqlTable("admins", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  email: varchar("email", { length: 190 }).notNull().unique(),
  senhaHash: varchar("senha_hash", { length: 100 }).notNull(),
  papel: mysqlEnum("papel", ["admin", "editor", "bar"]).notNull().default("editor"),
  ativo: boolean("ativo").notNull().default(true),
  // muda a cada troca de senha / "sair de todos": invalida as sessões antigas
  sessaoVersao: int("sessao_versao").notNull().default(0),
  criadoEm: criadoEm(),
});

/** Registro de tentativas de login (limite contra força bruta e histórico de acessos). */
export const acessosAdmin = mysqlTable(
  "acessos_admin",
  {
    id: int("id").autoincrement().primaryKey(),
    email: varchar("email", { length: 190 }).notNull(),
    adminId: int("admin_id").references(() => admins.id, { onDelete: "set null" }),
    ip: varchar("ip", { length: 45 }).notNull(),
    userAgent: varchar("user_agent", { length: 200 }),
    sucesso: boolean("sucesso").notNull(),
    criadoEm: datetime("criado_em", { mode: "string" }).notNull(),
  },
  (t) => [index("acessos_ip_idx").on(t.ip, t.criadoEm), index("acessos_email_idx").on(t.email, t.criadoEm)],
);

/* ---------- Configuração do clube (chave/valor) ---------- */

export const configuracoes = mysqlTable("configuracoes", {
  chave: varchar("chave", { length: 60 }).primaryKey(),
  valor: text("valor").notNull(),
});

/* ---------- Imagens (fotos e escudos ficam no banco: backup único) ---------- */

export const imagens = mysqlTable("imagens", {
  id: int("id").autoincrement().primaryKey(),
  mime: varchar("mime", { length: 40 }).notNull(),
  dados: mediumblob("dados").notNull(),
  criadoEm: criadoEm(),
});

/* ---------- Cadastros ---------- */

export const POSICOES = ["GOL", "LAT", "ZAG", "VOL", "MEI", "ATA"] as const;

export const jogadores = mysqlTable("jogadores", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  apelido: varchar("apelido", { length: 60 }),
  numero: int("numero"),
  posicao: mysqlEnum("posicao", POSICOES),
  fotoId: int("foto_id").references(() => imagens.id, { onDelete: "set null" }),
  nascimento: date("nascimento", { mode: "string" }),
  whatsapp: varchar("whatsapp", { length: 20 }),
  ativo: boolean("ativo").notNull().default(true),
  desde: date("desde", { mode: "string" }),
  obs: text("obs"),
  criadoEm: criadoEm(),
});

export const locais = mysqlTable("locais", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  endereco: varchar("endereco", { length: 255 }),
  bairro: varchar("bairro", { length: 80 }),
  cidade: varchar("cidade", { length: 80 }),
  mapsUrl: varchar("maps_url", { length: 500 }),
  tipoCampo: varchar("tipo_campo", { length: 40 }),
  obs: text("obs"),
  criadoEm: criadoEm(),
});

export const adversarios = mysqlTable("adversarios", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  escudoId: int("escudo_id").references(() => imagens.id, { onDelete: "set null" }),
  bairro: varchar("bairro", { length: 80 }),
  cidade: varchar("cidade", { length: 80 }),
  contatoNome: varchar("contato_nome", { length: 120 }),
  contatoWhatsapp: varchar("contato_whatsapp", { length: 20 }),
  localId: int("local_id").references(() => locais.id, { onDelete: "set null" }),
  obs: text("obs"),
  criadoEm: criadoEm(),
});

export const competicoes = mysqlTable("competicoes", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  tipo: mysqlEnum("tipo", ["amistoso", "campeonato", "copa", "festival"]).notNull().default("amistoso"),
  criadoEm: criadoEm(),
});

/* ---------- Partidas ---------- */

export const partidas = mysqlTable(
  "partidas",
  {
    id: int("id").autoincrement().primaryKey(),
    dataHora: datetime("data_hora", { mode: "string" }).notNull(),
    adversarioId: int("adversario_id")
      .notNull()
      .references(() => adversarios.id, { onDelete: "restrict" }),
    localId: int("local_id").references(() => locais.id, { onDelete: "set null" }),
    competicaoId: int("competicao_id").references(() => competicoes.id, { onDelete: "set null" }),
    mando: mysqlEnum("mando", ["casa", "fora", "neutro"]).notNull().default("casa"),
    status: mysqlEnum("status", ["agendada", "finalizada", "cancelada"]).notNull().default("agendada"),
    golsPro: int("gols_pro"),
    golsContra: int("gols_contra"),
    arbitro: varchar("arbitro", { length: 120 }),
    melhorEmCampoId: int("melhor_em_campo_id").references(() => jogadores.id, { onDelete: "set null" }),
    resumo: text("resumo"),
    obs: text("obs"),
    criadoEm: criadoEm(),
  },
  (t) => [index("partidas_data_idx").on(t.dataHora), index("partidas_adv_idx").on(t.adversarioId)],
);

export const participacoes = mysqlTable(
  "participacoes",
  {
    partidaId: int("partida_id")
      .notNull()
      .references(() => partidas.id, { onDelete: "cascade" }),
    jogadorId: int("jogador_id")
      .notNull()
      .references(() => jogadores.id, { onDelete: "cascade" }),
    convocado: boolean("convocado").notNull().default(true),
    resposta: mysqlEnum("resposta", ["pendente", "confirmado", "recusou"]).notNull().default("pendente"),
    jogou: boolean("jogou").notNull().default(false),
    titular: boolean("titular").notNull().default(false),
    token: varchar("token", { length: 40 }).notNull(),
    respondidoEm: datetime("respondido_em", { mode: "string" }),
  },
  (t) => [primaryKey({ columns: [t.partidaId, t.jogadorId] }), uniqueIndex("participacoes_token_idx").on(t.token)],
);

/**
 * Eventos da súmula.
 * - gol: jogadorId = autor (null se gol contra do adversário), assistenteId opcional
 * - amarelo / vermelho: jogadorId obrigatório
 */
export const eventos = mysqlTable(
  "eventos",
  {
    id: int("id").autoincrement().primaryKey(),
    partidaId: int("partida_id")
      .notNull()
      .references(() => partidas.id, { onDelete: "cascade" }),
    tipo: mysqlEnum("tipo", ["gol", "amarelo", "vermelho"]).notNull(),
    jogadorId: int("jogador_id").references(() => jogadores.id, { onDelete: "set null" }),
    assistenteId: int("assistente_id").references(() => jogadores.id, { onDelete: "set null" }),
    minuto: int("minuto"),
    penalti: boolean("penalti").notNull().default(false),
    golContra: boolean("gol_contra").notNull().default(false),
    criadoEm: criadoEm(),
  },
  (t) => [index("eventos_partida_idx").on(t.partidaId)],
);

/* ---------- Financeiro (simples: caixa + mensalidades) ---------- */

export const CATEGORIAS_ENTRADA = ["Mensalidade", "Saldo inicial", "Patrocínio", "Rifa / evento", "Doação", "Outras entradas"] as const;
export const CATEGORIAS_SAIDA = ["Arbitragem", "Aluguel de campo", "Uniforme / material", "Inscrição", "Confraternização", "Outras saídas"] as const;

/** Livro-caixa. Valores sempre positivos, em centavos; o tipo define o sinal. */
export const lancamentos = mysqlTable(
  "lancamentos",
  {
    id: int("id").autoincrement().primaryKey(),
    data: date("data", { mode: "string" }).notNull(),
    tipo: mysqlEnum("tipo", ["entrada", "saida"]).notNull(),
    categoria: varchar("categoria", { length: 40 }).notNull(),
    descricao: varchar("descricao", { length: 200 }),
    valorCentavos: int("valor_centavos").notNull(),
    jogadorId: int("jogador_id").references(() => jogadores.id, { onDelete: "set null" }),
    partidaId: int("partida_id").references(() => partidas.id, { onDelete: "set null" }),
    criadoPor: int("criado_por").references(() => admins.id, { onDelete: "set null" }),
    criadoEm: criadoEm(),
  },
  (t) => [index("lancamentos_data_idx").on(t.data)],
);

/** Uma linha por jogador por mês. Pagar cria o lançamento de entrada correspondente. */
export const mensalidades = mysqlTable(
  "mensalidades",
  {
    id: int("id").autoincrement().primaryKey(),
    jogadorId: int("jogador_id")
      .notNull()
      .references(() => jogadores.id, { onDelete: "cascade" }),
    competencia: varchar("competencia", { length: 7 }).notNull(), // "2026-03"
    valorCentavos: int("valor_centavos").notNull(),
    isento: boolean("isento").notNull().default(false),
    pagoEm: date("pago_em", { mode: "string" }),
    lancamentoId: int("lancamento_id").references(() => lancamentos.id, { onDelete: "set null" }),
    criadoEm: criadoEm(),
  },
  (t) => [uniqueIndex("mensalidades_jogador_mes_idx").on(t.jogadorId, t.competencia)],
);

/* ---------- Bar: cardápio e galeria ---------- */

export const cardapioCategorias = mysqlTable("cardapio_categorias", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 80 }).notNull(),
  descricao: varchar("descricao", { length: 200 }),
  ordem: int("ordem").notNull().default(0),
  ativa: boolean("ativa").notNull().default(true),
  criadoEm: criadoEm(),
});

export const cardapioItens = mysqlTable(
  "cardapio_itens",
  {
    id: int("id").autoincrement().primaryKey(),
    categoriaId: int("categoria_id")
      .notNull()
      .references(() => cardapioCategorias.id, { onDelete: "cascade" }),
    nome: varchar("nome", { length: 120 }).notNull(),
    descricao: varchar("descricao", { length: 300 }),
    precoCentavos: int("preco_centavos"), // null = "consulte"
    fotoId: int("foto_id").references(() => imagens.id, { onDelete: "set null" }),
    destaque: boolean("destaque").notNull().default(false),
    disponivel: boolean("disponivel").notNull().default(true),
    ordem: int("ordem").notNull().default(0),
    criadoEm: criadoEm(),
  },
  (t) => [index("cardapio_itens_cat_idx").on(t.categoriaId)],
);

export const galeria = mysqlTable("galeria", {
  id: int("id").autoincrement().primaryKey(),
  imagemId: int("imagem_id")
    .notNull()
    .references(() => imagens.id, { onDelete: "cascade" }),
  legenda: varchar("legenda", { length: 120 }),
  ordem: int("ordem").notNull().default(0),
  criadoEm: criadoEm(),
});

/* ---------- Relações ---------- */

export const partidasRelations = relations(partidas, ({ one, many }) => ({
  adversario: one(adversarios, { fields: [partidas.adversarioId], references: [adversarios.id] }),
  local: one(locais, { fields: [partidas.localId], references: [locais.id] }),
  competicao: one(competicoes, { fields: [partidas.competicaoId], references: [competicoes.id] }),
  melhorEmCampo: one(jogadores, { fields: [partidas.melhorEmCampoId], references: [jogadores.id] }),
  eventos: many(eventos),
  participacoes: many(participacoes),
}));

export const eventosRelations = relations(eventos, ({ one }) => ({
  partida: one(partidas, { fields: [eventos.partidaId], references: [partidas.id] }),
  jogador: one(jogadores, { fields: [eventos.jogadorId], references: [jogadores.id], relationName: "autor" }),
  assistente: one(jogadores, {
    fields: [eventos.assistenteId],
    references: [jogadores.id],
    relationName: "assistente",
  }),
}));

export const participacoesRelations = relations(participacoes, ({ one }) => ({
  partida: one(partidas, { fields: [participacoes.partidaId], references: [partidas.id] }),
  jogador: one(jogadores, { fields: [participacoes.jogadorId], references: [jogadores.id] }),
}));

export const adversariosRelations = relations(adversarios, ({ one, many }) => ({
  local: one(locais, { fields: [adversarios.localId], references: [locais.id] }),
  partidas: many(partidas),
}));

export const jogadoresRelations = relations(jogadores, ({ many }) => ({
  gols: many(eventos, { relationName: "autor" }),
  assistencias: many(eventos, { relationName: "assistente" }),
  participacoes: many(participacoes),
}));

export type Jogador = typeof jogadores.$inferSelect;
export type Adversario = typeof adversarios.$inferSelect;
export type Local = typeof locais.$inferSelect;
export type Competicao = typeof competicoes.$inferSelect;
export type Partida = typeof partidas.$inferSelect;
export type Evento = typeof eventos.$inferSelect;
export type Participacao = typeof participacoes.$inferSelect;
export type Lancamento = typeof lancamentos.$inferSelect;
export type Mensalidade = typeof mensalidades.$inferSelect;
export type CategoriaCardapio = typeof cardapioCategorias.$inferSelect;
export type ItemCardapio = typeof cardapioItens.$inferSelect;
