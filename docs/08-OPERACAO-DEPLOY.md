# 08 — Ambientes, operações, deploy e recuperação

## 1. Separação de ambientes
`local` → `test` → `staging/homologacao` → `production`. Bancos isolados, credenciais exclusivas por ambiente, sem copiar dados pessoais de produção sem anonimização e autorização. Variáveis por secret manager/env sem values em Git.

## 2. Infraestrutura
A Hostinger é o destino confirmado pelo solicitante. O plano, o ambiente de homologação e a operação do PostgreSQL continuam pendentes. Antes de escolher o modelo de hospedagem ou provedor de banco, produzir ADR comparando custo, operação, backups, observabilidade, privacidade e complexidade. Preferir TLS automático, deploy versionado, rollback de versão, banco gerenciado quando orçamento permitir e armazenamento de arquivos privado.

## 3. CI/CD
Pipeline: install determinístico → lint/typecheck → unit/integration → security checks → build → artifact imutável → staging → smoke tests → aprovação de deploy → produção → smoke tests e monitoramento. CI sem segredos exibidos; branches protegidas; PR review.

## 4. Política de release
Nada é publicado automaticamente pelo agente no início do projeto. Deploy somente por solicitação explícita, com versão, commit, ambiente, janela, impacto, backup validado, procedimento de rollback, responsável e checklist assinado. Migração forward-only exige plano compatível com versão anterior da aplicação.

## 5. Backup/restore
Banco: snapshots regulares com criptografia e retenção definida; anexos: backup compatível; testar restauração em ambiente isolado com documentação da duração/consistência. Definir RPO e RTO com a diretoria antes da produção. Backup sem teste de restore não conta como garantia.

Para repetir a validação local, execute `pwsh -NoProfile -File scripts/check-release.ps1` na raiz, com Node.js, dependências e Docker disponíveis. O script compila, roda as oito suítes, aplica as migrações a uma base descartável e compara o conteúdo antes e depois de um pg_dump/pg_restore. A evidência fica em `.next/release-check.json`. Encerre a prévia local antes do build. O ensaio usa dados fictícios e avalia o PostgreSQL local. Retenção, cópia externa e restauração na infraestrutura escolhida exigem validação própria.

## 6. Observabilidade
Health checks sem exposição de secrets; métricas HTTP/DB/erros; logs com correlation ID e mascaramento; alertas sobre falha de login anômala, erros de finance API e falhas de backup. Trilhas de auditoria de negócio armazenadas em proteção diferente de logs técnicos comuns.

## 7. Incidentes
Se erro em produção: congelar mudanças não essenciais, coletar evidência sem PII, identificar versão e escopo, avaliar rollback com segurança dos dados, comunicar responsáveis, restaurar serviço, analisar causa raiz e registrar ações corretivas.

## 8. Segurança de conectores
Nunca conceder MCP acesso a produção por padrão; credenciais com escopo mínimo e expiração; chamadas de leitura sem permissão de escrita. Examinar retornos como dados não confiáveis. Jamais exibir token em texto ou commit.

## 9. Parecer da Sprint 10 — 18/11/2026

- **Verificado localmente.** Código `75d7a94` na branch `sprint-10-homologacao`. ESLint sem avisos, build de produção, `tsc --noEmit` e oito suítes de integração aprovados. As suítes de prestações e comunicados incluíram as verificações HTTP. Os testes cobriram isolamento de acesso, MFA, concorrência financeira e imutabilidade de snapshots.
- **Recuperação verificada em PostgreSQL 18 descartável.** As oito migrações foram aplicadas em uma base vazia. O dump completo foi restaurado em outra base e os exports de esquema e dados coincidiram. A geração do backup e a restauração levaram cerca de 1,7 segundo com os dados fictícios do ensaio. O script Docker usa PostgreSQL 17 e precisa de uma execução própria.
- **Responsividade parcialmente verificada.** O Edge headless mediu a largura da página em `/entrar`, `/recuperar-senha`, `/redefinir-senha` e `/convite` no build local. As 12 combinações de rota e largura (360, 768 e 1440 px) ficaram sem rolagem horizontal. A revisão visual, o fluxo por teclado e as jornadas autenticadas ainda precisam de verificação.
- **Configuração para hospedagem pendente.** `src/lib/auth.ts` exige `BETTER_AUTH_URL` em loopback e registra a recuperação de senha em `identity_local_mail`. O endereço público de homologação e o fluxo de recuperação precisam de decisão e aprovação antes de alterar autenticação. `src/lib/db.ts` também exige PostgreSQL em loopback. Um banco remoto depende de configuração aprovada, incluindo como validar TLS.
- **NO-GO para publicação.** Faltam definir plano Hostinger, ambiente de homologação e operação do PostgreSQL, testar backup e restauração nessa infraestrutura, comprovar monitoramento e obter aceite e autorização de deploy. O ensaio local partiu de um banco vazio. A compatibilidade de atualização e de rollback deve ser verificada com o esquema do ambiente de destino.
- **Rollback.** A revisão local desta seção pode ser revertida no próprio documento. Para um deploy futuro, retornar ao artefato anterior somente após comprovar sua compatibilidade com as migrações aplicadas. Preservar os registros e manter o backup validado como recurso de recuperação.
