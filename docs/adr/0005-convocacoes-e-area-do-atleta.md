# ADR 0005 — Convocações e área do atleta

- Estado: ACEITA para a Sprint 05
- Data: 17/11/2026
- Decisor: solicitante

## Decisão

O administrador técnico com MFA convoca atletas para partidas confirmadas antes do início do jogo. Cada convocação é única por partida e atleta. A conta vinculada ao atleta pode ver e alterar somente a própria resposta até o horário de início. A partida precisa estar confirmada no momento da gravação.

A confirmação registra intenção de comparecer. Em caso de adiamento, o sistema mantém as respostas e consulta a situação e o horário atual do jogo para decidir se pode receber alterações. A verificação do prazo usa o relógio do PostgreSQL dentro da transação. Versões impedem que uma resposta concorrente sobrescreva a anterior sem atualizar a tela.

O atleta vê seus gols, assistências e cartões de súmulas finalizadas, com filtro por temporada. O administrador com MFA vê o ranking nominal interno. Eventos retirados e jogos em andamento ficam fora da contagem. Respostas, nomes e ranking ficam em rotas privadas.

## Reversão

A migração é aditiva. Reverta o código e preserve convocações, respostas e a auditoria em caso de rollback. A presença efetiva, a disciplina e notificações aguardam as respectivas regras de negócio.
