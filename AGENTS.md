# Regras do projeto (para pessoas e agentes de IA)

- **Banco = MariaDB/MySQL (Hostinger).** Não use `db.query.*.findFirst/findMany` com `with` do Drizzle: ele gera `LATERAL JOIN`, que o MariaDB não suporta. Use `select().from().innerJoin()/leftJoin()`, como em `src/lib/queries.ts`.
- **Datas** são "hora de parede" de Brasília no formato `YYYY-MM-DD HH:MM:SS`. Use os helpers de `src/lib/format.ts` (`agoraLocal`, `minutosAte`...) e nunca `new Date()` direto para a lógica de jogo.
- **Estatísticas** só em `src/lib/stats.ts`, como funções puras com teste em `stats.test.ts`. As páginas apenas exibem.
- **Toda server action do admin** começa com `await exigirAdmin()`. Ações de acessos e configurações usam `exigirAdmin("admin")`.
- **Formulários do admin** usam `FormAcao` (`src/components/admin/form-acao.tsx`), que mantém os campos preenchidos quando há erro.
- **Imagens** (fotos e escudos) são reduzidas no navegador e guardadas na tabela `imagens`. Trocar uma imagem cria um registro novo, o que permite cache eterno em `/img/[id]`.
- **Mudou o schema?** Rode `npm run db:generate` (gera o SQL em `drizzle/`), **revise o arquivo** e aplique com `npm run db:migrar` (que também atualiza `src/lib/migracoes-geradas.ts`; o site aplica as migrações sozinho ao iniciar, via `src/instrumentation.ts`). **Nunca use `drizzle-kit push`**: ele lê errado o esquema do MariaDB e tenta esvaziar as tabelas. O `db:migrar` recusa TRUNCATE/DROP/DELETE.
- **Financeiro** é só para o papel `admin` (`exigirAdmin("admin")`). Valores sempre em centavos (inteiros), com regras puras em `src/lib/financeiro.ts`.
- **Dados fictícios** só via `scripts/seed-demo.ts`, e nunca em produção.
- **Estrutura:** o site do bar fica em `src/app/(bar)` (rota `/`), o do time em `src/app/(time)` (rotas `/time/...` e `/confirmar`). Links antigos (`/jogos`, `/elenco`...) redirecionam em `next.config.ts`. Papéis: `admin` (tudo), `bar` (só o bar: `exigirAdmin("bar")`) e `editor` (só o time: `exigirAdmin("editor")`, aplicado no layout de `admin/(painel)/(time)` e em cada ação). O admin geral sempre passa.
- **Horário do bar** fica em `bar_horarios` (JSON) e a regra de “aberto agora” (inclusive depois da meia-noite) em `src/lib/bar.ts`, com testes.
- Textos da interface em português do Brasil.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
