# Bar do Juninho

Site do **Bar do Juninho** (Rio Maina, Criciúma, SC): cardápio, reservas, sinuca, bocha de carpete, horários e localização.
Inclui o site do time **Bar do Juninho FC** em `/time`: agenda, resultados, elenco e estatísticas automáticas.
Um único admin cuida dos dois, separado em blocos **Bar** e **Time**.

**Stack:** Next.js 16 · React 19 · Tailwind 4 · Drizzle ORM · MySQL/MariaDB (o mesmo da Hostinger).

## Rodar localmente

Requisitos: Node 20.9+ e Docker.

```bash
npm install
cp .env.example .env              # já vem pronto para o banco local
npm run db:up                     # sobe o MariaDB local na porta 3308
npm run db:migrar                 # cria as tabelas (o site também faz isso sozinho ao iniciar)
npm run admin:create -- voce@email.com "Seu Nome" "uma-senha-forte"
npm run db:seed                   # OPCIONAL: jogos e jogadores fictícios
npm run db:seed-financeiro        # OPCIONAL: caixa e mensalidades fictícios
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

## Publicar na Hostinger (plano Business)

Um único site serve tudo: o bar em `/`, o time em `/time` e o painel em `/admin`. Não precisa de subdomínio.
**O site prepara o banco sozinho** na primeira vez que liga (tabelas, categorias do cardápio e o seu acesso de administrador).

1. **Criar o banco:** hPanel → **Bancos de dados** → **Gerenciamento** → preencha nome do banco, usuário e senha → **Criar**. Anote os 4 dados que aparecem (host, nome do banco, usuário, senha).
2. **Criar o site:** hPanel → **Websites** → **Adicionar site** → **Node.js web app** → **GitHub** → repositório `bardojuninho`, branch `main`, domínio `bardojuninho.com.br`. Aceite as configurações que ela sugerir (Next.js).
3. **Variáveis de ambiente** (na tela de revisão), 6 campos:

   | Nome | Valor |
   |---|---|
   | `DB_HOST` | o host do banco (no hPanel; normalmente `localhost`) |
   | `DB_NAME` | nome do banco |
   | `DB_USER` | usuário do banco |
   | `DB_PASSWORD` | senha do banco |
   | `ADMIN_EMAIL` | o seu e-mail (vira o login do painel) |
   | `ADMIN_SENHA` | uma senha forte, com 10+ caracteres e sem o seu e-mail |

4. **Implantar** e ativar o **SSL gratuito** do domínio.
5. **Primeiro acesso:** entre em `https://bardojuninho.com.br/admin` com `ADMIN_EMAIL` e `ADMIN_SENHA`. Depois, por segurança, **apague a variável `ADMIN_SENHA`** na Hostinger (o acesso já foi criado).
6. Em **Configurações → Quem pode administrar**, crie o acesso **Administrador do bar** para o Juninho.

Se algo não funcionar, veja o log do app no hPanel: as linhas `[inicialização]` dizem o que foi feito ou o que falta (ex.: senha recusada).
Atualizações: é só enviar para a branch `main` do GitHub; a Hostinger reimplanta e o site aplica sozinho as mudanças no banco.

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
1. Ativar o **SSL gratuito** e forçar HTTPS no hPanel.
2. O segredo das sessões é gerado sozinho e guardado no banco (ou defina `SESSION_SECRET`, se preferir).
3. Usar **senhas fortes** para o banco e para cada admin; um acesso por pessoa (nada de senha compartilhada).
4. Manter o **backup automático** do banco ativado.
5. Rodar `npm audit` de vez em quando e atualizar as dependências.
