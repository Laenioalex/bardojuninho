# 07 — Estratégia de qualidade e critérios de saída

## 1. Pirâmide
Unitários para regras matemáticas; integração para banco, autenticação, autorização e transações; API contract tests; E2E para jornadas críticas; acessibilidade e responsividade; carga básica e segurança. Execução real, comandos e resultados documentados. Não aceitar apenas mocks como prova de segurança de API.

## 2. Gates por pull request/sprint
- Escopo aprovado; `git diff` revisado; sem arquivos fora do escopo.
- Formatter/linter/typecheck/build aprovados; migrations revisadas.
- Testes diretamente afetados novos/atualizados e todos os existentes críticos executados; sem regressão conhecida.
- Matriz de acessos testada incluindo negativas; sem secrets; sem novas vulnerabilidades relevantes não tratadas.
- Checklist de UI 360/768/desktop para telas afetadas; sem texto cortado.
- Evidências, riscos e rollback anexados ao relatório.

## 3. Casos nomeados
**AUTH-01** visitante não consulta API financeira; **AUTH-02** atleta A não lê cobrança de B; **AUTH-03** tesoureiro não cria admin; **AUTH-04** revogação impede nova requisição; **AUTH-05** proprietário de URL direta não ganha acesso.
**FIN-01** soma 0,01+0,02=0,03 sem erro binário; **FIN-02** baixa parcial; **FIN-03** tentativa duplicada idempotente; **FIN-04** dupla baixa concorrente; **FIN-05** estorno reverte saldo com trilha; **FIN-06** transferência neutra no consolidado; **FIN-07** fechamento mantém snapshot; **FIN-08** retificação preserva versão; **FIN-09** dashboard vs relatório total idêntico.
**SP-01** jogo agendado não impacta V/E/D; **SP-02** mandante/visitante correto; **SP-03** 0 jogos não divide por zero; **SP-04** gol contra/com autor desconhecido conforme regra aprovada; **SP-05** editou placar, recalculou estatísticas; **SP-06** atletas homônimos separados.
**COM-01** abrir WhatsApp não marca enviado; **COM-02** consentimento revogado bloqueia comunicações promocionais; **COM-03** número malformado tratado; **COM-04** não há disparo em massa automático sem integração oficial.
**UX-01** formulário via teclado; **UX-02** contraste básico; **UX-03** navegação mobile; **UX-04** erro de rede não mostra sucesso; **UX-05** data local correta.

## 4. Dados de teste
Fixtures claramente `FAKE` e isoladas de produção; nunca dados financeiros ou pessoas reais sem base e autorização. E2E em banco temporário dedicado. Não executar limpeza de testes em ambiente que possa apontar para dados reais.

## 5. Testes de migração
Schema antes/depois, contagem de registros, integridade referencial, backups, restore drill em homologação, checagem de reversibilidade e teste de consultas. Não usar migração de conveniência que derrube tabelas.

## 6. Critérios de pronto
Requisito só é `VALIDADO` quando implementação está demonstrada, testes relevantes passam, segurança foi verificada, documentação atualizada e responsável aprovou o aceite. `IMPLEMENTADO` sem teste não é `VALIDADO`; `TESTADO` em dev não equivale `PUBLICADO`.

## 7. Checklist de revisão por par
O que mudou e por quê? Há alteração acidental de layout? Foi excluído dado? Acesso por URL direta funciona? Os valores financeiros conciliam? Houve alteração de dependência? Existe modo de rollback? O agente verificou todas as suposições? O diff contém conteúdo de outro clube?
