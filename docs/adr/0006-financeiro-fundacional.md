# ADR 0006 — Financeiro fundacional

- Estado: ACEITA para a Sprint 06
- Data: 17/11/2026
- Decisor: solicitante

## Decisão

Permissões de tesouraria e aprovação são atribuídas explicitamente por comando local a contas ativas. Atribuição e revogação encerram as sessões existentes. A permissão financeira exige MFA e uma nova sessão verificada. O administrador técnico continua sujeito à atribuição explícita.

Contas e categorias são cadastradas pelo responsável. O saldo inicial das contas novas é zero. A importação de saldos anteriores depende de conciliação e aprovação próprias. Valores são BIGINT em centavos, interpretados por BigInt na aplicação. A edição de títulos e os ajustes de competência serão tratados em etapas posteriores.

A despesa nasce pendente e requer aprovação de pessoa distinta do criador antes de uma baixa. A baixa pode ser parcial. O estorno integral da baixa preserva o original e reabre o valor correspondente do título. A transferência gera duas entradas correlacionadas.

Cada envio tem UUID e payload persistidos para retries idempotentes. A primeira versão serializa gravações financeiras por bloqueio transacional. Operações, baixas, estornos e entradas possuem proteção de imutabilidade no banco. Os testes usam contas fictícias e PostgreSQL descartável.

## Limitações e reversão

Comprovantes, importação de saldo inicial, cancelamento, mensalidades, conciliação, competência contábil e prestação publicada dependem das próximas decisões e sprints. Os dados desta etapa representam registros manuais. Reverter o código preservando as tabelas é o rollback previsto.
