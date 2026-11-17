# 03 — Requisitos funcionais rastreáveis

Identificadores RF devem constar de tickets, commits e evidências. Todas as operações de gravação precisam de validação no backend, autorização e auditoria conforme criticidade. Campos exatos são propostos e dependem de refinamento.

## A. Portal e identidade
- **RF-PUB-001:** home com escudo original, descrição institucional, próximo jogo e resultados recentes.
- **RF-PUB-002:** calendário público com filtros temporada, status, mandante/visitante e adversário.
- **RF-PUB-003:** detalhes de jogo com local, horário, resultado, eventos e mídias autorizadas; diferenciar confirmado, previsto, adiado, cancelado e finalizado.
- **RF-PUB-004:** elenco público com apenas campos liberados e fotografia consentida.
- **RF-PUB-005:** estatísticas por temporada reprodutíveis a partir dos jogos finalizados.
- **RF-PUB-006:** regimento com versão, vigência, histórico e distinção entre regra vigente e revogada.
- **RF-PUB-007:** notícias, patrocinadores e contatos: opcionais configuráveis, não inventar nomes/logotipos.

## B. Identidade, acesso e administração
- **RF-ID-001:** login individual; recuperação por fluxo seguro, sem exibir ou encaminhar senha em claro.
- **RF-ID-002:** convite e ativação de usuário; status ativo, suspenso, revogado; expiração de convites.
- **RF-ID-003:** autorização por perfil, ação e objeto; ninguém acessa dados de outro atleta sem permissão.
- **RF-ID-004:** ações de criação/alteração de perfis registradas; revogação efetiva sem esperar indefinidamente sessão antiga.
- **RF-ID-005:** administração de categorias de vínculo, posições, temporadas, status e parâmetros sob permissão.
- **RF-ID-006:** MFA obrigatório para perfis financeiros/administrativos, conforme mecanismo suportado.

## C. Atletas e associados
- **RF-MEM-001:** pessoa e vínculo diferenciados; pode existir associado sem ser atleta e atleta com vínculo financeiro específico.
- **RF-MEM-002:** cadastro com nome, nome esportivo, contato, posição, número, ingresso/saída, situação; dados mínimos e consentimento.
- **RF-MEM-003:** histórico de mudanças de categoria com data de vigência; sem mudar cobrança histórica.
- **RF-MEM-004:** atleta consulta seus dados e solicita atualização de campos protegidos quando aplicável.
- **RF-MEM-005:** estatísticas e presença vinculadas à pessoa identificada por ID, não pela grafia do nome.

## D. Gestão de jogos
- **RF-SP-001:** adversários com escudo opcional, cidade, bairro, dados de contato privados, histórico e status.
- **RF-SP-002:** partidas com data/hora local e UTC, local, mandante, adversário, temporada e estado.
- **RF-SP-003:** alteração de jogo notifica afetados somente após confirmação e com trilha de mudanças.
- **RF-SP-004:** súmula final inclui placar, autores de gols, assistências e cartões. Um evento não deve ser duplicado em clique repetido.
- **RF-SP-005:** presença e convocação com estados `convidado`, `confirmado`, `recusado`, `pendente`; fechamento da lista conforme regra aprovada.
- **RF-SP-006:** cálculo de resultados: V/E/D, pontos, aproveitamento, gols pró/contra, saldo; fórmula `3V + E`, `% = pontos/(3*jogos finalizados)*100`; sem jogos mostrar `—`.
- **RF-SP-007:** dashboard de artilharia, assistências e disciplina; filtros de período e temporada.
- **RF-SP-008:** correção de súmula finalizada exige permissão e histórico (quem, quando, antes/depois, justificativa).

