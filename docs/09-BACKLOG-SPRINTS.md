# 09 — Backlog por sprints, gates e dependências

## Princípio
Executar exatamente uma sprint aprovada por vez. Replanejamento fora do escopo exige novo ticket e aceite; nunca implementar “aproveitando que já está no código”. Sprints abaixo são propostas, não duração/cronograma contratado.

### Sprint 00 — Diagnóstico somente leitura [GATE OBRIGATÓRIO]
**Entregas:** inventário real do repositório, levantamento das dependências, arquitetura AS-IS/TO-BE, decisões abertas, riscos, proposta de estrutura do app, matriz RBAC inicial, backlog calibrado e arquivos do próximo passo. **Proibido:** escrever código, instalar pacotes, criar banco, deploy. Aceite: relatório com evidências e perguntas objetivas para decisões que realmente bloqueiam implementação.

### Sprint 01 — Fundação segura
Escolha de stack após auditoria; app básico, identidade, layout shell, roteamento, UI tokens, ferramentas de qualidade, banco inicial e isolamento de ambientes. Gate: build, acessibilidade inicial, sem credenciais e sem mudar repositório existente indevidamente.

### Sprint 02 — Identidade e acesso
Login, convites, RBAC de backend, MFA admins, papéis e auditoria; testes negativos. Gate: tentativas não autorizadas falham em todos endpoints.

### Sprint 03 — Cadastros estruturais
Pessoa/usuário/atleta/associado, categorias, temporadas, adversários e imagens autorizadas. Gate: validação e histórico sem exposição pública de dados privados.

### Sprint 04 — Partidas e resultados
Agenda, mandante/visitante, status, súmula, eventos, retrospecto, filtros. Gate: reprodução de V/E/D e gols sem erro.

### Sprint 05 — Estatísticas e experiência atleta
Dashboard, ranking, presença, convocação, área pessoal, interfaces mobile. Gate: concorrência na confirmação, cálculos corretos, acesso pessoal seguro.

### Sprint 06 — Financeiro fundacional
Contas financeiras, categorias, pagar/receber, baixa parcial, estorno, transferências, transações, idempotência. Gate: testes financeiros e simultaneidade obrigatórios.

### Sprint 07 — Mensalidades e conciliação
Regras versionadas, cobranças recorrentes, devedor, inadimplência, recibos e conciliação. Gate: duplicidade zero e consistência de competência/caixa.

### Sprint 08 — Prestação de contas
Fechamento, revisão, aprovação, snapshots, PDF e visualização por público permitido. Gate: imutabilidade histórica, conferência de valores e teste de vazamento.

### Sprint 09 — Comunicação
Comunicados, modelos, WhatsApp manual, consentimento, preferências e trilha. Gate: sistema não alega envio automático sem provedor.

### Sprint 10 — Homologação e lançamento
Testes E2E, responsividade, backup/restore, segurança, documentação de operação, checklist de produção. Gate: deploy apenas com autorização humana separada.

### Evoluções posteriores
PSP PIX, mensagens automáticas via API oficial, notificações push, patrocínios, agenda de eventos, BI avançado, integração bancária — cada uma em ADR e sprint própria.

## Critérios para iniciar sprint seguinte
Sprint anterior documentada, aceite explícito ou relatório de riscos aceitos, branch limpa ou diferenças explicadas, migrations e dados seguros, rollback escrito. Nunca começar próximo passo automaticamente só porque terminou o anterior.
