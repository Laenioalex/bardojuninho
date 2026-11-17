# 01 — Visão do produto, atores, escopo e critérios

## 1. Objetivo
Construir site-aplicativo **Bar do Juninho FC** com identidade própria, site público e operações internas protegidas. Sistema em português do Brasil; responsivo; instalável como PWA; acessível em celular e computador. Prioridade: confiança dos dados, transparência parametrizada e facilidade de uso para dirigentes e atletas.

## 2. Pilares
1. **Presença pública:** identidade do clube, agenda, placares, elenco público com consentimento, estatísticas, notícias, patrocinadores, contato e comunicados públicos.
2. **Operação esportiva:** cadastro de atletas, associados e adversários; partidas; convocações e confirmações; gols, assistências, cartões; estatísticas reproduzíveis; histórico por temporada.
3. **Administração:** gestão de contas e permissões, configurações, categorias de associado, registros de documentos e auditoria.
4. **Financeiro:** obrigações, contas a pagar e receber, mensalidades, recebimentos, pagamentos, transferências, caixa/banco, conciliação e prestação aprovada.
5. **Comunicação:** avisos internos e links WhatsApp com mensagem pré-preenchida; automação oficial somente como evolução autorizada.

## 3. Perfis conceituais
Visitante anônimo; atleta; associado apoiador; comissão técnica; diretor esportivo; tesoureiro; presidente/aprovador; administrador técnico. **Perfil de função não implica automaticamente poder financeiro**. Pessoas podem ter mais de um vínculo, com permissões efetivas calculadas e auditadas.

## 4. Jornadas mínimas
- Visitante consulta calendário/resultado sem login e não vê finanças privadas.
- Atleta acessa perfil, atualiza dados permitidos, consulta própria cobrança, confirma presença e recebe avisos.
- Tesoureiro cria títulos, registra recebimentos/pagamentos com comprovante e solicita fechamento.
- Presidente/aprovador revisa prestação, aprova publicação; não pode apagar trilha financeira.
- Administração gerencia contas sem precisar conhecer senhas e revoga acessos com efeito imediato ou sessão invalidada.

## 5. Escopo por prioridade
**MVP P0:** marca, portal público essencial, login, RBAC server-side, atletas e vínculos, adversários, partidas/resultados, contas a pagar/receber com auditoria, relatórios básicos, prestação publicada sob aprovação, WhatsApp manual, testes.
**P1:** presença, múltiplas categorias e mensalidades recorrentes, comprovantes, filtros avançados, dashboard, orçamento por centro de custo, notificações internas, exportação e PWA robusta.
**P2:** conciliação bancária automatizada, cobrança PIX integrada, WhatsApp API, patrocinadores dinâmicos, webhooks, integrações e gráficos avançados.
**Fora do MVP por padrão:** emissão de nota fiscal, contabilidade oficial, folha salarial, apostas, marketplace, app nativo, transmissão de jogos, processamento de cartão, disparo em massa automatizado.

## 6. Não funcionais (metas de projeto, não desempenho comprovado)
- Mobile-first; teclado e leitor de tela; contraste acessível; labels e estados de foco.
- Páginas de leitura rápidas em rede móvel; otimização de imagem; paginação para registros volumosos.
- Logs sem segredos/PII indevida; monitoramento de erros; backup e ensaio de restauração.
- Testes automatizados para autorização, cálculos, fluxo financeiro, mudança de temporada e estados de partida.
- Sem dependência obrigatória de WhatsApp para executar processos centrais.

## 7. Regras de lançamento
Sem criar contas administrativas com senha padrão. Sem dados de demonstração em produção. Sem cobrança real ou pagamento automatizado sem validação contratual, regulatória e técnica. Sem divulgar nome/foto de atleta sem base legal e autorização operacional adequada.

## 8. Critérios de aceite de alto nível
Uma pessoa sem permissão não consegue consultar dados financeiros por API; o caixa reconcilia com lançamentos; a prestação aprovada reproduz os números históricos; cartão de resultado e resumo de temporada derivam dos mesmos jogos; atleta vê apenas o próprio financeiro; backup é restaurável em teste; operação pode ser revertida em falha de deploy.