## E. Financeiro
- **RF-FIN-001:** plano de contas categorizado, contas caixa/banco, centro de custo opcional.
- **RF-FIN-002:** contas a receber com origem, categoria, devedor, competência, emissão, vencimento, valor e status.
- **RF-FIN-003:** contas a pagar com fornecedor/beneficiário, vencimento, categoria, comprovante e estados de aprovação.
- **RF-FIN-004:** lançamento de baixa parcial ou total com múltiplos pagamentos, forma, data e comprovante opcional/obrigatório conforme política.
- **RF-FIN-005:** validação de não ultrapassar valor pendente sem regra explícita de crédito/adiantamento.
- **RF-FIN-006:** reversão por estorno referenciado, sem apagar registro original; proibição de saldo artificial.
- **RF-FIN-007:** geração recorrente de mensalidades com idempotência por pessoa, competência, regra e vínculo; geração não duplica em reprocessamento.
- **RF-FIN-008:** relatórios por competência e por data de caixa, com explicação da base escolhida.
- **RF-FIN-009:** transferência entre contas registra saída/entrada correlacionadas, sem gerar receita/despesa.
- **RF-FIN-010:** conciliação manual de extrato/caixa com divergências apresentadas.
- **RF-FIN-011:** reabertura de período somente mediante autorização elevada, registro de justificativa, preservação de versão publicada e nova aprovação.
- **RF-FIN-012:** exportação CSV/PDF com filtros, identificação de período e aviso de confidencialidade.

## F. Prestação de contas
- **RF-ACC-001:** selecionar período, caixa versus competência, escopo e público alvo.
- **RF-ACC-002:** relatório com saldo inicial, entradas, saídas, transferências discriminadas, saldo final e observações; totais reconciliáveis.
- **RF-ACC-003:** revisão por tesouraria e aprovação por papel autorizador conforme política (preferencialmente distinto de quem lançou).
- **RF-ACC-004:** publicação somente após aprovação; criar versão e checksum do snapshot.
- **RF-ACC-005:** documento publicado permanece disponível como versão histórica; correções geram retificação e nunca substituição silenciosa.
- **RF-ACC-006:** ocultar CPF, telefone, conta bancária, endereço, anexos restritos e descrições sensíveis em visualização de associados.
- **RF-ACC-007:** anexos por classificação público/interno/restrito; links temporários assinados em backend.
- **RF-ACC-008:** leitura da prestação conforme matrícula ativa e permissão específica, não apenas URL secreta.

## G. Comunicação
- **RF-COM-001:** modelos com variáveis aprovadas para jogo, vencimento, atraso, prestação e convocação.
- **RF-COM-002:** WhatsApp manual: gerar `wa.me`/link suportado e mensagem codificada, usuário humano clica em enviar; sistema registra **preparado/aberto**, nunca `enviado` sem prova.
- **RF-COM-003:** preferências e consentimentos por destinatário, canal, finalidade e revogação.
- **RF-COM-004:** central de comunicados internos; segmentação por status/perfil/temporada, sem vazamento de grupos.
- **RF-COM-005:** API oficial futura somente com número autorizado, templates aprovados, webhooks verificados, opt-in, tratamento de opt-out, fila, retry limitado e limites de taxa.
- **RF-COM-006:** bloquear mensagens em massa automáticas por mecanismos não oficiais, scraping ou simulação de WhatsApp Web.

## H. Configuração e rastreabilidade
- **RF-ADM-001:** valores monetários/regimentos configuráveis e versionados; não assumir preço de mensalidade mostrado no site de referência.
- **RF-ADM-002:** usuários veem indicador de última atualização do dado quando necessário.
- **RF-ADM-003:** logs de alterações administrativas consultáveis por papel adequado, sem expor dados sensíveis excessivos.
- **RF-ADM-004:** telas vazias com instrução útil; falhas com mensagem compreensível; carregamento e feedback de sucesso verificável.

## I. Casos especiais que devem entrar no teste
Pagamento duplicado; título cancelado com baixa; baixas parciais; atleta afastado no meio da competência; troca de mensalidade retroativa; jogo adiado; mudança de mandante; placar revisado; mesmo nome para dois jogadores; remoção de permissão durante sessão; retorno de integração duplicado; prestação já publicada que necessita retificação; vazamento por consulta direta à API.
