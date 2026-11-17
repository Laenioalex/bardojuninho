# ADR 0004 — Partidas e publicação

- Estado: ACEITA para a Sprint 04
- Data: 17/11/2026
- Decisor: solicitante

## Decisão

O administrador técnico com MFA gerencia partidas e súmulas. Uma partida nasce agendada e interna. A publicação é uma ação explícita depois da confirmação ou finalização. Alterações de estado em jogos já publicados aparecem no portal.

A data é informada no fuso America/Sao_Paulo e persistida com zona em PostgreSQL. O placar é armazenado na ordem mandante e visitante. O retrospecto interpreta o mando do clube e usa somente resultados finalizados e publicados. A súmula interna associa gols, assistências e cartões a IDs de atletas. O portal exibe data, local, adversário, status e placar.

As mudanças usam versão da partida e bloqueio de linha. Cada gravação tem auditoria de operador e estado anterior e posterior. Correções da súmula finalizada exigem justificativa. Um evento removido permanece registrado como retirado.

## Reversão e pendências

A migração é aditiva. Para voltar à versão anterior, reverta a publicação do código e preserve os registros. A publicação de nomes, a classificação disciplinar, as convocações e as notificações seguem o backlog e as decisões de privacidade do projeto.
