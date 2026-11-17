# ADR 0007 — Mensalidades e conferências

- Estado: IMPLEMENTADA para revisão da Sprint 07
- Data: 17/11/2026
- Decisor: solicitante, com parâmetros de negócio ainda por preencher

## Decisão técnica

A tesouraria configura regras de mensalidade por categoria de vínculo. Valor e tratamento de mês parcial exigem preenchimento explícito. Uma nova versão tem mês inicial posterior às versões anteriores. O vencimento aceita dias 1 a 28 nesta entrega. A geração é acionada manualmente por mês e categoria e usa o vínculo cadastrado e a regra vigente.

O valor, o devedor e a regra utilizados ficam preservados junto ao título. A unicidade por vínculo e mês protege reprocessamentos. Vínculos repetidos da mesma pessoa, categoria e mês exigem revisão manual antes de gerar. Períodos de vínculo usam fim exclusivo.

A conferência registra saldo observado, saldo calculado até a data e diferença, com referência, operador e horário. Divergências ficam visíveis. Lançamentos retroativos posteriores sinalizam necessidade de nova conferência. O recibo interno identifica a baixa e indica se houve estorno.

## Limites e reversão

O cálculo proporcional e isenções individuais aguardam política específica. A conferência desta entrega compara saldos e deixa a associação individual de linhas de extrato para evolução posterior. As migrações são aditivas. Reverter o código preservando títulos, regras e conferências é o rollback previsto.
