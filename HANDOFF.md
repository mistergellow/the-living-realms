# HANDOFF — onde ficámos (2026-12-05, pedido #180)

Ficheiro para retomar o trabalho numa sessão nova. Ler primeiro `CLAUDE.md`
(regras), depois isto, depois `docs/REQUESTS.md` (pedidos #173–#180 no fim).

## Estado

- Branch de trabalho: `claude/beautiful-goodall-jphgg4`; o Railway faz deploy a partir
  do `main`. Push para o `main` só quando o dono pedir.
- Pedidos #179 (NPCs na base de dados) e #180 (este handoff) juntados por cima dos
  #177/#178 de outra conversa (limpeza do código, ícones, pastas por contexto:
  `features/people`, `city/Artisans.tsx`…) e enviados para o `main` a pedido do dono.
  No primeiro arranque, o servidor cria/enche a tabela `npcs`.
- Verificado depois de juntar: `pnpm lint`, `pnpm typecheck`, `pnpm test` e
  `pnpm test:e2e` — ver o fim do pedido #180 em `docs/REQUESTS.md`.

## O que foi feito (pedidos #173–#179)

| Pedido    | O quê                                                                                                                          | Onde                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| #173–#175 | Retratos de NPC por pasta: `npc/<nome ou ofício>/portrait.png` (uma pasta para todos)                                          | `apps/web/src/features/people/npc-art.ts`, `people/npc/*/`   |
| #176      | Retrato grande sem moldura; miniatura redonda com zoom na cara                                                                 | `people/people.css`, `people/PeoplePage.tsx`                 |
| #179      | **NPCs na base de dados** + separador **Admin → NPCs** (nome, sítio, saudação, o que vendem, ativar, criar, upload do retrato) | ver `docs/CHANGE_MAP.md` → "NPCs na base de dados" e ADR-058 |

Pontos-chave do #179:

- Tabelas `npcs` (definição jsonb) e `npc_portraits` (bytea), migração `0036_npcs.sql`.
- Registo em game-core (`content/npcs.ts`: `setNpcs`, `getNpc`, `shopkeeperIn`, `DEFAULT_NPCS`);
  o servidor e cada cliente enchem-no (`GET /api/npcs`). Tabela vazia → semeada com `DEFAULT_NPCS`.
- Ids fixos (amizade, encomendas e stock seguem o NPC quando o nome muda); o tipo não muda.
- Gatherers fora das capitais continuam gerados e anónimos (nome = ofício); um posto à mão
  num hexágono substitui o gerado.
- Retrato: upload → pasta do nome → pasta do ofício → placeholder. O dono já pôs retratos
  de `brannoc_the_stout`, `woodcutter`, `miner`, `farmer` nas pastas.

## À espera do dono

1. A195: nomes provisórios dos NPCs (lista em `docs/REQUESTS.md`) — muda-os no Admin.
2. O Brannoc tem retrato na pasta; pode fazer upload no Admin para não depender do nome.
3. Decisões antigas ainda em aberto: ver `docs/REQUESTS.md` → "Decisões em aberto".

## Próximos passos possíveis

- Retratos por ofício que faltam: `fisher`, `shopkeeper`, `caravan`, `wandering_merchant`
  e as profissões dos artesãos (pastas já existem em `apps/web/src/features/people/npc/`).
- Se os retratos crescerem muito, passar `npc_portraits` para armazenamento de ficheiros
  (mesmo URL) — ADR-058.

## Como correr

```
# contentor novo: Postgres e Redis locais (não há Docker)
service postgresql start || true; redis-server --daemonize yes
su postgres -c "psql -c \"CREATE USER realms WITH PASSWORD 'realms' SUPERUSER;\""
su postgres -c "createdb -O realms living_realms_test"; su postgres -c "createdb -O realms living_realms"
cp .env.example .env
pnpm install && pnpm db:migrate
DATABASE_URL=postgres://realms:realms@localhost:5432/living_realms_test pnpm db:migrate
pnpm lint; echo $?    # e pnpm typecheck; echo $?  (pelo código de saída, pedido #139)
pnpm test && pnpm test:e2e --trace off
```

Nota: não guardar os dados do Postgres em `/tmp/claude-0` — a pasta perde as permissões
e o Postgres cai a meio dos testes (aconteceu no #179).

## Cuidados

- Não tomar decisões de game design sozinho (regra 4 do `CLAUDE.md`).
- Registar cada pedido em `docs/REQUESTS.md` e atualizar `docs/CHANGE_MAP.md`.
- `npx prettier --write` só nos ficheiros mexidos (formatar pastas inteiras mexe em
  ficheiros alheios).
- Push para o `main` só quando o dono pedir explicitamente. `.env` não vai para o git.
