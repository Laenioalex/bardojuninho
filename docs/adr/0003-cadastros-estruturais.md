# ADR 0003 — Cadastros estruturais

- Estado: ACEITA para a Sprint 03
- Data: 17/11/2026
- Decisor: solicitante

## Decisão

Manter conta, pessoa, perfil esportivo e histórico de vínculos em tabelas distintas. O vínculo opcional com uma conta de usuário comum é único. A consulta pessoal resolve a conta pela sessão e filtra o cadastro pelo titular no servidor.

O administrador técnico precisa de MFA para ler os cadastros internos e para gravar qualquer mudança. A gravação e o evento de auditoria são atômicos. O evento contém operador, operação, referência e horário. As tabelas também registram temporadas e adversários, com opção de arquivamento.

Categorias são cadastradas pelo responsável. A mesma pessoa pode ter vínculos simultâneos em categorias diferentes. A substituição encerra somente o vínculo selecionado e inicia o próximo na data de efeito. Datas de negócio não dependem do fuso da máquina. A migração é aditiva.

## Consequências e reversão

Os dados pessoais desta etapa estão limitados ao nome e aos campos esportivos aprovados. Fotos, contatos pessoais e exposição de elenco aguardam decisão. Para voltar à versão anterior, reverta o código e preserve as tabelas e os registros já gravados.
