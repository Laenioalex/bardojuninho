---
name: release-readiness
description: Verificar se versão está apta a homologação/publicação, exigindo evidências, backup, rollback e aprovação humana antes do deploy.
---
# Gate de release

Ler `docs/08-OPERACAO-DEPLOY.md`, `docs/07-QUALIDADE-TESTES.md` e change control. Exigir versão/commit/ambiente, checks executados, status de migrations, revisão RBAC/financeiro, logs, monitoramento, teste em mobile, backup/restore e rollback. A saída é um parecer GO / NO-GO justificado. Esta skill **não autoriza nem executa deploy**.
