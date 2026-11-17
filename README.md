# Bar do Juninho FC — pacote mestre de especificação e governança para Codex

**Versão da especificação:** 1.0 (17/11/2026) — conceito inicial; não é software implementado.

Este pacote orienta um **novo site-app/PWA** para Bar do Juninho FC, inspirado apenas conceitualmente nos prints do Bar Central FC Manager e com identidade própria. Inclui a imagem original fornecida, requisitos esportivos, controle de acesso, financeiro, prestação de contas, comunicação WhatsApp e regras de trabalho para agentes.

## Uso recomendado
1. Crie um repositório/pasta **separado** para o Bar do Juninho FC. Se já existir código, **não o sobrescreva**; compare arquivos primeiro e preserve o histórico.
2. Coloque o conteúdo deste pacote na raiz do repositório. `AGENTS.md` deve ficar na raiz. O escudo original está em `assets/`.
3. Leia `AGENTS.md` e `PROMPT-INICIAL-CODEX.md`.
4. Inicie conversa com Codex na raiz e cole integralmente `PROMPT-INICIAL-CODEX.md`.
5. Exija resultado da **Sprint 00 somente leitura**, confira diagnóstico, aprove decisões necessárias e **só então** autorize Sprint 01.
6. Durante implementação, usar uma sprint por vez e auditar o relatório em `templates/RELATORIO-SPRINT.md`.

## Fundação local

Use Node.js 24 LTS e npm. Na raiz do projeto, execute:

```sh
npm ci
npm run dev
```

Abra o endereço local informado pelo Next.js. Antes de revisar uma mudança, execute `npm run lint`, `npm run typecheck` e `npm run build`.

A Hostinger é o destino futuro de hospedagem. A escolha do plano e a configuração de publicação serão definidas antes da homologação. Consulte o [ADR da fundação](docs/adr/0001-stack-fundacao.md).

## Identidade em desenvolvimento

- Aplique `db/migrations/0001-identidade.sql` uma vez em um PostgreSQL local vazio e dedicado ao projeto.
- Defina `DATABASE_URL` para esse banco em loopback, `BETTER_AUTH_URL` para a URL local do app e `BETTER_AUTH_SECRET` com um segredo aleatório de pelo menos 32 caracteres. Mantenha valores fora do Git. Ao executar o comando administrativo, exporte essas variáveis na sessão local.
- Execute `npm run dev -- --hostname 127.0.0.1`. A página de entrada fica em `/entrar`.
- Em ambiente isolado, execute `npm run identity:first-admin -- <email>` para gerar o primeiro convite. Use o código em `/convite` e configure o aplicativo autenticador em `/conta`. Trate o código de convite e os códigos de recuperação do autenticador como credenciais.
- Para simular a entrega de recuperação, use uma conta fictícia e consulte o código na tabela local `identity_local_mail` por destinatário. O código expira após 15 minutos. A entrega externa requer aprovação e configuração antes da publicação.
- Para rodar `npm run test:identity`, use um PostgreSQL descartável em loopback com banco vazio `bar_juninho_identity_test`. O teste aplica a migração e cria os próprios registros fictícios.

Consulte o [ADR de identidade](docs/adr/0002-identidade-e-acesso.md).

## Cadastros internos em desenvolvimento

Após a migração de identidade, aplique `db/migrations/0002-cadastros.sql` no mesmo PostgreSQL local de desenvolvimento. Um administrador com MFA encontra os cadastros em `/admin/cadastros`. Vincule uma pessoa a uma conta de usuário comum para que ela veja seus dados em `/conta`.

Crie as categorias de vínculo conforme a necessidade do clube. A data de encerramento é o primeiro dia fora do vínculo anterior. As mudanças preservam os períodos já registrados.

Para executar `npm run test:registry`, use um PostgreSQL descartável em loopback com banco vazio `bar_juninho_registry_test`. O teste aplica as duas migrações e cria registros fictícios.

Consulte o [ADR de cadastros](docs/adr/0003-cadastros-estruturais.md).

## Partidas e resultados em desenvolvimento

Aplique `db/migrations/0003-partidas.sql` após as migrações de identidade e cadastros. Um administrador com MFA pode agendar em `/admin/partidas`, confirmar e publicar jogos, registrar a súmula interna e corrigir resultados com justificativa. Cadastre temporada e adversário primeiro. O portal exibe jogos publicados e filtra por temporada.

O retrospecto usa somente resultados finalizados e publicados. A home funciona com estados vazios quando `DATABASE_URL` estiver ausente. Use `MATCHES_DEMO=1` apenas em uma instância local com banco de demonstração, para sinalizar dados fictícios.

Para `npm run test:matches`, use um PostgreSQL descartável em loopback com banco vazio `bar_juninho_matches_test`. O teste aplica as três migrações.

## Convocações e área do atleta em desenvolvimento

Aplique `db/migrations/0004-convocacoes.sql` depois da migração de partidas. Um administrador com MFA convoca atletas para jogos confirmados e acompanha as respostas em `/admin/convocacoes`. Atletas com conta vinculada consultam e respondem às próprias convocações em `/atleta` até o início do jogo. A mesma tela mostra estatísticas próprias de súmulas finalizadas.

Para `npm run test:attendance`, use um PostgreSQL descartável em loopback com banco vazio `bar_juninho_attendance_test`. O teste aplica as quatro migrações.

## Financeiro local

Aplique `db/migrations/0005-financeiro.sql` após as demais migrações. Com as variáveis locais exportadas na sessão, use `npm run finance:permission -- <email> treasury grant` ou `approver grant` para atribuir uma permissão a uma conta ativa. Use `revoke` para revogá-la. A conta deverá entrar novamente e configurar MFA em `/conta`.

