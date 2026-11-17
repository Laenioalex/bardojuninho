---
name: implementation-safety
description: Implementar mudanças mínimas e reversíveis numa sprint aprovada, com revisão de diffs, testes e proteção contra alterações fora de escopo.
---
# Implementação controlada

1. Ler `AGENTS.md`, RFs da tarefa, sprint atual e change control.
2. Confirmar baseline com `git status`; registrar arquivos existentes sem sobrescrever trabalho do usuário.
3. Propor diff planejado, dependências, testes e rollback antes de qualquer mudança material.
4. Implementar vertical slice mínima, com migrações aditivas quando necessárias e aprovadas.
5. Executar verificações relevantes e documentar falhas, não esconder erro com mocks ou bypass.
6. Revisar `git diff` procurando mudança incidental, secrets, renomes massivos, arquivos gerados e código morto.
7. Relatar exatamente o implementado; parar ao final da sprint.

Bloqueios: ação destrutiva, projeto fora da pasta, produção, secrets, expansão de escopo, novo serviço pago, RBAC/financeiro sem revisão.
