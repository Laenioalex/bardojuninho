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
