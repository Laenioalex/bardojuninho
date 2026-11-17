# ADR 0008 — Prestação de contas

- Estado: IMPLEMENTADA para revisão da Sprint 08
- Data: 17/11/2026
- Decisor: solicitante, com escolha de destinatários em cada preparação

## Decisão

A prestação usa base de caixa e período explícito. A tesouraria prepara o snapshot. Um aprovador distinto revisa, aprova e confirma a publicação. O snapshot contém destinatários, período, totais por conta e consolidado. Um checksum SHA-256 identifica o conteúdo. Lançamentos que afetem o fechamento invalidam a aprovação ou publicação pendente, exigindo uma nova versão.

Os destinatários são contas ativas com vínculo vigente, escolhidas explicitamente pela tesouraria e incluídas na revisão do aprovador. A consulta verifica sessão, destinatário, publicação e vínculo atual. O DTO do destinatário remove nomes de contas, operadores e observações internas. O usuário pode salvar esse relatório em PDF pela impressão do navegador.

A edição do snapshot é bloqueada. Cada retificação registra motivo, versão anterior e nova aprovação. Os dados históricos seguem disponíveis conforme as permissões atuais.

## Limites e reversão

Reconhecimento por competência, anexos e divulgação anônima dependem de definições próprias. A instalação de pdf-lib foi rejeitada pela revisão automática de permissões. A impressão do navegador utiliza o relatório autorizado, com estilos próprios para papel A4. A publicação é restrita às contas selecionadas. Reverter o código preservando as tabelas e versões é o rollback previsto.
