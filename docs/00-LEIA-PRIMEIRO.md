# 00 — Leitura obrigatória e protocolo de inicialização

**Status:** especificação inicial, ainda não validada com diretoria. **Regra:** todos os dados e números de negócio não fornecidos devem permanecer configuráveis ou pendentes de aprovação.

## 1. O que foi solicitado
Recriar a experiência de um site de gestão de clube esportivo para o **Bar do Juninho FC**, melhorando visual e funções e acrescentando: controle de acesso por perfil, administração financeira restrita, prestação de contas para público autorizado, contas a pagar/receber e comunicação por WhatsApp. Escudo original fornecido e incluído no pacote. Prints de aplicação de outro clube servem apenas como referência conceitual.

## 2. Início obrigatório (Sprint 00)
1. Confirmar se o repositório está vazio, pré-existente ou contém código de terceiro; identificar branch/commit e arquivos não rastreados.
2. Fazer inspeção somente leitura de árvore, package manifests, banco, migrações, rotas, secrets referenciados (nunca exibir valores), testes, dependências, pipeline e hospedagem.
3. Desenhar mapa do estado atual `AS-IS`; comparar com visão futura `TO-BE`; apontar o que já existe e não deve ser refeito.
4. Entregar matriz de decisões pendentes, matriz de riscos e arquitetura proposta, com alternativas quando necessário.
5. Validar se o ambiente possui MCPs/skills/agentes; listar cada um e seu alcance. Nunca supor instalação.
6. Entregar plano de sprint 01 com escopo pequeno, arquivos previstos, verificações e risco; **parar sem implementar**.

## 3. Informações confirmadas versus hipóteses
**Confirmado pelo solicitante:** nome Bar do Juninho FC; escudo disponibilizado; deseja site-app moderno; acesso restrito para algumas áreas; financeiro administrativo; prestação de contas; pagar/receber; WhatsApp. **Não confirmado:** número de jogadores, mensalidade, categorias, diretoria, regras disciplinares, cores finais, hospedagem, forma de cobrança PIX, gateway, plano de contas, regras de aprovação, quem vê a prestação, nível de automação WhatsApp, se há site/dados existentes.

## 4. Proibição contra alucinação operacional
Não afirmar que endpoints funcionam por leitura de código, que teste passou sem execução, que banco está íntegro sem inspeção, que a hospedagem é segura por usar nuvem ou que há integração oficial WhatsApp só por existir link wa.me. Diferenciar: **observado**, **inferido**, **proposto**, **pendente de confirmação**.

## 5. Entrega obrigatória ao fim de cada tarefa
Resumo da tarefa; leitura/inventário realizados; escopo e requisitos vinculados; diff de arquivos; comandos/testes e evidências; riscos; rollback; decisões pendentes; recomendação próxima sem executar. Status padronizado: `PLANEJADO`, `EM EXECUÇÃO`, `BLOQUEADO`, `VALIDADO`, `REJEITADO`.

## 6. Regra para retomadas
Antes de continuar após mudança de contexto, reler `AGENTS.md`, sprint ativa, ADRs, decisões, último relatório e `git status`. Não presumir que conversa passada reflita o código atual. Não reinicializar projeto.

## 7. Critério de conclusão desta especificação
Esta documentação é ponto de partida para auditoria e refinamento; **não equivale a aceite de arquitetura, autorização de deploy, validação legal/contábil, segurança certificada ou produto implementado**.
