# ADR 0009 — Comunicação manual

- Estado: IMPLEMENTADA para revisão da Sprint 09
- Data: 17/11/2026
- Decisor: solicitante, com destinatários e consentimentos configurados na operação

## Decisão

A administração com MFA cria modelos e comunicados internos. Cada comunicado define seus destinatários entre contas ativas. O conteúdo é persistido e apresentado como texto. Um modelo aceita somente as variáveis documentadas e exige preenchimento dos campos utilizados.

Cada titular registra o próprio número e autoriza avisos do clube por WhatsApp. A revogação remove o número da preferência atual e bloqueia novas aberturas, inclusive de mensagens preparadas anteriormente. O administrador consulta a existência da autorização e obtém o link somente na ação explícita de abertura.

A trilha registra preparado e abertura solicitada. O envio depende da ação humana no WhatsApp. A implementação gera links e opera com os recursos locais do projeto. Os testes usam números fictícios e verificam as URLs sem acessá-las.

## Limites e reversão

Segmentação automática por temporada e API oficial requerem evolução própria. Avisos já disponibilizados preservam os destinatários originais. A migração é aditiva. Para reverter, reverta o código e preserve os comunicados e a trilha. Excluir a preferência de contato atual pode ser feito pelo próprio titular ao revogar sua autorização.
