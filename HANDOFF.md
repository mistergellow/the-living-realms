# HANDOFF — onde ficámos (2026-12-05, pedido #178)

Ficheiro para retomar o trabalho numa sessão nova. Ler primeiro `CLAUDE.md`
(regras), depois isto, depois `docs/REQUESTS.md` (pedidos #173–#178 no fim).

## Estado

- Branch de trabalho: `claude/beautiful-goodall-jphgg4`. O Railway faz deploy a
  partir do `main`; push para o `main` só quando o dono pedir.
- **Por enviar para o `main`:** o pedido #177 (NPCs na base de dados) está só no
  branch (commits `d0dd53a` + merge `b81d12d`). O `main` está em `0cb4aaf`
  (uploads de retratos do dono). Quando o dono disser, `git push origin HEAD:main`
  (é fast-forward). No primeiro arranque, o servidor cria/enche a tabela `npcs`.
- Verificado no #177: `pnpm lint`, `pnpm typecheck`, `pnpm test` (game-core 275,
  server 148, web 27, worker 3, db 2) e `pnpm test:e2e` (18) — tudo verde.

## O que foi feito (pedidos #173–#177)

| Pedido    | O quê                                                                                                                          | Onde                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| #173–#175 | Retratos de NPC por pasta: `npc/<nome ou ofício>/portrait.png` (uma pasta para todos)                                          | `apps/web/src/features/city/npc-art.ts`, `npc/*/`            |
| #176      | Retrato grande sem moldura; miniatura redonda com zoom na cara                                                                 | `city/people.css`, `Locals.tsx`                              |
| #177      | **NPCs na base de dados** + separador **Admin → NPCs** (nome, sítio, saudação, o que vendem, ativar, criar, upload do retrato) | ver `docs/CHANGE_MAP.md` → "NPCs na base de dados" e ADR-058 |

Pontos-chave do #177:

- Tabelas `npcs` (definição jsonb) e `npc_portraits` (bytea), migração `0036_npcs.sql`.
- Registo em game-core (`content/npcs.ts`: `setNpcs`, `getNpc`, `shopkeeperIn`, `DEFAULT_NPCS`);
  o servidor e cada cliente enchem-no (`GET /api/npcs`). Tabela vazia → semeada com `DEFAULT_NPCS`.
- Ids fixos (amizade, encomendas e stock seguem o NPC quando o nome muda); o tipo não muda.
- Gatherers fora das capitais continuam gerados e anónimos (nome = ofício); um posto à mão
  num hexágono substitui o gerado.
- Retrato: upload → pasta do nome → pasta do ofício → placeholder. O dono já pôs retratos
  de `brannoc_the_stout`, `woodcutter`, `miner`, `farmer` nas pastas.

## À espera do dono

1. Autorizar o push do #177 para o `main`.
2. A195: nomes provisórios dos NPCs (lista em `docs/REQUESTS.md`) — muda-os no Admin.
3. O Brannoc tem retrato na pasta; pode fazer upload no Admin para não depender do nome.
4. Decisões antigas ainda em aberto: ver `docs/REQUESTS.md` → "Decisões em aberto".

## Próximos passos possíveis

- Retratos por ofício que faltam: `fisher`, `shopkeeper`, `caravan`, `wandering_merchant`
  e as profissões dos artesãos (pastas já existem em `npc/`).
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
e o Postgres cai a meio dos testes (aconteceu no #177).

## Cuidados

- Não tomar decisões de game design sozinho (regra 4 do `CLAUDE.md`).
- Registar cada pedido em `docs/REQUESTS.md` e atualizar `docs/CHANGE_MAP.md`.
- `npx prettier --write` só nos ficheiros mexidos (formatar pastas inteiras mexe em
  ficheiros alheios).
- Push para o `main` só quando o dono pedir explicitamente. `.env` não vai para o git.