O financeiro fica em `/financeiro`. Cadastre contas e categorias antes dos títulos. Informe valores como `1234,56`. A aprovação de despesa exige pessoa distinta do criador. As transferências registram movimentações entre contas cadastradas.

Para `npm run test:finance`, use um PostgreSQL descartável em loopback com banco vazio `bar_juninho_finance_test`. O teste aplica identidade e financeiro. Consulte o [ADR financeiro](docs/adr/0006-financeiro-fundacional.md).

## Mensalidades e conferências

Aplique `db/migrations/0006-mensalidades.sql` depois das migrações anteriores. A tesouraria com MFA configura regras e gera cobranças em `/financeiro/mensalidades`. Informe valor, mês inicial de vigência, dia do vencimento entre 1 e 28 e política para vínculos parciais. O mês de referência identifica a cobrança do vínculo. Cada nova vigência preserva os títulos emitidos.

A conferência registra o saldo observado e a diferença para o saldo acumulado do sistema até a data escolhida. Se houver novos lançamentos com efeito no período já conferido, a tela pede nova conferência. Os recibos internos ficam nas baixas em `/financeiro`.

Para `npm run test:monthly`, use um PostgreSQL descartável em loopback com banco vazio `bar_juninho_monthly_test`.

## Prestação de contas

Aplique `db/migrations/0007-prestacoes.sql` após as migrações anteriores. Em `/financeiro/prestacoes`, a tesouraria prepara um período em base de caixa e escolhe os destinatários entre contas com vínculo vigente. Uma pessoa com permissão de aprovação, distinta de quem preparou, revisa e aprova a versão e depois confirma sua publicação.

Os destinatários consultam `/prestacoes` com a própria sessão e usam o botão de impressão para salvar em PDF. Nomes das contas e observações internas ficam restritos aos operadores financeiros. Alteração dos lançamentos antes da publicação exige uma nova versão. Retificações preservam as versões históricas.

Para `npm run test:statements`, use PostgreSQL descartável em loopback com banco vazio `bar_juninho_statements_test`. O teste aplica as migrações necessárias e usa contas fictícias.

## Comunicação manual

Aplique `db/migrations/0008-comunicacao.sql`. Cada conta consulta os próprios avisos e registra ou revoga consentimento para WhatsApp em `/comunicados`. A administração com MFA cria modelos e comunicados para destinatários explícitos em `/admin/comunicados`.

Um modelo aceita `{nome}`, `{data}`, `{local}`, `{adversario}`, `{vencimento}`, `{valor}` e `{periodo}`. Os valores devem ser preenchidos pelo operador. A preparação exige autorização do destinatário. O botão de abertura verifica a autorização novamente e abre o link suportado pelo WhatsApp. O operador confirma o envio no aplicativo externo. A trilha registra preparado e aberto.

Para `npm run test:communication`, use PostgreSQL descartável em loopback com banco vazio `bar_juninho_communication_test`. O teste usa números fictícios e verifica somente a construção dos links.

## Conteúdo
- `AGENTS.md`: regras invariantes e segurança do agente.
- `PROMPT-INICIAL-CODEX.md`: instrução inicial de auditoria, sem escrita.
- `docs/00-LEIA-PRIMEIRO.md`: onboarding e disciplina operacional.
- `docs/01-VISAO-E-ESCOPO.md`: produto, personas, jornadas e prioridades.
- `docs/02-ARQUITETURA-E-DADOS.md`: domínios, modelo conceitual, APIs e migrations.
- `docs/03-REQUISITOS-FUNCIONAIS.md`: RFs rastreáveis.
- `docs/04-SEGURANCA-E-PERMISSOES.md`: RBAC e privacidade.
- `docs/05-FINANCEIRO-E-PRESTACAO.md`: precisão, saldos, baixa, estorno, fechamento e transparência.
- `docs/06-UX-E-DESIGN.md`: telas, marca, UX mobile e PWA.
- `docs/07-QUALIDADE-TESTES.md`: casos nomeados e gates.
- `docs/08-OPERACAO-DEPLOY.md`: ambientes, backup, release e incidentes.
- `docs/09-BACKLOG-SPRINTS.md`: plano progressivo Sprint 00–10.
- `docs/10-MCP-SKILLS-AGENTES.md`: funções especializadas, MCP e controles.
- `docs/11-CONTROLE-DE-MUDANCAS.md`: níveis de risco e mudanças aprovadas.
- `docs/DECISOES-PENDENTES.md`: parâmetros ainda não definidos.
- `.agents/skills/*/SKILL.md`: 5 skills portáveis de leitura e verificação.
- `templates/*`: relatório e solicitação de mudança.
- `assets/escudo-original-bar-do-juninho.jpeg`: **arquivo original do usuário, não modificar**.

## Garantias e limites
Arquivos de governança reduzem desvios, mas **não impedem tecnicamente todas as ações de um agente**. É necessário combinar com sandbox, aprovações, branch protection, permissões mínimas, backups e revisão humana. As skills são arquivos de instrução, não executáveis nem integrações MCP instaladas. Comandos e versões do Codex variam; sempre confirmar nas docs oficiais.

## Referências técnicas verificadas
- https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex
- https://developers.openai.com/resources/docs-mcp
- https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra
- https://developers.openai.com/pt-BR/docs/sandboxing
- https://developers.openai.com/api/docs/guides/tools-skills

**Observação:** sem acesso ao código real do projeto, nenhuma decisão arquitetural foi validada nem atividade de desenvolvimento executada.
