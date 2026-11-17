---
name: finance-integrity
description: Validar cálculos exatos, lançamentos, estornos, conciliação, concorrência e imutabilidade da prestação de contas.
---
# Revisão de integridade financeira

Ler `docs/05-FINANCEIRO-E-PRESTACAO.md` e `docs/07-QUALIDADE-TESTES.md`. Separar título de caixa; checar centavos exatos e status; testar baixa parcial, total, duplicada e concorrente; estorno referenciado; transferência neutra no consolidado; reconciliação de saldos; fronteiras de períodos; snapshot e retificação. Confrontar dashboard e relatório na mesma base. Dados de teste falsos, banco isolado. Nunca processar cobrança real ou mexer em produção. Relatar gaps sem inventar resultado.
