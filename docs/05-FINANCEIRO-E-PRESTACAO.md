# 05 — Contrato de integridade financeira e prestação de contas

## 1. Princípios obrigatórios
Contas a pagar/receber (títulos) são diferentes de movimentações de caixa (pagamento/recebimento). O saldo de caixa deriva de lançamentos efetivos, não do valor total emitido. Transferência entre contas altera saldos por conta, mas não o resultado consolidado. Toda alteração material gera trilha de auditoria; operações confirmadas são corrigidas por estorno e novo lançamento, nunca edição silenciosa.

## 2. Estados de títulos
Receber: `rascunho → emitido → parcial → liquidado` ou `cancelado`; `vencido` é condição calculada por data + saldo, não necessariamente estado físico. Pagar: `rascunho → pendente_aprovacao → aprovado → parcial → liquidado`; rejeição/cancelamento com justificativa. Reversão de baixa causa recálculo de saldo; regras de alteração de títulos pagos devem ser aprovadas.

## 3. Valores e operações
- Todos os cálculos de dinheiro em centavos inteiros (valores dentro dos limites seguros da linguagem; serialização coerente), ou tipo decimal exato.
- `saldo_titulo = valor_original + ajustes_aprovados - baixas_efetivas + estornos_de_baixa`; sempre >=0 salvo crédito formalmente modelado.
- Contas: `saldo_final = saldo_inicial + entradas_efetivas - saídas_efetivas + transferências_entrada - transferências_saida ± ajustes_aprovados`.
- Competência e caixa são visões distintas. Competência é regra de reconhecimento a ser validada; não rotular simples vencimento como competência contábil.
- Baixa exige autorização, transação DB e lock/controle concorrencial; idempotência para retries.
- Documentos e pagamentos nunca dependem de interpretação local da data sem timezone definido.

## 4. Exemplos de cenários (fictícios, para testes)
A) Mensalidade R$ 125,00, entrada R$ 50,00: saldo a receber R$ 75,00, situação parcial. Nova entrada R$ 75,00: liquidado, sem saldo.
B) Despesa R$ 200,00, pagamento R$ 200,00, estorno integral: volta a existir obrigação conforme regra escolhida, lançamento de caixa inverso visível.
C) Transferência Caixa→Banco R$ 300,00: banco +300, caixa -300, receita consolidada = 0, despesa consolidada = 0.
D) Pagamento repetido com mesma `idempotency_key`: um registro financeiro efetivo; retorno coerente.
E) Fechamento mensal publicado: mudar lançamentos anteriores NÃO reescreve snapshot; criar retificação autorizada.

## 5. Política de mensalidades
Regras por tipo de vínculo, vigência, competência e eventual desconto; tratar ingresso/saída no meio do período com regra formal pendente. Proibir copiar os R$125/R$75/R$25 que aparecem no regimento do Bar Central: pertencem ao site referência e não são valores do Bar do Juninho.

## 6. Fluxo de contas a pagar
Criar obrigação → anexar documento se aplicável → classificar → solicitar aprovação conforme valor/política → aprovar por pessoa habilitada → executar pagamento fora ou dentro do provedor autorizado → registrar comprovante → reconciliar. O sistema não efetua transferências bancárias no MVP; somente registra operações reais confirmadas por responsável.

## 7. Fluxo de contas a receber
Identificar pessoa/entidade devedora → gerar título → comunicar vencimento → registrar recebimento real (com dados mínimos) → anexar evidência → reconciliar → emitir recibo interno se configurado. Nunca afirmar recebimento apenas porque foi enviado PIX/QR/WhatsApp.

## 8. Prestação de contas
Relatório para período selecionado: identificação do clube, critérios, saldo inicial, total de receitas efetivas, despesas efetivas, transferências e ajustes, saldo final por conta, consolidado, pendências, observações, data de geração, responsáveis pela conferência/aprovação, versão e data de publicação. Produzir uma versão `interno_detalhado` e outra `associado_publicado` com mascaramento e anexos definidos.

## 9. Aprovação e publicação
Estados `aberto → em_revisao → aprovado → publicado`; `rejeitado` com motivo; `retificado` preservando anterior. Mudanças após aprovação invalidam versão ainda não publicada ou exigem reaprovação. Snapshot imutável calculado no servidor, com checksum. Uma pessoa não aprova sua própria prestação quando segregação de funções estiver habilitada; exceção extraordinária com justificativa e segundo aprovador, se política permitir.

## 10. Reconciliação e prevenção de inconsistências
- Somatório das baixas por título = liquidação associada; nenhum settlement órfão.
- Total do extrato reconciliado por conta = lançamentos marcados como conciliados.
- Números do dashboard são calculados pelas mesmas consultas e critérios dos relatórios.
- Filtros por período devem exibir claramente se usam vencimento, competência ou pagamento.
- Testar fechamento em limite de mês, ano bissexto, horário de verão em históricos e diferenças UTC/Brasil.

## 11. Limites do produto
Não se apresentar como contabilidade formal, instituição de pagamento, emissor de boleto ou sistema fiscal sem módulo e responsabilidades correspondentes. Integração com PSP/PIX exigirá decisão específica sobre credenciais, recebimento de webhooks, conciliação, LGPD e contratos.
