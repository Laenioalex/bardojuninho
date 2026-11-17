# ADR 0001 — Stack da fundação

- Estado: ACEITA para a Sprint 01
- Data: 17/11/2026
- Decisor: solicitante

## Contexto

A auditoria encontrou documentação e o escudo original em `C:\bar_do_juninho`. A primeira entrega é a página inicial pública, executada localmente, com espaço para incorporar fluxos protegidos em sprints posteriores.

## Alternativas avaliadas

- Next.js com TypeScript concentra interface e futuros fluxos de servidor em um projeto.
- Um site estático teria operação inicial mais simples e exigiria uma decisão adicional para autenticação, APIs e persistência.
- Uma interface e uma API independentes permitem ciclos separados de publicação e acrescentam coordenação à primeira entrega.

## Decisão e consequências

Usar Next.js App Router, TypeScript e npm com lockfile. Importar o escudo do caminho original. A fundação roda localmente sem serviço de dados. A persistência será decidida em sprint própria.

O solicitante indicou a Hostinger como destino futuro. A compatibilidade do plano com o runtime Node.js, o modelo de publicação, os ambientes e a operação do banco deverão ser verificadas antes da homologação.

## Migração e rollback

A fundação parte do pacote registrado em `bea0cd3` e fica na branch `sprint-01-fundacao` até revisão. O rollback consiste em manter a branch fora da principal ou reverter a mudança integrada em commit revisado.

## Aprovação

O solicitante autorizou o prosseguimento da proposta de fundação e indicou a Hostinger na conversa da Sprint 01.
