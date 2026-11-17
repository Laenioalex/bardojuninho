---
name: repo-audit
description: Auditar em modo estritamente somente leitura o repositório Bar do Juninho FC, mapear stack, arquivos, riscos e dependências antes de qualquer edição.
---
# Auditoria do repositório — somente leitura

## Quando usar
Na Sprint 00, em retomada após interrupção, antes de migração ou quando há incerteza sobre estado atual.

## Procedimento
1. Ler `AGENTS.md`, `docs/00-LEIA-PRIMEIRO.md`, `docs/10-MCP-SKILLS-AGENTES.md`.
2. Inspecionar `pwd`, árvore de arquivos de forma limitada, `git status`, branch, último commit, manifests, locks, scripts, config por NOME da variável e docs.
3. Identificar stack existente, test commands, DB connection approach SEM acessar secrets, deploy targets sem conectar produção, migrations, entidades e endpoints.
4. Classificar o que é confirmado, presumido e desconhecido; mapear riscos de alteração.
5. Gerar **relatório na resposta**; escrever arquivo apenas quando usuário autorizar explicitamente sair do modo somente leitura.

## Vedações
Não instalar pacotes, `npm install`, `prisma migrate`, `seed`, criar banco, iniciar deploy, apagar arquivos, alterar `.env`, subir servidor com efeitos desconhecidos ou acessar serviços externos sem autorização.

## Saída
Inventário; riscos; aderência ao PRD; perguntas bloqueantes; plano de Sprint 01; lista exata de arquivos para mudança futura; nenhuma modificação realizada.
