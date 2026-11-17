# 06 — Design system, marca, telas e UX

## 1. Identidade
Usar **exatamente** `assets/escudo-original-bar-do-juninho.jpeg` como referência/autorizado. Não alterar nome, mascote, texto, futebol, cerveja, espeto, estrelas ou composição por iniciativa do agente. Derivados técnicos permitidos: redimensionar mantendo proporção, comprimir sem perda visual relevante, converter formato para web e gerar ícone com recorte aprovado; manter original intacto.

## 2. Direção visual
Modernidade esportiva + hospitalidade/social do clube. Design escuro por padrão opcionalmente com tema claro: grafite `#0C101A`, vermelho `#E52D32`, dourado `#F4C542`, branco `#F8F8F6`, verde `#179C61`. São **tokens sugeridos**, não cores oficiais confirmadas. Evitar imitar o layout roxo do Bar Central; evitar poluição visual, gradientes exagerados, neon contínuo ou fotos genéricas.

## 3. Tipografia
Fonte de display esportiva com licença compatível para títulos curtos; corpo de texto de alta legibilidade, sem fontes condensadas em tabelas ou textos longos. Fonte carregada com fallback; não depender de arquivo não licenciado. Em telas financeiras priorizar clareza a estilo.

## 4. Componentes
Design tokens sem números mágicos; sidebar desktop, navegação mobile, header contextual, breadcrumbs quando cabível, cards KPI, tabela responsiva, filtros persistentes em URL quando apropriado, formulários de validação imediata, modais para confirmação, badges com texto + cor, skeletons, empty-state, mensagens de erro/sucesso, drawer de detalhe. Acessibilidade: navegação por teclado, labels, alt, aria-live prudente, foco visível, contraste WCAG AA, redução de movimento.

## 5. Páginas públicas
`/` home com hero escudo, próximo jogo, últimos resultados, cards da temporada, CTA agenda; `/jogos`, `/jogos/:id`, `/elenco`, `/estatisticas`, `/adversarios`, `/regimento`, `/contato` e opcionais `/noticias`, `/patrocinadores`.

## 6. Área logada
`/app` visão pessoal com próximo jogo, confirmação pendente, mensalidades e recados; `/app/meu-perfil`, `/app/minhas-cobrancas`, `/app/minhas-presencas`, `/app/comunicados`, `/app/prestacoes-publicadas` conforme permissão.

## 7. Administração
`/admin/dashboard`: caixa (se autorizado), a receber, a pagar, pendências, inadimplência, próximos jogos, confirmações; `/admin/pessoas`, `/admin/elenco`, `/admin/adversarios`, `/admin/jogos`, `/admin/financeiro/titulos`, `/admin/financeiro/caixa`, `/admin/financeiro/conciliacao`, `/admin/prestacoes`, `/admin/comunicacao`, `/admin/usuarios`, `/admin/auditoria`, `/admin/configuracoes`.

## 8. Regras críticas de UX
- Nunca mostrar R$ apenas sem indicar período, caixa/competência e natureza do número.
- Nunca misturar previsão com pagamento confirmado; badge de situação ao lado do valor.
- Antes de estorno/aprovação/publicação, mostrar resumo, efeitos e confirmação explícita.
- Estado vazio deve orientar próximo passo; erro de permissão deve ser claro sem expor dados protegidos.
- Datas em `dd/mm/aaaa`, horários locais, moeda `R$ 1.234,56`, separadores nacionais; armazenar dados de forma neutra no servidor.
- Telas sensíveis exibem nome do operador, status de salvamento e histórico; jamais confirmar salvamento antes do sucesso do servidor.
- Layout responsivo testado em 360, 390, 768, 1280 e 1920px; evitar tabela lateral cortada sem alternativa.

## 9. PWA
Instalação somente após validar manifest, ícones, HTTPS e comportamento offline. **Proibir cache offline de dados financeiros, perfis pessoais e respostas autenticadas**. Shell estático pode ser cacheado de modo controlado; ações de baixa/aprovação exigem rede e confirmação do servidor. Notificações push futuras somente com consentimento.

## 10. Referência Bar Central e diferenças exigidas
Aproveitar conceitos: menu lateral, visão geral, calendário, adversários, elenco, estatísticas, regimento e modo editor. Melhorar com legibilidade, menos espaço morto, ações operacionais, dashboard financeiro restrito, controles de acesso, confirmação de jogos, versionamento de regras, logs e mobile. Não importar resultados, nomes de jogadores, estatísticas, adversários ou valores do outro clube.

## 11. Requisitos de imagem e direitos
Não usar logos de adversários sem autorização/licença adequada. Placeholder neutro quando não houver imagem. Fotos de atletas dependem de autorização/adequação LGPD; cuidado adicional para menores. Otimização para performance sem adulterar identidade.
