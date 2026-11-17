# 02 — Arquitetura técnica, domínios e dados

## 1. Diretriz arquitetural
**Preferência proposta, não decisão irrevogável:** TypeScript ponta-a-ponta, React/Next.js para interface e API/BFF, PostgreSQL, migrations versionadas, serviço de armazenamento privado de anexos, fila/worker somente quando surgirem processos assíncronos reais. Antes de escolher, auditar repositório/hospedagem existentes. Não impor reescrita de stack funcional.

## 2. Fronteiras
- `public`: conteúdo publicado, calendário e estatísticas públicas.
- `identity`: usuários, sessões, credenciais, MFA, recuperação e política de acesso.
- `club`: cadastro, pessoas, vínculos, categorias e temporadas.
- `sports`: adversários, partidas, convocações, súmulas e estatísticas.
- `finance`: títulos, parcelas, lançamentos, pagamentos, contas, conciliação e fechamentos.
- `governance`: aprovação, prestação de contas, auditoria e política documental.
- `communication`: comunicados, consentimentos, logs de tentativa, mensagens preparadas, webhooks futuros.
- `files`: anexos privados, imagens públicas derivadas, checagem de tipo/tamanho e links temporários.

## 3. Modelo relacional sugerido (nome final depende de ADR)
- `users(id, email_unique, name, status, created_at, updated_at)`; credenciais/sessões separadas via biblioteca reconhecida.
- `roles(id, code)`; `permissions(id, code)`; `user_roles(user_id, role_id, scope)`; `role_permissions`.
- `persons(id, legal_name, preferred_name, phone, email, birth_date_optional, consent_status, created_at)`.
- `club_memberships(id, person_id, membership_type_id, joined_on, left_on, status)`.
- `athletes(id, person_id, shirt_number_optional, public_bio, public_photo_asset_id)`; `athlete_positions` N:N.
- `seasons(id, label, starts_on, ends_on, status)`; `teams(id, name, ...)`.
- `opponents(id, name, city, neighborhood, badge_asset_id, contact_private, status)`.
- `matches(id, season_id, opponent_id, starts_at_utc, timezone, location, home_away, status, home_score, away_score, confirmed_at)`.
- `match_events(id, match_id, athlete_id_nullable, type, minute_optional, team_side, metadata_validated)`; `match_attendance`, `match_convocations`.
- `financial_accounts(id, name, type, active)`; `financial_categories(id, type, parent_id, label)`; `cost_centers`.
- `receivables(id, debtor_person_id_nullable, category_id, amount_cents, due_on, status, origin_type, origin_id, description)`.
- `payables(id, creditor_id_nullable, category_id, amount_cents, due_on, status, description, approval_state)`.
- `settlements(id, title_type, title_id, paid_amount_cents, occurred_at, method, account_id, receipt_asset_id, posted_by, idempotency_key)`.
- `ledger_entries(id, transaction_group_id, account_id, direction, amount_cents, category_id, posted_at, source_type, source_id)`.
- `transfers(id, from_account_id, to_account_id, amount_cents, occurred_at, group_id)`.
- `statement_periods(id, starts_on, ends_on, status, approved_by, approved_at, published_at, version)`.
- `statement_snapshots(id, statement_period_id, data_json, checksum, created_at)`; `statement_approvals`.
- `communications(id, audience_type, template_id, body, created_by, status)`; `communication_attempts(id, channel, recipient_reference, status, provider_reference_nullable)`.
- `audit_events(id, actor_user_id, action, resource_type, resource_id, old_safe_json, new_safe_json, timestamp, correlation_id)`.

A modelagem é **conceitual**. Não criar essas tabelas automaticamente sem mapear a stack existente, validar cardinalidades e produzir migration revisada.

## 4. Regras de armazenamento
IDs opacos (UUID ou equivalente); timestamps em UTC, exibição em `America/Sao_Paulo`; datas de vencimento como DATE local de negócio; valores monetários inteiros em centavos e moeda explícita BRL; índices por foreign keys, período e filtros; constraints NOT NULL, UNIQUE, CHECK e FK; soft delete somente onde necessário, sem mascarar trilha financeira.

## 5. Regras de domínio
- Temporada separada de ano-calendário; jogo pertence a uma temporada válida, que pode atravessar dezembro.
- Mandante/visitante determinam a ordem visual do placar; resultado do Bar do Juninho calculado por `team_side`, nunca presumir que primeiro placar é do clube.
- Jogo agendado não soma como realizado; resultado final exige estado finalizado e placar válido; suspensão/cancelamento são estados distintos.
- Estatísticas derivadas de jogos/eventos finalizados; não armazenar cópias divergentes sem rotina de reprocessamento e reconciliação.
- Atleta pode ter múltiplas posições e múltiplos vínculos; não identificar pessoas apenas por nome.
- Não misturar usuário login, pessoa, atleta e associado em uma única tabela de conceito.
- Valores históricos (mensalidade, nome do cobrador e regras de aprovação) precisam de snapshot no lançamento; alterações cadastrais futuras não devem reescrever o passado.

## 6. APIs (esboço, não contrato aprovado)
`GET /api/public/matches`, `GET /api/public/stats`, `GET /api/me`, `GET /api/me/receivables`, `POST /api/me/attendance`, `GET/POST /api/admin/matches`, `GET/POST /api/finance/receivables`, `GET/POST /api/finance/payables`, `POST /api/finance/settlements`, `POST /api/finance/periods/:id/submit`, `POST /api/finance/periods/:id/approve`, `POST /api/finance/periods/:id/publish`.
Cada rota: autenticação, autorização por ação e objeto, validação de entrada, paginação e filtros, idempotência em writes críticos, logs, tratamento de erro sem vazamento.

## 7. Migrações
Expand/contract quando houver dados reais. Antes de alterar estrutura: backup consistente, plano de migração, plano de rollback ou procedimento de recuperação, teste em cópia anonimizada, verificação de integridade e aprovação. Migrações aplicadas não devem ser editadas retroativamente.
