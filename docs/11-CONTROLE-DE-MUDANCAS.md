# 11 — Change control e mecanismos anti-deriva

## 1. Classificação
**Nível 0 leitura:** inspeção/documentação sem alteração (pode ocorrer na Sprint 00).
**Nível 1 baixo risco:** textos, tokens visuais não críticos, testes isolados (alterar apenas com tarefa definida).
**Nível 2 médio risco:** endpoints, regras de domínio, cadastro, dependências, migrations aditivas; plano + testes + aprovação de sprint.
**Nível 3 alto risco:** financeira, RBAC, autenticação, dados pessoais, storage privado, integrações externas, mudanças massivas; aprovação explícita para a mudança específica.
**Nível 4 crítico:** produção, irreversibilidade, banco real, exclusões em massa, chaves e billing; autorização explícita separada, backup e rollback/recuperação comprováveis.

## 2. Pedido de mudança padrão
`ID; contexto; objetivo; comportamento atual; comportamento esperado; RF; arquivos afetados; dados impactados; nível; riscos; testes; rollback; autorização; aceite`.

## 3. Proteção de invariantes
Os seguintes não podem ser alterados silenciosamente: identidade original do clube e logo; idioma; separação público/privado; valores exatos; trilha financeira; snapshots publicados; segregação de funções; origem de dados; proibição de envio WhatsApp automático não aprovado; segregação de ambientes; independência em relação ao Bar Central.

## 4. Mudança arquitetural
Produzir ADR em `docs/adr/NNNN-titulo.md`: problema, opções, critérios, escolha, consequências, reversibilidade, risco, aprovação. Stack proposta é substituível **somente** por decisão documentada, não por preferência momentânea do agente.

## 5. Parada segura
Se encontrar dados reais inesperados, secrets expostos, deploy não autorizado, conflito de requisitos, testes destrutivos, migration antiga alterada ou comportamento inexplicável: interromper somente ação de risco, preservar estado, registrar evidência sanitizada e recomendar próximo passo. Não tentar “corrigir tudo” por conta própria.

## 6. Proteção de contexto e limites
Não passar todo o repositório a agente externo desnecessariamente; não copiar segredos. Relatórios de retomada devem apontar commits e arquivos, nunca confiar exclusivamente em resumo de conversa. Se contexto ficar grande, usar docs e tarefas pequenas ao invés de inventar lembranças.
