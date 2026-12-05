# HANDOFF — onde ficámos (2026-11-28, pedido #97)

Ficheiro para retomar o trabalho numa sessão nova. Ler primeiro `CLAUDE.md`
(regras), depois isto, depois `docs/REQUESTS.md` (pedido #97 no fim).

## Estado

- Branch de trabalho: `ccr-37e09673-n8g7mr` (igual ao `main` desde o pedido #108; o Railway
  faz deploy a partir do `main` — só fazer merge quando o dono pedir).
- Verificado: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`
  (pedido #97: game-core 216, server 120, web 23, e2e 14 — tudo verde).

## O que foi feito (pedido #97)

| O quê                                                                                                      | Onde                                                                               |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Freeze no ataque inimigo** corrigido (faixa destruída + erro que parava o ticker do PixiJS)              | `rifts/combat-scene.ts` (`showBanner`, `safely`)                                   |
| Buffs/debuffs legíveis: moldura ▲ dourada / ▼ vermelha, toque abre o cartão, estados por extenso no cartão | `shared/ui/EffectIcon.tsx`, `effect-icons.css`, `CombatPage.tsx` (`UnitCard`)      |
| **C2**: posições de uso, −35 % à distância da frente, empurrar/puxar/avançar/recuar (A152, A157)           | `content/abilities.ts` (`positionRule`), `engine.ts` (`positionCheck`, `moveUnit`) |
| **C4**: estados com regras próprias (A156)                                                                 | `engine.ts`, `COMBAT_RULES`, `STATUS_DESCRIPTIONS`                                 |
| **Drops temáticos** (D140, A153–A155): materiais por tema, drop ao morrer, 5 materiais novos, Void Essence | `themes.ts`, `rifts.ts` (`THEME_DROP_RULES`), `rift/run.ts`, `economy.ts`          |
| Fuzzer do combate (Rifts ao acaso, procura erros/bloqueios)                                                | `scripts/balance/fuzz-combat.ts`                                                   |

Simulação (solo): tier 1 ≈ 53 % (41–61 % por arma), tier 2 ≈ 13 %, tier 3 ≈ 0–2 %;
grupo de 3: tier 3 ≈ 100 %.

## À espera do dono

1. `docs/MONSTERS_AND_WEAPONS.md` §4 — perguntas 1–5 (2 ataques por arma,
   regra por tema, escalada com sabores, identidades). A 6 (drops) foi feita
   com valores provisórios (A154).
2. Valores provisórios novos A152–A157 em `docs/REQUESTS.md`.
3. Precision → Focus (manter, abrandar ou limitar) — explicado no pedido #97.
4. O cenário do combate/Rift (o dono ainda não gosta) — entra no C7.

## Próximos passos

1. C3 (tipos de dano e fraquezas) — `docs/COMBAT_REDESIGN.md` pilar 2.
2. C7 (ecrã de combate e cenário) — pedir ao dono o que não gosta primeiro.
3. Inimigos com restrição de posição (hoje só os heróis têm, A152).
4. Depois de cada mudança de combate: `RUNS=150 NOGROUPS=1 TIER=1 scripts/balance/sim-summary.sh`
   e, se sair das metas (D139), `ROUNDS=10 RUNS=80 DAMP=150 pnpm tsx scripts/balance/tune.ts`;
   `RUNS=500 pnpm tsx scripts/balance/fuzz-combat.ts` para apanhar erros.

## Como correr

```
service postgresql start; redis-server --daemonize yes   # se a BD/Redis caírem
# contentor novo: criar o utilizador/BDs
su postgres -c "psql -c \"CREATE USER realms WITH PASSWORD 'realms' SUPERUSER;\""
su postgres -c "createdb -O realms living_realms_test"; su postgres -c "createdb -O realms living_realms"
cp .env.example .env
pnpm db:migrate && pnpm dev
pnpm lint && pnpm typecheck && pnpm test && pnpm test:e2e
```

## Cuidados

- Não tomar decisões de game design sozinho (regra 4 do `CLAUDE.md`).
- Push para o `main` só quando o dono pedir explicitamente.
- `.env` não vai para o git.
