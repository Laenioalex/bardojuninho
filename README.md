# Bar do Juninho

Site do **Bar do Juninho** (Rio Maina, Criciúma, SC): cardápio, reservas, sinuca, bocha de carpete, horários e localização.
Inclui o site do time **Bar do Juninho FC** em `/time`: agenda, resultados, elenco e estatísticas automáticas.
Um único admin cuida dos dois, separado em blocos **Bar** e **Time**.

**Stack:** Next.js 16 · React 19 · Tailwind 4 · Drizzle ORM · MySQL/MariaDB (o mesmo da Hostinger).

## Rodar localmente

Requisitos: Node 20.9+ e Docker.

```bash
npm install
cp .env.example .env              # gere um SESSION_SECRET (veja o comentário no arquivo)
npm run db:up                     # sobe o MariaDB local na porta 3308
npm run db:migrar                 # cria as tabelas (aplica drizzle/*.sql)
npm run admin:create -- voce@email.com "Seu Nome" "uma-senha-forte"
npm run db:seed                   # OPCIONAL: jogos e jogadores fictícios
npm run db:seed-financeiro        # OPCIONAL: caixa e mensalidades fictícios
npm run cardapio:inicial          # cria as categorias do cardápio (Espetipão, Espetinho, Porções, Janta, Hambúrguer, Bebidas)
npm run dev                       # http://localhost:3000  ·  admin em /admin
```

Verificações: `npm test` (estatísticas, financeiro e horários do bar), `npm run typecheck`, `npm run lint`, `npm run build`.

## Como funciona

| Área | Endereço | O que tem |
|---|---|---|
| Bar | `/` | Página animada do bar: “aberto agora”, atrações, destaques do cardápio, eventos, galeria, horários e mapa |
| | `/cardapio` | Cardápio por categoria, com preço, foto, “indisponível hoje” e botão de pedir pelo WhatsApp |
| | `/reservas` | Pedido de reserva (mesa, sinuca, bocha, aniversário): monta a mensagem e abre o WhatsApp do bar (nada fica salvo) |
| Time | `/time` | Próximo jogo com contagem regressiva, último resultado, forma, destaques e marcos próximos |
| | `/time/jogos`, `/time/jogos/[id]` | Calendário por temporada; súmula, crônica, quem jogou e retrospecto |
| | `/time/elenco`, `/time/elenco/[id]` | Elenco por posição; perfil com números por temporada, conquistas, parcerias e aproveitamento com e sem o jogador |
| | `/time/estatisticas` | Rankings, gráficos, recordes, duplas, mandante × visitante, desempenho por campo e por adversário, disciplina |
| | `/time/adversarios/[id]` | Confronto direto e quem mais marcou contra cada time |
| | `/confirmar/[token]` | Link pessoal da convocação: o jogador confirma sem senha |
| Admin | `/admin` | Pendências (jogo sem súmula), confirmações, suspensos e pendurados, aniversariantes |
| | `/admin/bar/...` | **Cardápio** (categorias, itens, destaque, “acabou”), **Informações e horários**, **Galeria**. Administrador do bar e admin geral. |
| | `/admin/financeiro` | **Caixa** (entradas, saídas, saldo, gráfico de 6 meses) e **Mensalidades** (gerar o mês, Pagou/Desfazer/Isentar, quem está devendo, cobrança pronta no WhatsApp com PIX). Só administradores. |
| | `/admin/partidas/[id]` | Abas **Convocação** (com mensagens prontas para o WhatsApp), **Súmula** (pelo celular) e **Dados do jogo** |

As estatísticas ficam em `src/lib/stats.ts`. São funções puras e testadas, e tudo é derivado das súmulas: nada é digitado duas vezes.

## Publicar na Hostinger (plano Business, Node.js)

Um único app serve tudo: o bar em `/`, o time em `/time` e o painel em `/admin`. **Não precisa de subdomínio.**

1. **Banco:** hPanel → Bancos de dados → MySQL. Crie o banco e o usuário (senha forte). Anote host, nome, usuário e senha.
2. **Código no GitHub:** suba esta branch para um repositório **privado**.
3. **App:** hPanel → Websites → Adicionar site → **Node.js web app** → GitHub → escolha o repositório e o domínio `bardojuninho.com.br`.
   Configurações detectadas: tipo `next`, build `npm run build`, saída `.next`, Node 22 ou 24.
