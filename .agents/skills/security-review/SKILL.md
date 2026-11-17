---
name: security-review
description: Revisar autorização por objeto, identidade, sessão, privacidade, arquivos e ameaças em mudanças de acesso e APIs do clube.
---
# Revisão de segurança

Ler `docs/04-SEGURANCA-E-PERMISSOES.md` e `docs/07-QUALIDADE-TESTES.md`. Mapear ativos, usuários, rotas, métodos, acesso ao objeto e dados expostos. Testar negações: visitante→financeiro, atleta A→B, tesoureiro→papéis, UI ocultada→API direta, comprovante→link direto. Verificar cookies, CSRF, limitação de requisições, logs, segredos, upload, consentimento, isolamento de ambientes e dependências. Não alterar permissões sem aprovação. Entregar achados com severidade, evidência e remediação mínima.
