# ADR 0002 — Identidade e acesso local

- Estado: ACEITA para a Sprint 02
- Data: 17/11/2026
- Decisor: solicitante

## Contexto

A fundação pública precisa de acesso individual e revogável antes de receber cadastros ou operações do clube. A aprovação abrange ambiente local, contas fictícias e os papéis administrador técnico e usuário comum.

## Alternativas avaliadas

- Better Auth com PostgreSQL oferece gestão de sessão, credenciais, recuperação e segundo fator dentro da stack existente.
- Um serviço gerenciado de identidade acrescentaria decisões de conta, integração externa e tratamento de dados antes da homologação.

## Decisão

Usar Better Auth com PostgreSQL local e sessões persistidas. Guardar somente o hash do convite, limitar sua validade a 24 horas e consumir o convite na mesma transação que ativa a conta. O usuário comum acessa apenas a própria conta. O administrador técnico usa MFA para convidar usuários comuns, revogar sessões, suspender contas e ver eventos de acesso. O primeiro administrador é criado por convite emitido localmente.

O código de redefinição fica disponível em uma caixa isolada no banco local e expira após 15 minutos. A recuperação revoga sessões anteriores. O administrador pode usar códigos de recuperação do autenticador emitidos durante a configuração. A matriz de permissões financeiras e a entrega de e-mail em homologação e produção exigem decisões próprias.

## Riscos e reversão

Credenciais e sessões dependem do banco local. A migração é aditiva e o teste aplica o schema a um banco descartável. Para reverter código, mantenha a branch fora da principal ou reverta o commit aprovado. Preserve o banco se já houver registros a conservar. A publicação exige que o canal de recuperação, o modelo operacional e o plano da Hostinger sejam validados.