4. **Variáveis de ambiente** (na etapa de revisão):
   - `DATABASE_URL=mysql://USUARIO:SENHA@HOST:3306/BANCO`
   - `SESSION_SECRET=` um segredo novo (gere com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `SITE_URL=https://bardojuninho.com.br`
5. **SSL:** ative o certificado gratuito e “Forçar HTTPS”.
6. **Criar as tabelas e o primeiro acesso** (uma vez só). Pelo seu PC: hPanel → Bancos de dados → **MySQL remoto** → libere o seu IP. Depois, num terminal na pasta do projeto, use a `DATABASE_URL` de produção só nestes comandos:
   ```bash
   DATABASE_URL="mysql://USUARIO:SENHA@HOST_REMOTO:3306/BANCO" npx tsx scripts/migrar.ts
   DATABASE_URL="mysql://USUARIO:SENHA@HOST_REMOTO:3306/BANCO" npx tsx scripts/cardapio-inicial.ts
   DATABASE_URL="mysql://USUARIO:SENHA@HOST_REMOTO:3306/BANCO" npx tsx scripts/create-admin.ts seu@email.com "Seu Nome" "uma-frase-forte-aqui"
   ```
   Depois, remova o seu IP do MySQL remoto.
7. **Primeiro acesso:** entre em `https://bardojuninho.com.br/admin` com o e-mail e a senha do passo 6. Em **Configurações → Quem pode administrar**, crie o acesso **Administrador do bar** para o Juninho (ele troca a senha no primeiro login).
8. **Backup:** confira se o backup automático do banco está ativado.

> Nunca rode os scripts de demonstração (`db:seed`, `db:seed-financeiro`) em produção. Eles são bloqueados quando `NODE_ENV=production`.

## Versão anterior

O código feito antes desta reconstrução está guardado na branch `arquivo-gpt`.

## Quem acessa o quê

| Papel | Pode mexer em |
|---|---|
| **Administrador geral** | Tudo: bar, time, financeiro, acessos e configurações |
| **Administrador do bar** | Cardápio, preços, fotos, horários, galeria e textos do bar |
| **Editor do time** | Partidas, súmulas, convocação, jogadores, adversários, locais e competições |

O administrador geral cria os acessos em **Configurações → Quem pode administrar**. Cada pessoa troca a própria senha em Configurações → Segurança.

## Segurança

O que o sistema já faz:
- **Senhas** guardadas com bcrypt (custo 12); mínimo de 10 caracteres; senhas comuns são recusadas.
- **Limite de tentativas:** 5 senhas erradas na mesma conta (ou 20 no mesmo endereço) bloqueiam o login por 15 minutos.
- **Histórico de acessos** em Configurações → Segurança: quem entrou, quando, de onde e de qual aparelho. Tentativas erradas aparecem em vermelho.
- **Sessões revogáveis:** trocar a senha desconecta os outros aparelhos; o botão “Desconectar todos os aparelhos” derruba todas as sessões; desativar um acesso tira a pessoa na hora. A sessão expira em 14 dias.
- **Toda ação do painel confere o login no servidor**, e o bar e o financeiro exigem o papel `admin`.
- **Cabeçalhos de segurança:** CSP, anti-clickjacking (o painel não pode ser embutido em outro site), HSTS, nosniff; o painel fica fora do Google.
- Banco protegido contra SQL injection (consultas parametrizadas) e páginas protegidas contra injeção de código (React escapa os textos; o estatuto não aceita HTML).

O que fazer ao publicar na Hostinger:
1. Ativar o **SSL gratuito** e forçar HTTPS no hPanel; usar `SITE_URL=https://...`.
2. Gerar um **`SESSION_SECRET` novo** e longo (nunca reutilizar o de desenvolvimento).
3. Usar **senhas fortes** para o banco e para cada admin; um acesso por pessoa (nada de senha compartilhada).
4. Manter o **backup automático** do banco ativado.
5. Rodar `npm audit` de vez em quando e atualizar as dependências.
