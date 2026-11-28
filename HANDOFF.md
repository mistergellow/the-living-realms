# HANDOFF — onde ficámos (2026-11-28)

Ficheiro para retomar o trabalho numa sessão nova. Ler primeiro `CLAUDE.md`
(regras), depois isto, depois `docs/REQUESTS.md` (pedidos #94–#96 no fim).

## Estado

- Branch de trabalho: `claude/funny-archimedes-kjpque`; tudo também no `main`
  (Railway faz deploy a partir do `main`).
- Verificado: `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm test:e2e`
  (o resultado está no histórico do pedido #96; ver "Nota sobre e2e").

## O que foi feito nesta sessão

| Pedido | O quê                                                                                                        | Onde                                                                              |
| ------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| #94    | **C1 equilíbrio**: orçamento por poder + teste, fator por poder afinado pela simulação, dificuldade por tier | `game-core/src/balance.ts`, `content/ability-power.ts`, `scripts/balance/*`       |
| #94    | Página da personagem: layout novo, seleção múltipla, "Send to storage" de vários itens                       | `characters/sheet/{EquipmentTab,selection}.ts(x)`, `city.service.ts` (`moveMany`) |
| #94    | Página de skills: kit de combate, biblioteca por escola, painel de detalhe                                   | `characters/sheet/AbilitiesTab.tsx`, `sheet.css` (`.sk-*`, `.kit-*`)              |
| #95    | **Monstros escalam**: +20 % de dano por cada ronda em que já usaram o ataque (até +100 %), visível (▲N)      | `combat/engine.ts` (`escalationBonus`), `UnitChips.tsx` — A150                    |
| #95    | **Loot de grupo Need/Greed/Pass** (2+ jogadores, drops do boss, 60 s)                                        | `rift/loot-roll.ts`, `rifts.service.ts`, `LootRoll.tsx` — A151                    |
| #95/96 | **Proposta para aprovar**: identidade dos 36 monstros, 2 ataques bem diferentes por arma, drops temáticos    | `docs/MONSTERS_AND_WEAPONS.md` (secção 4 = perguntas)                             |

Números da simulação (solo): tier 1 ≈ 53 % (todas as armas 42–63 %),
tier 2 ≈ 11 %, tier 3 ≈ 0 %; grupo de 3: tier 3 = 100 %, tier 5 = 65–77 %.

## À espera do dono

1. `docs/MONSTERS_AND_WEAPONS.md` — 6 perguntas (regra dos 2 ataques, tabela
   das armas, regra por tema, escalada com "sabores", identidades, drops
   temáticos D140 e ordem face ao C2).
2. Valores provisórios novos: **A150** (escalada) e **A151** (loot de grupo)
   em `docs/REQUESTS.md` → "Decisões em aberto".
3. Do C1: a Precision dá Focus e isso pesa mais do que o dano (nota em #94).

## Próximos passos (por ordem sugerida)

1. Com a resposta do dono: implementar os **drops temáticos** (D140):
   materiais por tema em `content/themes.ts` / loot do monstro ao morrer
   (hoje `familyMaterials` em `content/rifts.ts` dá-os em qualquer Rift),
   5 materiais novos em `content/items/materials/<id>/`, receitas em
   `professions.ts`.
2. **C2 posições e movimento** (empurrar, puxar, usar-de/atinge) — resolve as
   armas à distância que ainda dominam; muitos ataques da proposta dependem
   disto. Depois C3 (tipos de dano/fraquezas), C4 (estados novos), C7 (ecrã).
3. Depois de cada mudança de combate: `scripts/balance/sim-summary.sh`
   (`TIER=1|2|3`, `RUNS=100`) e, se sair das metas, `scripts/balance/tune.ts`
   (reescreve `ability-power.ts` e os números das armas/skills). Metas D139.

## Como correr

```
service postgresql start; redis-server --daemonize yes   # se a BD/Redis caírem
pnpm infra:up && pnpm db:migrate && pnpm dev
pnpm lint && pnpm typecheck && pnpm test && pnpm test:e2e
RUNS=100 TIER=1 scripts/balance/sim-summary.sh          # equilíbrio a solo
```

## Nota sobre e2e

O teste "screens fit every screen size" às vezes falha por o ecrã do world
boss ficar no ecrã de carregamento (lazy chunk lento com a máquina ocupada);
passa ao repetir sozinho (`pnpm test:e2e -g "screens fit"`).

## Cuidados

- Não tomar decisões de game design sozinho (regra 4 do `CLAUDE.md`).
- Push para o `main` só quando o dono pedir explicitamente.
- `.env` não vai para o git.
