# Mapa de impacto (CHANGE_MAP)

Para cada conceito do jogo: **todos os sítios que têm de mudar** quando o
conceito muda. Usar como checklist. Os caminhos são relativos à raiz do
repositório.

Ordem habitual de alteração: **contrato (shared) → regras (game-core) → base de
dados (db + migração) → servidor → worker → web → testes → documentação**.

> Manter atualizado: ao ligar um ficheiro novo a um conceito, acrescentá-lo aqui.
> Verificação rápida: `grep -rn "<nome>" apps packages e2e --include=*.ts --include=*.tsx`

---

## Conta (account)

- Contrato: `packages/shared/src/api.ts` (`emailSchema`, `passwordSchema`, `registerRequestSchema`, `loginRequestSchema`, `AccountDto` com `isAdmin`, `MeResponse`)
- BD: `packages/db/src/schema.ts` → `accounts` (+ nova migração `pnpm db:generate`)
- Servidor: `apps/server/src/modules/auth/accounts.repository.ts`, `auth.service.ts`, `auth.routes.ts` (`toAccountDto`, `isAdmin` a partir de `ADMIN_EMAILS`)
- Web: `apps/web/src/features/auth/api.ts`, `LoginPage.tsx`, `RegisterPage.tsx`, `guards.tsx`
- Testes: `apps/server/test/auth.test.ts`, `apps/server/test/helpers.ts` (`registerUser`), `e2e/foundation.spec.ts`
- Docs: `DATABASE.md` → accounts

## Password / segurança da conta

- Regras: `packages/shared/src/api.ts` (`PASSWORD_MIN`, `PASSWORD_MAX`)
- Hash: `apps/server/src/modules/auth/password.ts`
- Web: `RegisterPage.tsx` (texto de ajuda usa `PASSWORD_MIN`)
- Testes: `auth.test.ts`, `e2e/foundation.spec.ts` (`PASSWORD`)

## Sessão / login

- BD: `schema.ts` → `sessions`
- Servidor: `apps/server/src/modules/auth/session.service.ts` (cookie `lr_session`, TTL, renovação), `plugins/auth.ts` (`request.auth`, `requireAuth`), `auth.routes.ts` (cookie, logout → `session.revoked`)
- Tempo real: `apps/server/src/realtime/gateway.ts` (fecho com 4001 em `session.revoked`), `packages/server-kit/src/bus.ts` (`ControlMessage`)
- Worker: `apps/worker/src/jobs/maintenance.ts` (`purgeExpiredSessions`)
- Config: `SESSION_TTL_DAYS`, `COOKIE_SECURE` → ver "Variável de ambiente"
- Testes: `auth.test.ts`, `realtime.test.ts`, `apps/worker/test/worker.test.ts`

## Personagem (character) — campos, criação, listagem, apagar

- Contrato: `packages/shared/src/api.ts` (`CharacterDto`, `createCharacterRequestSchema`, `CharacterListResponse`, `CharacterSheetDto`)
- Regras: `packages/game-core/src/character.ts` (validação e normalização do nome)
- BD: `schema.ts` → `characters` (índice único `characters_world_name_uq`) + migração
- Servidor: `apps/server/src/modules/characters/characters.repository.ts`, `characters.service.ts` (`toCharacterDto`, limite, eventos), `characters.routes.ts`
- Tempo real: `gateway.ts` → `enterWorld` (constrói `PresencePlayer` a partir do personagem)
- Web: `apps/web/src/features/characters/api.ts`, `CharacterSelectPage.tsx`, `CharacterCreatePage.tsx`, `CharacterSheetPage.tsx` (rota `/characters/:id`), `active-character.ts`, `PlayEntry.tsx` (rota `/`: entra com o último jogado, `lastPlayed`)
- Testes: `apps/server/test/characters.test.ts`, `helpers.ts` (`createCharacter`), `game-core/test/character.test.ts`, `apps/web/test/world-state.test.ts` (fixture `self`), `e2e/foundation.spec.ts`
- Docs: `DATABASE.md` → characters, `DECISIONS.md` ADR-015

## Atributos (Might, Agility, Precision, Endurance, Intellect, Will)

- Contrato: `packages/shared/src/api.ts` (`ATTRIBUTE_KEYS`, `attributesSchema`, `createCharacterRequestSchema.attributes`, `allocateAttributesRequestSchema`, `CharacterSheetDto.attributePoints`)
- Regras: `packages/game-core/src/attributes.ts` (`ATTRIBUTE_RULES`: base 5, 12 pontos, máx. 10, `freeResets`; `validateCreationAttributes`, `validateCreationAllSpent` (pedido #169: gastar tudo na criação), `resetAttributes`, `validateAllocation`, nomes e resumos); o que dá cada ponto: `attributeGains` / `attributeEffects` e o que é cada stat: `STAT_HELP` (`stats.ts`) — **mudar `STAT_RULES` atualiza estes textos sozinho**
- BD: `characters.attr_might … attr_will`, `characters.attribute_points`, `characters.attribute_resets` (0035) + migrações 0004–0006 e 0008 (rename Vitality/Arcana/Spirit → Endurance/Intellect/Will)
- Servidor: `characters.service.ts` (criação: todos os pontos gastos), `sheet.service.ts` (`baseAttributesOf`, `allocate`, `resetAttributes`, `attributeResetsLeft`), rotas `POST /api/characters/:id/attributes` e `/attributes/reset`
- Web: `AttributeBoard.tsx` + `attributes.css` (quadro dos atributos na criação e na ficha; `useStatTips`), `CharacterCreatePage.tsx` (point buy, `suggestedAttributes`), `sheet/EquipmentTab.tsx` (`Traits`: distribuir após reset, botão Reset, stats em grupos), `sheet/hero.css` (aspeto da ficha), `api.ts` (`useAllocateAttributes`, `useResetAttributes`)
- Combate: `CombatantView.attributes` (totais) → `scalingMultiplier` no motor; Precision → Focus por ronda (`focusPerRound`), Agility → iniciativa
- **Base stats (exploração):** `baseAttributesOf` (`sheet.service.ts`) → `BaseAttributes` (`game-core/src/rift/tests.ts`); ver "Regra dos BASE STATS"
- Simulador: `scripts/simulate-balance.ts` (`BUILDS`)
- Testes: `game-core/test/character-system.test.ts`, `apps/server/test/character-sheet.test.ts`, `helpers.ts` (`VALID_ATTRIBUTES`), `e2e` (botões "Increase …", "Suggested for …" no `createCharacter`; `admin.spec.ts` cria por API com `attributes`)
- **Atributo novo/renomeado:** todos os ficheiros acima + `scaling` das habilidades em `content/abilities.ts` + `describeScaling` + migração de dados

## Estatísticas derivadas (HP, Mana, defesa, iniciativa, esquiva, crítico, poderes)

- Fórmulas (provisórias, num só sítio): `packages/game-core/src/stats.ts` (`STAT_RULES`, `FOCUS_RULES`/`focusPerRound`, `computeStats`, `deriveStats`, `reductionFromRating` = curva de armadura/resistência, `scalingMultiplier`)
- Contrato: `DerivedStatsDto` em `packages/shared/src/api.ts`
- Web: `CharacterSheetPage.tsx` (tabela "Combat stats" e números do herói), `CharacterCreatePage.tsx` (pré-visualização)
- Inimigos: `enemyStats()` em `combat/state.ts` (têm de preencher todos os campos de `DerivedStatsDto`, incluindo `focusPerRound`)
- Testes: `character-system.test.ts`, `character-sheet.test.ts` (valores de HP/defesa), `e2e` (`stat-hp`)
- Futuro: o motor de combate (M2) usa `computeStats`

## Itens, equipamento e qualidade/durabilidade

- Conteúdo (dados): `packages/game-core/src/content/items.ts` (`ITEMS`, `STARTER_WEAPONS`, `STARTER_OFFHANDS`, `STARTER_ARMOR`; `armor`/`magicResist` são ratings); armas → ver "Armas (catálogo)"
- Regras: `packages/game-core/src/equipment.ts` (`planEquip`, duas mãos, `isBroken`, `qualityAfterDefeat`, `DEFEAT_QUALITY_LOSS`)
- Contrato: `EQUIP_SLOTS`, `ItemDto`, `equipRequestSchema`, `unequipRequestSchema` (`api.ts`); erro `INVALID_EQUIPMENT` (`errors.ts`)
- BD: tabela `items` (índice único de slot por personagem, CHECK de qualidade, `upgrade_level`/`specials`/`rune_slots`); migrações de dados `0002_starter_kit_for_existing_characters.sql`, `0011_equipment_slots_and_loadout.sql` (espaços novos)
- Servidor: `modules/characters/items.repository.ts`, `sheet.service.ts` (`equip`, `unequip`, `toItemDto`), `characters.routes.ts` (`/:id/equip`, `/:id/unequip`), kit inicial em `characters.service.ts`
- Web: `CharacterSheetPage.tsx` (tabs), `characters/sheet/EquipmentTab.tsx` (boneco, mochila, drag and drop, stats), `items/ItemTooltip.tsx` (tooltip do item), `items/ItemIcon.tsx` (ícone por tipo de item: `BY_DEF`, `BY_WEAPON`, `SLOT_GLYPH`), `items/slots.ts` (`SLOT_LABELS`, `LEFT_SLOTS`/`RIGHT_SLOTS`), `items/drag.tsx` + `shared/ui/Tooltip.tsx` (drag and drop por ponteiro, `Tooltip`), `sheet/sheet.css`; `api.ts` (`useEquipment`)
- Testes: `character-system.test.ts`, `character-sheet.test.ts`, `e2e`
- Itens feitos pelo admin: ver "Admin e conteúdo personalizado" (`getItemDef` procura primeiro em `ITEMS`, depois no registo)
- **Item novo:** acrescentar em `content/items.ts`; se for arma, o tipo tem de existir em `content/weapons.ts` (a 1.ª habilidade é o ataque básico do tipo) e o desenho em `features/avatar/CharacterAvatar.tsx` (`Weapon`/`Offhand`) + `weapon-art.ts` (`MAIN`, `artFromAbilities`); se for de kit inicial, rever a migração de dados para personagens antigos e `startingSlot`/`BUILDS` do simulador; se puder cair de Rifts, `content/rifts.ts` (`rewards.loot`, `lootRoom`, `secretRoom`)
- **Espaço de equipamento novo:** `EQUIP_SLOTS` (shared), `SLOT_LABELS`/`LEFT_SLOTS`/`RIGHT_SLOTS` (`items/slots.ts`), `SLOT_GLYPH` (`items/ItemIcon.tsx`), itens que o usam (`content/items.ts`), migração de dados para itens equipados no espaço antigo, testes (`character-system.test.ts`, `character-sheet.test.ts`)
- **Item novo:** ícone próprio = PNG `_item_icon_<id>.png` (ver `docs/ICONS.md`); sem PNG, desenho por tipo (`BY_DEF` em `items/ItemIcon.tsx` se o do tipo não servir)

## Habilidades (armas, skills aprendidas, universais)

- Conteúdo (dados): `packages/game-core/src/content/abilities.ts` (`ABILITIES` com dano em intervalo, `scaling` por 2 atributos, efeitos `damage`/`heal`/`block`/`status`/`swap`; `STATUS_NAMES`, `STATUS_DESCRIPTIONS`, `describeTargeting`, `describeEffects`, `describeScaling`)
- Regras: `availableAbilities` em `packages/game-core/src/equipment.ts` (arma equipada + skills **preparadas** + universais, D69), `planLoadout` (8 espaços, só skills aprendidas, sem repetidas)
- Habilidades feitas pelo admin: ver "Admin e conteúdo personalizado" (`getAbility` procura primeiro em `ABILITIES`, depois no registo); **campo novo em `AbilityDef`/`AbilityEffect`** → acrescentar também a `customAbilityInputSchema` (`shared/src/admin.ts`), `toCustomAbilityDef` e ao formulário `AbilityEditor.tsx`
- Contrato: `AbilityDto` (`api.ts`, inclui `effects` e `scaling` em texto), `MAX_PREPARED_SKILLS`, `CharacterSheetDto.learnedSkills`/`loadout`, `loadoutRequestSchema`
- BD: `character_skills` (skills aprendidas por livros; `loadout_slot` 0–7 = preparada; as de arma não se guardam)
- Servidor: `sheet.service.ts` (`abilities`, `learnedSkills`, `loadout`, `setLoadout`, `combatProfile` usa só as preparadas), `items.repository.ts` (`learnedSkills`, `setLoadout`), `characters.routes.ts` (`PUT /:id/loadout`)
- Web: `characters/sheet/AbilitiesTab.tsx` (pedido #94: kit de combate Weapon/Prepared/Basic, biblioteca agrupada por escola com botão +, painel de detalhe; estilos `.sk-*`, `.kit-*`, `.library-*` em `sheet.css`), `api.ts` (`useLoadout`), `CharacterCreatePage.tsx` (habilidades de cada arma inicial); ícones em `shared/ui/AbilityIcon.tsx` (estilos `.ability-icon`/`.school-*` em `styles/global.css`)
- **Número de skills preparadas:** `MAX_PREPARED_SKILLS` (shared) + CHECK `character_skills_loadout_range` (schema + migração)
- Testes: `character-system.test.ts`, `character-sheet.test.ts` (loadout), `e2e` (tab Abilities)
- Futuro: execução em combate no motor M2
- **Pedido #184 — combate 2** (desenho em `docs/SKILLS_REDESIGN.md`):
  - **Recarga / uma vez por luta:** `AbilityDef.cooldown`/`oncePerFight` (`content/abilities.ts`, `WEAPON_POWER_COOLDOWN`), `cooldownLeft`/`canUseNow` e o tique em `startRound` (`combat/engine.ts`), `CombatantView.cooldowns`/`usedOnce` (`packages/shared/src/combat.ts`), editor admin (`AbilityEditor.tsx`, `customAbilityInputSchema`, `content/custom.ts`), barra (`AbilityBar.tsx`, `shared/ui/skill-facts.ts`), cartão (`AbilityCard.tsx`), orçamento (`balance.ts` `cooldownFactor`), `scripts/balance/normalize-abilities.ts`, `scripts/simulate-balance.ts`; testes `combat-2.test.ts`, `balance.test.ts`, `skill-facts.test.ts`, e2e `foundation.spec.ts` (Riposte).
  - **"Brilha quando":** `Shine`/`ShineWhen` (`content/abilities.ts`), `combat/shine.ts`, `applyAbility` (engine), log `shine` (`combat-text.ts`), moldura dourada (`AbilityBar.tsx`, `combat.css`), cartão (`AbilityCard.tsx`).
  - **Marcas e COMBO:** `StatusView.sourceId`, `isCombo`/`payCombo` (engine), `COMBAT_RULES.combo` (`combat/state.ts`), log `combo`.
  - **Golpe pesado / dano real:** `IntentView.preview`/`heavy`, `previewHit`/`refreshIntentPreviews` (engine), `COMBAT_RULES.heavyIntentPct`, `IntentChips` (`UnitChips.tsx`), `incoming` (`CombatPage.tsx`).
  - **Estados novos (12):** `STATUS_IDS` (shared), `STATUS_NAMES`/`STATUS_DESCRIPTIONS`/`HARMFUL_STATUSES` (abilities.ts), `content/effects/<id>/`, `STATUS_COLORS` (`combat-scene.ts`), `EffectIcon.tsx`.
  - **Catálogo (60) / grupo / origem:** `content/skills/<id>/skill.ts`, `skills/index.ts`, `SkillDef.group`/`origin` (`skills.ts`), `content/skill-catalogue.ts` (`skillsByOrigin`, `SKILL_REPLACEMENT`), tipos de dano (`elements.ts`), poderes (`ability-power.ts`); testes `skill-catalogue.test.ts`, `content-folders.test.ts`, `skill-levels.test.ts`.
  - **Skills retiradas (17):** `content/skills/retired/` + `RETIRED_SKILLS` (resolvem em `getSkill`), migração `packages/db/migrations/0037_skills_redesign.sql` (+ `meta/_journal.json`, `0037_snapshot.json`); teste `apps/server/test/character-sheet.test.ts`.
  - **Livros por reino:** `skillBooksFor` (`content/rifts.ts`), `rift/run.ts`; teste `book-drops.test.ts`.
  - **Dificuldade dos tiers / limites de poder:** `RIFT_TIER_RULES.hpByTier/powerByTier` (tier 2), `POWER_LIMITS` (`ability-power.ts`); teste `quality.test.ts`.

## Ícones dos itens (pedidos #73, #75, #177)

- **Guia: `docs/ICONS.md`**; `pnpm icons` (`scripts/icons.ts`) lista cada item/tipo de dano/efeito, se tem imagem e onde pôr o PNG
- Padrões de nomes: `apps/web/src/shared/art.ts` (`ITEM_ICON`, `ITEM_VARIANT`, `WEAPON_ICON`, `WEAPON_HAND`, `ABILITY_ICON`, `DAMAGE_ICON`, `EFFECT_ICON`, `ROOM_ICON`, `PROFESSION_ICON`) — **padrão novo = acrescentar aqui, em `docs/ICONS.md`, em `scripts/icons.ts` e no teste `content-folders.test.ts`**
- Ordem de procura do ícone de um item: `paintedIconFor` em `apps/web/src/features/items/ItemIcon.tsx` (`_item_icon_<id>.png` em qualquer pasta de `content/items/**` → `_weapon_icon_<tipo>.png` → variantes `content/items/_variants/<helm|boots|belt|mask|book>_<n>.webp` por `variant(defId)`, capacetes/botas por peso em `BY_WEIGHT`, espaço → variante em `SLOT_VARIANT` → mobília `FurnitureIcon` → `GLYPHS`); `ItemIcon` (instância) e `DefIcon` (definição) partilham `ItemPicture`
- Moldura/fundo: `content/items/_item_frame.png`, `_item_tile.png`; estilos `.item-icon` em `styles/theme.css` (`::before` = cor da raridade, `::after` = moldura)
- **Item novo:** nada a fazer para o ícone (segue o tipo); imagem própria = `content/items/<grupo>/<id>/_item_icon_<id>.png`

## Pasta por item de craft (pedido #78)

- `packages/game-core/src/content/items/{materials,consumables,tools}/<id>/item.ts` + `_item_icon_<id>.png`; lista em `<grupo>/index.ts`; `items/define.ts` (`defineItem`); juntados em `content/items.ts` (`MATERIALS`, `TOOLS`)
- Ícones encontrados pelo nome: `ITEM_ICON` (`apps/web/src/shared/art.ts`) → `paintedIconFor` (`items/ItemIcon.tsx`, tem prioridade)
- Raridade pelo grau: `GRADE_RARITY`, `gradeRarity` (`gathering.ts`) → `toItemDto` (`sheet.service.ts`); cor do grau = cor da raridade (`[data-grade]` em `global.css`)
- **Item novo:** copiar uma pasta, mudar o `id`/nome dos ficheiros e acrescentar ao `index.ts` do grupo
- Testes: `game-core/test/gathering.test.ts` (pastas e raridade)

## Ícones e pastas das habilidades (pedido #79)

- Ataques/poderes das armas: `content/weapons/<tipo>/_ability_icon_<id>.png` (nomes listados em cada `weapon.ts`; escudo/talismã em `README.md`)
- Skills: `content/skills/<id>/skill.ts` + `_skill_icon_<id>.png`; `skills/index.ts` (ordem por atributo), `skills/define.ts` (`defineSkill`, alvos comuns); `skills.ts` reexporta como `SKILLS`
- Cliente: `ABILITY_ICON` (`apps/web/src/shared/art.ts`) → `AbilityIcon.tsx` (imagem se houver, senão o desenho); CSS `.ability-icon.painted` (`global.css`)
- **Skill novo:** copiar uma pasta de `skills/`, mudar o id e acrescentar a `skills/index.ts` (+ livro e loot automáticos via `SKILLS`)
- Testes: `game-core/test/content-folders.test.ts` (pastas e nomes dos ícones)
- **Cor pelo nível (pedido #80):** `SKILL_LEVEL_RARITY`, `skillLevelRarity` (`skills.ts`) → `AbilityIcon` (`level`, `data-rarity`; CSS `.ability-icon[data-rarity]` em `theme.css`); nível na ficha: `AbilityDto.level` (`AbilitiesTab.tsx`); no combate: `abilityLevels` em `combatProfile` (`sheet.service.ts`) → `rifts.service.ts` → `RunMember` (`rift/run.ts`) → `PartyMemberInput`/`partyCombatant` (`combat/state.ts`) → `CombatantView.abilityLevels` (`shared/combat.ts`) → `AbilityBar` (`levels`, `CombatPage.tsx`); teste em `skill-levels.test.ts`

## Loot do Rift (D55)

- Itens encontrados (Loot/Secret/eventos): `RunState.grants` (`rift/run.ts`) → entregues só na vitória, a quem não saiu: `finish()` (`rifts.service.ts`), juntos com os drops do boss em `RunRewardsDto.items`
- Testes: `apps/server/test/rifts.test.ts` ("kept only if the party beats the Rift")

## Dungeon Threat (simples, D56)

- Regras: `THREAT_RULES`, `threatTier` (`content/rooms.ts`); `RunState.threat`, `addThreat`, `toThreatView` (`rift/run.ts`); fontes: `resolveEvent` (teste falhado), `timeoutRun` (voto sem decisão), `continueRun` (Elite limpa)
- Efeito no boss: `createEncounter({ enemyModifiers })` → `enemyCombatants(..., mods)` (`combat/state.ts`)
- Contrato: `ThreatView`, `RunDto.threat` (`shared/combat.ts`); servidor: `toRunDto`
- Web: `.threat` em `RunPage.tsx` + `rift-map.css`; cabeçalho do boss em `CombatPage.tsx`
- Testes: `game-core/test/rift.test.ts` ("Dungeon Threat"), `rifts.test.ts`

## PvP (teste, D57)

- Motor: `createPvpEncounter`, `CombatState.mode`, `checkEnd` (ramo pvp), `activePartyIds` (jogadores dos dois lados), `resolveRound` (`queueOf` por lado), `partyCombatant(p, side)`
- Corrida: `createPvpRun`, `PVP_ARENA_ID`, `PVP_ARENA_NAME`, `RunMember.team`, `RunState.winner` (`rift/run.ts`)
- Lobbies: `PVP_ARENA_ID`, `PVP_MAX_MEMBERS`, `PVP_TEAM_B_OFFSET`, `LobbyDto.mode` (`shared/social.ts`); `isPvp`, `preferredSlot`, `start` (`lobbies.service.ts`)
- Servidor: `createPvpRun`, `finish` (sem recompensas), `penalise` (sem perda de qualidade), `toRunDto` (estado por equipa; plano da outra equipa escondido)
- Web: cartão "PvP Arena (test)" em `RiftsPage.tsx`; equipas A/B em `LobbyPage.tsx`; `CombatPage.tsx` (`mySide`, "Other team")
- Testes: `game-core/test/combat.test.ts` ("PvP"), `apps/server/test/lobbies.test.ts` ("PvP arena")

## Profissões (D58; Mastery D102–D106, ADR-047, `docs/PROFESSIONS_ARCHITECTURE.md`)

- Conteúdo: `packages/game-core/src/content/professions.ts` (`PROFESSIONS` — 15, atividades com `rank`/`complexity`/`points`; `MASTERY_RANKS`, `MASTERY_RULES`, `rankName`, `MAX_RANK`; ferramentas `ToolType`, `TOOL_TYPE_NAMES`, `TOOL_RULES`; atributos `PROFESSION_ATTRIBUTE_RULES` + `ProfessionDef.attributes`; `RENAMED_PROFESSIONS`; `GATHERING_TERRAIN`; `professionResources`)
- Itens: `content/items.ts` (`MATERIALS`, `TOOLS`, `STARTER_TOOLS`, `ItemDef.tool`, `isStackable`); loja `SHOP_STOCK` (`economy.ts`)
- Regras puras: `packages/game-core/src/professions.ts` (`pointsToNext`, `complexityFactor`, `masteryPoints`, `addMastery`, `attributeBonus`, `toolBonus`, `activityChance`, `repairAmount`, `resolveActivity`)
- Contrato: `packages/shared/src/professions.ts` (`ProfessionDto`, `ActivityDto`, `ActivityResultDto`, `ProfessionProfileDto`); `ItemKind` (`material`, `consumable`, `tool`), `ItemDto.tool`, `ItemDto.quantity` (`api.ts`)
- BD: `character_professions` (`level` = rank 0–5, `xp` = pontos, `attempts`, `successes`, `items_made`; migrações 0009 e 0016); eventos `profession.rank_up`; **TRUNCATE** em `helpers.ts` e `worker.test.ts`
- Servidor: `apps/server/src/modules/professions/` (`professions.service.ts`: rank, ferramentas, atributos BASE, materiais, cooldown, estatísticas, histórico, perfis; `professions.routes.ts`: `/api/characters/:id/professions`, `/:id/professions/profile`, `/by-name/:name/professions/profile`), registado em `app.ts`; ferramentas iniciais em `characters.service.ts`; `ItemDto.tool` em `sheet.service.ts` (`toItemDto`)
- Web: `apps/web/src/features/professions/` (`ProfessionsPage.tsx` com `PROFESSION_SECTIONS`/`RankLadder`, `InspectPage.tsx`, `api.ts`, `professions.css`), rotas `/professions` e `/professions/inspect/:name` (`router.tsx`), link nos amigos (`FriendsPage.tsx`), botão no Hub (`HomePage.tsx`); ícones/tooltip/filtro de ferramentas (`ItemIcon.tsx`, `ItemTooltip.tsx`, `EquipmentTab.tsx`)
- Recolha (pedido #52, ADR-048): `packages/game-core/src/gathering.ts` (`RESOURCE_NODE_RULES`, `resourceNodeAt`, `nodeAmount`, `nodeReadyAt`, `MATERIAL_GRADES`, `GRADE_RULES`, `rollGrade`, `GATHERED_MATERIALS`, `defaultGrade`); `AP_RULES.gatherCost` (`ap.ts`); BD `resource_nodes`, `items.grade` (migração 0017; TRUNCATE em `helpers.ts`/`worker.test.ts`); `giveItem`/`sameGrade` (`bag.ts`) e depositar/retirar (`city.service.ts`) juntam pilhas só da mesma qualidade; `ProfessionDto.node`, `ActivityDto.apCost`, `ActivityResultDto.apSpent`/`produced[].grade`, `ItemDto.grade`; web: nó no `ProfessionsPage.tsx`, `grade-pip` (`ItemIcon.tsx`, `global.css`), "Quality" (`ItemTooltip.tsx`)
- Trabalhos (pedido #56): `JOB_RULES`, `jobSeconds` (`game-core/professions.ts`); BD `profession_jobs` (migração 0018; TRUNCATE em `helpers.ts`/`worker.test.ts`); `startJob`/`settleJob`/`dismissJob`/`runAttempts` (`professions.service.ts`), rotas `…/activities/:activityId/jobs` e `…/professions/jobs/dismiss`; contrato `startJobSchema`, `JobResponseDto`, `JobResultDto`, `ProfessionJobDto`, `ProfessionsDto.job`; web `useStartJob`/`useDismissJob`/`useCancelJob` (refetch quando acaba), `JobBanner`/`JobControls` (`ProfessionsPage.tsx`). **Só tempo real (pedido #142):** `cancelJob` (rota `…/professions/jobs/cancel`, parte proporcional), ocupado = `assertNotWorking` (`professions/busy.ts`, erro `BUSY`) chamado em `characters.service.ts` (`move`) e `rifts.service.ts` (`assertFreeForRift`) — **ação nova que tire o herói do sítio** tem de o chamar
- Tabela de drops da recolha (pedido #81): `ActivityDef.drops`/`DropDef`, `activityItems`, `LEGACY_ACTIVITY_IDS`/`findActivity` (`content/professions.ts`); `dropWeight`/`dropChances`/`resolveActivity` (`game-core/professions.ts`); `dropsDto` e `findActivity` em `professions.service.ts`; contrato `ActivityDto.drops`/`nothingChance`, `GatherDropDto`; web `GatherPanel.tsx` (Here e Crafts; grelha `loot-grid`), estações da página Here (`HomePage.tsx`: `Station`, `StationButton`, painel `place-panel`, `game.css`), `DefIcon` (`ItemIcon.tsx`), `professions.css`; texto da ação em `locations.ts`; testes `game-core/test/professions.test.ts`, `server/test/professions.test.ts`, e2e `foundation.spec.ts`
- Hotzones (pedido #82): `HOTZONE_RULES`, `gatheringDay`, `isDepositHex`, `boomRegion`, `motherlodeHex`, `siteConditions`, `gatheringRumours` (`gathering.ts`); `ChanceInput.site`; servidor `siteOf`/`rumoursDto` e `site` em `runAttempts`/`settleJob`/`perform`; contrato `ProfessionDto.site` (`GatherSiteDto`), `ProfessionsDto.rumours` (`GatherRumourDto`); web `Rumours.tsx` (estação Rumours em `HomePage.tsx`), etiquetas no `GatherPanel.tsx`; testes `game-core/test/gathering.test.ts`. Mudar regiões (`REGION_IDS`) muda o ciclo
- **Equilíbrio do combate (C1, pedido #94):** `packages/game-core/src/balance.ts` (`BUDGET_RULES`, `abilityValue`, `abilityCost`, `budgetRatio`), `content/ability-power.ts` (`ABILITY_POWER`, `POWER_LIMITS`), `RIFT_TIER_RULES.baseHp/basePower/hpPerTier/powerPerTier` (`content/rifts.ts`), teste `test/balance.test.ts`; ferramentas `scripts/simulate-balance.ts` (`TIER`, `ONLY`, `NOGROUPS`, `ROOMS`), `scripts/sim-parallel.sh`, `scripts/balance/{sim-summary.sh,normalize-abilities.ts,tune.ts,spreads.json}`. **Mudar números de um poder** = editar e correr o teste do orçamento; **reequilibrar** = `tune.ts`. **Equipamento (pedido #155):** `SIM=gear` (matriz armas/armaduras/melhorias/efeitos × tiers) e `SIM=expected` (equipamento esperado por tier, `EXPECTED_GEAR`); força por tier em `RIFT_TIER_RULES.hpByTier/powerByTier` — mudar o equipamento esperado = mudar os dois e voltar a simular Sem escala com o grupo (D139)
- **Combate — HUD estável e close-ups (pedido #93):** `CombatPage.tsx` (a barra mantém a forma: `hud-skills[data-waiting]`, `unit-card-slot`, `end-turn[data-ready]`, `combat-field[data-playing]`), `combat.css`; `combat-scene.ts` (`focusOn`, `showBanner`, `hitStop`, `hurt`, câmara `cam`/`camTarget`, `UnitView.dim`). O texto de espera mantém `data-testid="waiting"`
- **Herói em ossos (pedido #91):** `avatar/bone-rig.ts` (`JOINTS`, `BONES`, `boneBox`, `BONE_ART_SCALE`, `BONE_RIG` = articulações do combate/armas, `BONE_PORTRAIT`), `Bones`/`BONE_ART`/`HERO_STYLE` em `CharacterAvatar.tsx` (`RIG` vem de `BONE_RIG` quando `HERO_STYLE = 'bones'`; `combat-scene.ts` e as armas seguem-no), imagens em `avatar/bones/_bone_<id>.png`, folha `art/rig/hero_rig_reference.svg` gerada por `scripts/art/hero-rig.ts`, guia `docs/HERO_RIG.md`. Mudar um osso = mudar `bone-rig.ts` e voltar a gerar a folha
- **Monstros em ossos (pedido #91):** `avatar/monster-rigs.ts` (`BODY_PLANS`, `ENEMY_RIGS`, `enemyRig`), `ENEMY_STYLE`/`MONSTER_ART` em `EnemyAvatar.tsx`, desenho comum `avatar/BoneShapes.tsx`; imagens `avatar/monsters/<monstro>/_bone_<peça>.png`; folha `art/rig/monster_rigs_reference.svg` (`scripts/art/monster-rigs.ts`); guia `docs/MONSTER_RIG.md`. **Monstro novo** = entrada em `ENEMY_RIGS` (sem entrada: humanoide)
- **Mundo vivo (Fase B, pedido #89):** herói na cena (`PlaceCast` em `HomePage.tsx`, CSS `place-hero` em `game.css`); camadas e animações das cenas (`Layer`, `Clouds`, `Crows`, `Fog`, prop `rift` em `LocationScene.tsx`; classes `ps-*` e parallax `--px/--py` em `game.css`); caminhada no mapa (`hexLine`, `animateWalk`, `trailG` em `world/map-scene.ts`); portal (`rifts/PortalIntro.tsx` em `RunPage.tsx`)
- **Combate — proposta (pedido #89):** `docs/COMBAT_REDESIGN.md` (não implementada)
- **Fogueiras nas Rifts (pedido #90):** `CAMPSITE_WEIGHTS`, `RIFT_SIZE_RULES.campsitesPerRoute`, `mapTemplateForTier`, `DEFAULT_MAP_TEMPLATE` (`content/rifts.ts`); `MapTemplate.lastRow` opcional (`rift/map.ts`); testes `rift-size.test.ts`, `rift.test.ts`
- **Som, música e "sentir" de jogo (pedido #87):** `apps/web/src/lib/audio/` (`engine.ts` definições e grafo, `sfx.ts` receitas por nome `SfxName`, `ambience.ts` cenas `AmbienceScene` + `useAmbience`, `ui-sounds.ts` sons automáticos, ligado em `main.tsx`); cenas usadas em `HomePage.tsx`, `WorldPage.tsx`, `RunPage.tsx`, `WorldBossPage.tsx`, `CharacterSelectPage.tsx`, `LoginPage.tsx`; menu de som e ecrã inteiro em `hud/HudTop.tsx`; números a flutuar (`useRolling`/`Floater`, `hud.css`); transições (`viewTransition` em `GameShell.tsx`, `HudTop.tsx`, `HomePage.tsx`; CSS em `game.css`); cursor, foco e botões a afundar em `styles/game-feel.css`; ecrã de carregamento em `index.html` (+ `main.tsx`); `LootReveal.tsx` (recolha e crafting) com `JobResultDto.produced[].itemDefId/gradeIndex` (`professions.service.ts`); ícones `sound`/`mute`/`expand`/`shrink` (`Icon.tsx`); teste `apps/web/test/audio.test.ts`. Som novo = nova receita em `SFX_NAMES`
- **Vida entre Rifts (pedido #85):** `HEALTH_RULES`, `hpLostNow`, `hpNow`, `healthFullAt`, `healAmount` (`game-core/src/health.ts`); `ItemDef.heal` (+ `consumables/*/item.ts`); BD `characters.hp_lost`/`hp_lost_at` (migração 0022); servidor `characters/health.ts` (`healthOf`, `saveHpLost`), `buildSheet` (`health`) e `useItem` (curar) em `sheet.service.ts`, `enterHealth` (vida atual, "too wounded"; usado por `createRun`, `createWorldBossRun`, `createPvpRun`) e `saveHealth` (fim e abandono, todos os modos) em `rifts.service.ts`; contrato `CharacterSheetDto.health`/`HealthDto`; web `HpBar` (`hud/HudTop.tsx`), "Use" no menu do item (`EquipmentTab.tsx`); testes `game-core/test/health.test.ts`, `server/test/rifts.test.ts`.
- Header do jogo (pedido #84): `features/game/hud/HudTop.tsx` + `hud.css` (classes `tb-*`; NÃO usar `hud-*`, já usado no mapa do mundo), ligado em `GameShell.tsx`; fonte `Cormorant Garamond` (`main.tsx`, `--tb-face`); testids `self-name`, `connection-status` (escondido quando online), `top-reputation`, `top-gold`, `top-ap`, `world-tick`
- Página do sítio (pedido #83; Professions saiu em #84): ações de `locationAt` viram estações (botões, testes e2e usam `getByRole('button')`); coisa nova num sítio = novo tipo em `Station` (`HomePage.tsx`)
- Painel estilo PZ (pedido #81): `SkillsPanel.tsx` (tab Professions do `CharacterSheetPage.tsx`); `?p=<id>` abre a profissão em `ProfessionsPage.tsx`
- **Ícones das profissões (pedido #192):** pastas `game-core/src/content/professions/<id>/` (`_profession_icon_<id>.png`, README), `PROFESSION_ICON` (`shared/art.ts`), desenhos provisórios `PROFESSION_GLYPH` (`professions/profession-glyphs.ts`), `ProfessionIcon.tsx` (lista e cabeçalho em `ProfessionsPage.tsx`, cartões em `InspectPage.tsx`), CSS `.prof-icon`/`.prof-head`/`.rank-ladder` (`professions.css`); `scripts/icons.ts`, `docs/ICONS.md`; testes `content-folders.test.ts`, `apps/web/test/profession-glyphs.test.ts`
- **Profissão/atividade nova:** só dados em `content/professions.ts` (+ pasta em `content/professions/<id>/` e desenho em `PROFESSION_GLYPH`) (+ item novo em `MATERIALS`/`TOOLS` se precisar); mudar os 15 ids obriga a migração (como a 0016) e a `RENAMED_PROFESSIONS`
- **Tipo de ferramenta novo:** `ToolType`, `TOOL_TYPE_NAMES`, `TOOLS`, `STARTER_TOOLS`?, `BY_TOOL` (`ItemIcon.tsx`)
- Testes: `game-core/test/professions.test.ts`, `game-core/test/world-systems.test.ts`, `apps/server/test/professions.test.ts` (+ `character-sheet`, `city`, `rifts` contam com as ferramentas na mochila), `e2e` ("professions")

## Armazém e filtros de itens (pedidos #50, #52, #59)

- Posições (pedido #59): BD `items.slot`, `characters.storage_slots` (migração 0020); `ensureSlots`, `firstFreeSlot`, `placeWhere` (`bag.ts`, usados por `giveItem`, `buildSheet`, `equip`/`unequip`, cidade, guildas); `move`/`sort` (`city.service.ts`, rotas `/characters/:id/items/move|sort`, esquemas `moveItemSchema`/`sortItemsSchema`); `compareItemsForSort`, `INVENTORY_RULES.storageSlots` (`economy.ts`); `ItemDto.slot`, `CityDto.storageSlots`, `CityDto.shop[].item`
- Web: `ItemGrid`, `SplitDialog`, `GridTools`, `parseCellKey` (`items/ItemGrid.tsx`); `useInventoryActions` (`city/api.ts`); `DropMods` (Shift) em `drag.tsx`; ficha (`EquipmentTab.tsx`), armazém e loja (`CityPage.tsx`)

- Filtros/pesquisa partilhados: `apps/web/src/features/items/item-filters.ts` (`ITEM_FILTERS`, `itemMatches`, `isGear`) usados por `EquipmentTab.tsx`, `city/Storage.tsx`, `market/MarketPage.tsx`
- Arrastar-e-largar: `useDragAndDrop`/`DragGhost` (`items/drag.tsx` + `shared/ui/Tooltip.tsx`); no armazém `data-drop="bag|storage"` → `storage/deposit|withdraw` (`city.routes.ts`)
- **Vários itens de uma vez (pedido #94):** `useItemSelection` (`items/selection.ts`) em `EquipmentTab.tsx` (barra `.sel-bar`, layout `eq-layout`) e `city/Storage.tsx`; `ItemGrid` aceita `selected` como Set; servidor `moveMany` (`city.service.ts`), rotas `storage/deposit-many|withdraw-many` (`city.routes.ts`), esquema `itemsActionSchema` (`shared/city.ts`); web `useInventoryActions().moveMany` (`city/api.ts`); teste `city.test.ts` ("several items go to storage and back at once")
- **Deitar fora (drop, pedido #68):** rota `POST /characters/:id/items/:itemId/drop` (`characters.routes.ts`, `dropItemRequestSchema` em `shared/api.ts`) → `dropItem` (`sheet.service.ts`: só itens da mochila, funciona em qualquer lado, também num Rift; apaga ou reduz a pilha); web `useEquipment().drop` (`characters/api.ts`), menu do botão direito `ItemMenu` e confirmação `DropDialog` (`items/ItemGrid.tsx`, prop `onContextMenu`), usados em `sheet/EquipmentTab.tsx`, estilos `.item-menu*` (`sheet.css`); testes `character-sheet.test.ts` ("dropping items") e `e2e/foundation.spec.ts`
- Ferreiro, comparação (pedido #54): `CityDto.upgrades[id].compare/preview` (`shared/city.ts`, `city.service.ts` com `weaponInfo`/`upgradeMultiplier`), `SmithCompare` (`city/Blacksmith.tsx`)
- **Tipo de item novo (`ItemKind`):** acrescentar a `ITEM_FILTERS` e a `KIND_LABEL` (`ItemTooltip.tsx`)
- Testes: `apps/server/test/city.test.ts`, e2e "city storage"

## Ecrãs sem scroll (pedido #59, D114)

- `theme.css` (`.screen-body` sem scroll; `.contain` em coluna; painéis com scroll interno); `sheet.css`, `professions.css`, `city.css` (grelhas que enchem o ecrã)
- Teste: `expectFitsViewport` (`e2e/foundation.spec.ts`) verifica `.screen-body` em todos os ecrãs; **ecrã novo:** acrescentar a `screens`/`paths` desse teste

## Tamanho dos Rifts (pedido #60, D117)

- `RIFT_SIZE_RULES`, `riftLength`, `mapTemplateForTier` (`content/rifts.ts`, usado em `siteRift`); `MapTemplate.maxCampsitesPerPath`, `maxOnAnyPath`, `validateMap` (`rift/map.ts`); testes `rift-size.test.ts`, `rifts.test.ts` (servidor)

## Mercado de jogadores (pedidos #63 e #189, D120)

- Regras: `MARKET_RULES` (`economy.ts`); ação `market` no hub (`locations.ts`, `HomePage.tsx`)
- BD: `market_listings` (migração 0021; `price` por unidade desde a 0038) e `market_orders` (pedido #189, migração 0038). Ambas têm TRUNCATE em `helpers.ts` e `worker.test.ts`. Eventos: `market.listed`, `market.sold`, `market.wanted`, `market.filled`. Documentado em `DATABASE.md`
- Servidor: `apps/server/src/modules/market/` (`market.service.ts`, `market.routes.ts` em `/api/characters/:id/market…`), registado em `app.ts`
- **Contrato:** `packages/shared/src/market.ts`:
  - DTOs `MarketDto`, `MarketListingDto` (`unitPrice`), `MarketOrderDto` e `MarketSearchDto`;
  - `MARKET_CATEGORIES`, `MARKET_SORTS` e `marketSearchSchema`;
  - esquemas das ações.
- **Pesquisa e pedidos de compra (pedido #189):**
  - regras puras em `game-core/src/market.ts`: `marketCategoryOf`, `marketItemMatches` e `marketSort`;
  - `MARKET_RULES.maxOrders` e `pageSize` (`economy.ts`);
  - servidor: `search`, `order`, `cancelOrder` e `fill` (`market.service.ts`); `giveToStorage` (`bag.ts`) entrega na cidade.
- **Web:** `market/MarketPage.tsx` (abas Buy, Wanted e Sell), `MarketFilters.tsx`, `market/api.ts` (`useMarket`, `useMarketSearch`, `useMarketAction`) e CSS `market.css` (`mk-*`).
- **Nova categoria:** juntar a `MARKET_CATEGORIES`, `marketCategoryOf` e `CATEGORY_LABELS` (`MarketFilters.tsx`).
- **Testes:**
  - `apps/server/test/market.test.ts`;
  - `game-core/test/market.test.ts`;
  - e2e "city storage".

## Itens com nome e classes de armadura (pedido #62, D119)

- Dados: `packages/game-core/src/content/named.ts` (`NAMED_ITEMS`, `buildNamedItems`, `namedEffects`); `ItemDef.named`, `ItemDef.armorClass`, `ARMOR_CLASS_NAMES`, `NAMED_ITEM_DEFS` (`items.ts`)
- Efeitos: catálogo `AFFIXES` (+ `ignite_attackers`, `bleed_attackers`, tipo `whenHit`, nunca sorteados) em `affixes.ts`; `computeStats` soma `namedEffects` (`stats.ts`); `GearCombatEffects.whenHit` (`shared/api.ts`) → `engine.ts` (dano físico)
- Contrato: `ItemDto.named`, `ItemDto.armorClass` (`toItemDto` em `sheet.service.ts`)
- Web: `ItemTooltip.tsx` (Named · base, efeitos fixos, classe), filtro `named` e pesquisa pelo tipo base (`item-filters.ts`), cor em `theme.css`
- Saque: `namedLoot`, `armorLoot` (`content/rifts.ts`)
- **Item com nome novo:** só uma linha em `NAMED_ITEMS`; **efeito novo:** acrescentar a `AFFIXES` (+ `gearTotals`/`engine` se for um tipo novo)
- Testes: `game-core/test/named.test.ts`

## Tooltips (pedido #61)

- Aspeto único: `theme.css` (`.game-tooltip`, `.ability-tooltip`, `.attr-tip`, `.city-tip`, `.fx-tip`, `.v`, `.kw-*`); texto colorido com `Rich` (`shared/ui/Rich.tsx`: palavras-chave de `ATTRIBUTE_NAMES`, `STATUS_NAMES`, tipos de dano, recursos)
- Usado em `ItemTooltip.tsx`, `AbilitiesTab.tsx`, `AbilityBar.tsx`, `EquipmentTab.tsx` (atributos), `EffectIcon.tsx` (cartão `.fx-hover`/`.fx-tip` em vez de `title`)
- **Atributo/estado novo:** entra sozinho em `Rich`; **tooltip nova:** usar estas classes e `Rich`
- **Spells (pedido #121):** um só cartão `shared/ui/AbilityCard.tsx` (+ `ability-card.css`) usado em `AbilityBar.tsx`, `AbilitiesTab.tsx` (`AbilityTooltipBody`) e `ItemTooltip.tsx` (livros); texto dos efeitos em `describeEffects`/`statusEffectText` (`abilities.ts`)
- **Erros (pedidos #119 → #168):** `FormError` (`shared/ui/FormError.tsx`) publicam a mensagem na notificação de baixo (`toast(…, 'error')`, testid `toast-error`); já não há bolha junto ao clique

## Tema visual (pedido #58, D113)

- Tokens: `apps/web/src/styles/tokens.css` (`--gold-1…4`, `--frame*`, `--glass*`, `--accent*`)
- Tema: `apps/web/src/styles/theme.css` (importado em `main.tsx` depois de `global.css`; regras com `:root` para ganharem às folhas das funcionalidades): painéis, títulos, botões, campos, HUD, menu, ícones de skills (`.ability-icon`) e efeitos (`.fx-icon`), espaços de itens, chips
- **Componente novo:** usar `.panel`, `.panel-title`, `.btn`/`.btn-primary`, `.chip-btn`; cores só pelos tokens

## Guildas (pedido #57, D112)

- Regras: `packages/game-core/src/content/guilds.ts` (`GUILD_RULES`, `GUILD_ICONS`, `GUILD_COLORS`, `checkGuildName`, `checkGuildLand`, `guildRunReputation`)
- Contrato: `packages/shared/src/guilds.ts` (`GuildViewDto`, `GuildDto`, `GuildInviteDto`, esquemas); erros `GUILD_FULL`, `NOT_IN_GUILD`, `ALREADY_IN_GUILD`, `GUILD_NAME_TAKEN` (`errors.ts`)
- BD: `guilds`, `guild_members`, `guild_invites`, `guild_items` (migração 0019); **TRUNCATE** em `helpers.ts` e `worker.test.ts`; eventos `guild.*`
- Servidor: `apps/server/src/modules/guilds/` (`guilds.service.ts`, `guilds.routes.ts` em `/api/characters/:id/guild…`), registado em `app.ts`; reputação: `awardGuildReputation` chamado em `rifts.service.ts` (`finish`, vitória)
- Web: `apps/web/src/features/guild/` (`GuildPage.tsx`, `GuildEmblem.tsx` — ícones PLACEHOLDER, `api.ts`, `guild.css`); rota `/guild` (`router.tsx`); separador "Guild" (`GameShell.tsx`, ícone `banner` em `Icon.tsx`)
- **Ícone novo:** `GUILD_ICONS` + `GLYPHS` em `GuildEmblem.tsx`
- Testes: `apps/server/test/guilds.test.ts`, e2e "guild"

## Admin e conteúdo personalizado (pedido #41, ADR-044)

- Quem é admin: variável `ADMIN_EMAILS` (`apps/server/src/config.ts`, `.env.example`, `playwright.config.ts`, `docs/DEPLOY_RAILWAY.md`) → `isAdminEmail`/`requireAdmin` (`apps/server/src/plugins/auth.ts`) → `AccountDto.isAdmin` (`auth.routes.ts`)
- Contrato: `packages/shared/src/admin.ts` (`customItemInputSchema`, `customAbilityInputSchema`, `customAbilityEffectSchema`, `CustomContentDto`, `AdminCharacterDto`, pedidos `adminGrantItemSchema`/`adminUpdateItemSchema`/`adminTeachSkillSchema`/`adminUpdateCharacterSchema`)
- Regras: `packages/game-core/src/content/custom.ts` (registo: `setCustomContent`, `customItemDef`, `customAbilityDef`, `toCustomItemDef`, `toCustomAbilityDef`), `content/custom-rules.ts` (`validateCustomItem`: espaços por tipo, ataque básico primeiro, duas mãos; `validateCustomAbility`; `customIdFor`); ligações em `getItemDef` (`items.ts`) e `getAbility` (`abilities.ts`)
- BD: `custom_content` (migração 0012); cópias em `items` (`source = 'admin'`) e `character_skills`
- Servidor: `apps/server/src/modules/admin/` (`custom-content.service.ts`: carregar/criar/editar + `content.changed`; `admin.service.ts`: ferramentas de personagem + eventos `admin.*`; `admin.routes.ts`: `/api/admin/*` e `GET /api/content/custom`); `app.ts` (carrega o registo no arranque); `sheet.service.ts` (`sheetOf`)
- Tempo real: `ControlMessage` `content.changed` (`packages/server-kit/src/bus.ts`) → `RealtimeGateway.onContentChanged` (`gateway.ts`)
- Web: `apps/web/src/features/admin/` (`api.ts` com `useCustomContent`, `AdminPage.tsx`, `CharacterTools.tsx`, `ItemEditor.tsx`, `AbilityEditor.tsx`, `catalog.ts`, `fields.tsx`, `admin.css`); `auth/guards.tsx` (`RequireAuth` carrega o conteúdo antes dos ecrãs); rota `/admin` em `router.tsx`; link "Admin" em `CharacterSelectPage.tsx`
- Testes: `game-core/test/custom-content.test.ts`, `apps/server/test/admin.test.ts`, `e2e/admin.spec.ts`; TRUNCATE de `custom_content` em `helpers.ts` e `worker.test.ts`
- Docs: `DATABASE.md` (custom_content, eventos `admin.*`), `DECISIONS.md` ADR-044, `ARCHITECTURE.md` §9
- **Tipo de arma novo / espaço novo / tipo de item novo:** rever `validateCustomItem` (`SLOTS_BY_KIND`, `OFFHAND_TYPES`) e os selects de `ItemEditor.tsx`
- **Estado novo (`STATUS_IDS`):** aparece sozinho nos formulários (vêm de `STATUS_IDS`/`STATUS_NAMES`)

## Nacionalidade / bandeira (pedido #123)

- Dados: `characters.nation` (BD) → `CharacterDto.nation`, `CharacterRefDto.nation`/`LobbyMemberDto` (`social.ts`), `PresencePlayer.nation` (`protocol.ts`)
- Servidor: `friends.service.ts`, `lobbies.service.ts` (`toDto`), `realtime/gateway.ts` (presença)
- Web: `shared/ui/NationFlag.tsx` (cores PLACEHOLDER, A171) usado em `HudTop.tsx` (via `GameShell.tsx`), `CharacterSheetPage.tsx`, `LobbyPage.tsx`, `FriendsPage.tsx`, `WorldPage.tsx`
- **Nação nova:** acrescentar a `FLAGS` em `NationFlag.tsx`

## Dano devolvido no combate (pedido #120)

- `source: 'thorns' | 'counter'` nas entradas `damage` (`packages/shared/src/combat.ts`) ← `hurt` em `engine.ts`; mostrado em `combat-timeline.ts`, `combat-text.ts`, `combat-scene.ts`
- Thorns do equipamento como estado visível: `shownStatuses` (`UnitChips.tsx`), usado em `StatusChips` e no cartão (`CombatPage.tsx`)
- Testes: `game-core/test/affixes.test.ts` ("thorns hurt whoever hits the wearer")

## Mapa da Rift visível (pedido #186, ADR-061)

- **O que o jogador vê:** `toMapDto` (`rift/run.ts`) envia o tipo de todas as
  salas. `MapNodeDto.type` deixou de poder ser `null` (`shared/combat.ts`).
- **Desenho:** `rifts/RiftMap.tsx`, com `RoomIcon`, `ROOM_GLYPH` e
  `reachableRooms`. O CSS está em `rifts/rift-map.css` (o antigo
  `rift-doors.css`), carregado em `app/styles.ts`.
- **Ecrã:** `RunPage.tsx`. As salas usam testid `rift-map`, e as que se podem
  escolher têm `map-room`.
- **Ícones de sala:**
  - ficheiros `content/rooms/<tipo>/_room_icon_<tipo>.png`;
  - código: `ROOM_ICON` em `shared/art.ts` e `scripts/icons.ts`;
  - documentação: `docs/ICONS.md` e `content/rooms/README.md`;
  - o teste `content-folders.test.ts` exige uma pasta por `ROOM_TYPES`.
- **Textos das salas:** `ROOM_TYPE_INFO` (`content/rooms.ts`), usados na
  legenda e nas tooltips.
- **Testes:**
  - `rift.test.ts`: "players see the type of every room…";
  - `apps/server/test/rifts.test.ts`;
  - e2e `foundation.spec.ts` e `mobile.spec.ts`.
- **Novo tipo de sala:** acrescentar a `ROOM_TYPES` e criar a pasta em
  `content/rooms/`. Também é preciso pôr o tipo em `ROOM_GLYPH` e em `ORDER`
  (`RiftMap.tsx`).

## Página dos Rifts (pedido #122)

- `RiftsPage.tsx`: só o Rift do hex + lobbies desse Rift (`LobbySummaryDto.riftId`, `lobbies.service.ts`); world boss e arena PvP em `WorldPage.tsx` (`WorldExtras`)
- e2e: `foundation.spec.ts` (ecrã "rifts" espera `no-rift-here`)

## Caravanas, correio, quadro de encomendas, selo, preços por região (pedido #124, D154)

- **Caravanas:** regras e rotas em `packages/game-core/src/caravans.ts` (`CARAVAN_RULES`, `caravans()` — da tabela `npcs`, pedido #180 —, `caravanRoute`, `caravanNow`, `caravanTrade`); contrato `CaravanDto` em `LocalsDto` (`packages/shared/src/city.ts`, `caravanTradeSchema`); servidor `city.service.ts` (`caravansView`, `caravanTrade`; stock por viagem em `npc_supply` com `supplier_id = caravan:<id>:<trip>`), rotas `/locals/caravan/buy|sell` (`city.routes.ts`); web `people/PeoplePage.tsx`, `world/caravans.ts` (`useCaravans`), `map-scene.ts` (`drawRoads`, `placeCaravans`), `HexMap.tsx`, `WorldPage.tsx`
- **Correio e quadro:** regras `packages/game-core/src/trade-services.ts` (`MAIL_RULES`, `mailQuote`, `BOARD_RULES`, `boardCatalogue`); contrato `packages/shared/src/trade.ts`; BD `mail`, `craft_requests` (migração 0027; **TRUNCATE** em `helpers.ts` e `worker.test.ts`); servidor `apps/server/src/modules/trade/` (registado em `app.ts`); web `features/city/Trade.tsx` (`MailTab`, `BoardTab`), `city/api.ts` (`useTrade`, `useTradeAction`, `useMailQuote`), separadores em `CityPage.tsx`; ações `mail`/`board` em `locations.ts` e `HomePage.tsx` (`ACTION_ICON`, `ACTION_TO`)
- **Selo do artesão:** coluna `crafted_by` em `items`, `market_listings`, `guild_items`; `giveItem` (`craftedBy`, `bag.ts`) chamado em `professions.service.ts` (`give`); passa em `market.service.ts`, `guilds.service.ts`, `trade.service.ts`; `ItemDto.craftedBy` (`toItemDto`); cartão `ItemTooltip.tsx` (`.tip-seal`). **Sítio novo onde itens mudam de dono:** copiar `craftedBy`
- **Preços por região:** `REGIONAL_PRICE_RULES`, `regionalPrice` (`trade-services.ts`) usados em `city.service.ts` (`price`: artesãos, recolhedores, caravanas a vender, mercador errante). **Guerra/território novo:** trocar a região do hex por quem a controla em `regionalPriceFactor`

## Mapa do mundo: quem aparece (pedido #125)

- Só tu e os amigos: filtro em `WorldPage.tsx` (`useFriends` de `social/api.ts`) sobre a presença; tamanho e nome da ficha em `map-scene.ts` (`Token`); e2e `foundation.spec.ts` ("players see each other in real time")

## Fim da Rift e loot em grupo (pedido #126)

- `EndOverlay.tsx` (janela fixa, botões `.end-actions` sempre visíveis), `LootRoll.tsx`, `LootList.tsx` (`LootIcon`, `LootTooltip`, `itemKindText`), `combat.css`; cartão do item `card` em `RunRewardsDto.items` e `LootRollDto.items` (`packages/shared/src/combat.ts`) ← `dropCard`/`dropView`/`lootRollDto` (`rifts.service.ts`); `.game-tooltip` z-index acima da janela (`sheet.css`)

## Trocas cara a cara (pedido #127)

- Contrato `packages/shared/src/exchange.ts` (`EXCHANGE_RULES`, `ExchangeDto`, esquemas); mensagem WS `exchange.updated` (`protocol.ts`) com `onlyCharacterIds` (`server-kit/bus.ts`, `gateway.ts`); `world-state.ts` (`exchangeTick`)
- BD `exchanges` (migração 0028; **TRUNCATE** em `helpers.ts` e `worker.test.ts`); servidor `apps/server/src/modules/exchange/` (registado em `app.ts`)
- Web `features/exchange/` (`api.ts`, `TradeWindow.tsx`, `exchange.css`), montado em `GameShell.tsx`; botão "Trade" no chat do hex (`HomePage.tsx`)
- Testes `apps/server/test/exchange.test.ts`, e2e "face-to-face trade"

## Casas e mobília (pedidos #128, #129, D155/D156)

- Regras `packages/game-core/src/housing.ts` (`HOUSE_RULES`, `BUILD_STAGES`, `ROOM_SIZES`, `FLOORS`, `WALLS`, `FURNITURE_SHOP`, `TROPHY_RULES`, `canPlace`, `footprint`); mobília `content/furniture.ts` (itens `kind: 'furniture'` com `ItemDef.furniture`, juntos a `ITEMS` em `items.ts`; `ItemKind` em `packages/shared/src/api.ts`); receitas em `professions.ts`; troféus no fim da Rift (`rifts.service.ts`, `trophyFor`)
- Contrato `packages/shared/src/housing.ts`; BD `houses`, `house_furniture` (migração 0029; **TRUNCATE** em `helpers.ts` e `worker.test.ts`); servidor `apps/server/src/modules/housing/` (registado em `app.ts`)
- Web `features/housing/` (`HousePage.tsx`, `IsoRoom.tsx` com `Piece`/`FurnitureIcon`, `api.ts`, `housing.css`); rotas em `router.tsx`; ícone da mobília em `ItemIcon.tsx` (`.furniture-icon` em `global.css`); ação `house` em `locations.ts` e `HomePage.tsx`
- **Peça nova:** uma linha em `FURNITURE` (+ loja ou receita); **arte nova:** um `case` em `drawArt` (`IsoRoom.tsx`) e o tipo em `FurnitureArt`
- Testes `game-core/test/housing.test.ts`, `apps/server/test/housing.test.ts`, e2e "a house"

## Lugares da capital (pedido #130)

- Estações: `CAPITAL_PLACES` em `packages/game-core/src/content/locations.ts` (cada lugar abre o primeiro serviço do grupo), ícones/rotas em `HomePage.tsx` (`ACTION_ICON`, `ACTION_TO`); Rumours dentro de People nas capitais (`HomePage.tsx`)
- Página da cidade: `GROUPS` em `CityPage.tsx` (lugar → separadores, com `Tabs` e `Tabs size="sm"`); um ficheiro por serviço (`Storage.tsx`, `Blacksmith.tsx`, `Contracts.tsx`, `Healer.tsx`), props comuns `CityTabProps`/`minutes` em `city/city-tab.ts`. **Serviço novo na cidade:** ficheiro novo em `features/city/`, separador em `TABS` e no grupo certo em `GROUPS`

## Ecrãs sem scroll (pedido #131, D157)

- Grelhas que cabem: `.pane-fit` (`city.css`, células calculadas com `--cols`/`--rows` postos por `ItemGrid.tsx`); páginas do armazém `STORAGE_PAGE` (`city/Storage.tsx`, prop `start` de `ItemGrid`)
- Atributos compactos: `.allocate` em `sheet.css`; lista de profissões `professions.css`/`theme.css`; telemóvel em `global.css` (fim do ficheiro)
- **Ecrã novo:** medir com uma passagem de Playwright (zonas com `scrollHeight > clientHeight`) antes de dar por acabado

## Eventos das Rifts (pedido #132)

- Conteúdo `content/events.ts` (`EVENTS`, `EVENT_RULES`, `describeEventEffects`); regras `rift/run.ts` (`bestTester`, ouro em `resolveEvent`); vista `rifts.service.ts` → `EventApproachView` (`onSuccess`, `onFailure`, `tester`) em `packages/shared/src/combat.ts`; janela `RunPage.tsx` (`.approach*` em `combat.css`)
- Testes `game-core/test/rift.test.ts` ("events (request #132)")

## Log do combate (pedido #134)

- `apps/web/src/features/combat/CombatLog.tsx` (agrupa por ação; texto de apoio em `combat-text.ts`), usado em `CombatPage.tsx`; estilos `.cl-*` em `combat.css`. **Entrada de log nova:** um `case` em `group`/`chip` (e em `describeLog`)

## Força dos skills (pedido #137)

- `SKILL_POWER`/`powerOf` em `content/ability-power.ts` → usados por `scripts/balance/normalize-abilities.ts` (reescreve os números com `WRITE=1`) e por `balance.test.ts`. **Mudar o prémio:** alterar `SKILL_POWER` e correr `WRITE=1 pnpm tsx scripts/balance/normalize-abilities.ts` (rever e repor os ±1 das armas que o arredondamento mexer)

## Rank de aventureiro (pedido #138, D158)

- Regras `packages/game-core/src/adventurer.ts` (`ADVENTURER_RANKS`, `ADVENTURER_RULES`, `examOpen`, `examTier`, `canEnterTier`, `rankForTier`); missões `dailyContracts(id, day, rank)` em `world-life.ts`
- Pontos: `adventurePoints` (pedido #141; coluna `guild_points` na BD) em `ContractDef`/`CONTRACT_RULES`/`ContractDto`
- BD `characters.adventurer_rank`, `characters.guild_points` (migração 0030) → `CharacterDto`/`CharacterRefDto`/`PresencePlayer.adventurerRank`
- Servidor: `city.service.ts` (`contractsView`, `contractTurnIn`, `adventurerView` → `CityDto.adventurer`), `rifts.service.ts` (`addHuntProgress` com missões de Rift, exame no fim da Rift → `RunRewardsDto.rankUp`, `assertAtRift` → erro `RANK_TOO_LOW`)
- Web: `shared/ui/RankBadge.tsx` (ao lado de `NationFlag` em `HudTop`, ficha, lobby, amigos, mundo), cartão em `city/Contracts.tsx`, aviso em `RiftsPage.tsx`; estação `guild` em `locations.ts`
- Testes `world-life.test.ts`, `rifts.test.ts` ("higher tiers need a higher adventurer rank"), `city.test.ts`

## Skills: burst, rebentar, posturas, reações (pedido #139)

- Efeito de dano: `weaponPct` e `consume` em `AbilityEffect` (`content/abilities.ts`) → `engine.ts` (`weaponBasic`, bloco "payoff" no dano); texto em `describeEffects`; valor em `balance.ts` (`referenceWeaponHit`, `payoffChance`); nível em `skillAtLevel` (`skills.ts`); ícone em `EffectIcon.tsx` (`abilityEffectIcons`)
- Estados novos `rage`, `last_stand`, `opportunist`: `STATUS_IDS` (`packages/shared/src/combat.ts`), `STATUS_NAMES`/`STATUS_DESCRIPTIONS`/`statusEffectText` (`abilities.ts`), reações em `engine.ts`, valor em `balance.ts` (`statusValue`), ícones (`EffectIcon.tsx`), cores (`combat-scene.ts`). **Estado novo:** todos estes sítios
- Posturas = estados com `turns: 99` (o orçamento conta `stanceRounds`)
- Testes `positions-statuses.test.ts` ("request #139"), `skill-levels.test.ts`, `balance.test.ts`

## Dungeons fixas (pedido #140, D160, A183)

- Conteúdo e regras: `packages/game-core/src/content/dungeons.ts` (`DUNGEONS`, `DUNGEON_RULES`, `DUNGEON_KINDS`/`DUNGEON_KIND_NAMES`, `DUNGEON_TERRAINS`, `getDungeon`)
- Posição: `placeDungeons`, `dungeonSites`, `dungeonHex`, `MapHex.dungeon` (e `MapHex.rift` = a dungeon) em `world-map.ts`; `riftLayout` afasta as Rifts diárias (`riftSpacing`); `isRiftOpen`/`riftSiteById` aceitam ids `dungeon_*`. **Mudar o mapa** (`buildMap`, regiões) muda as posições
- Rift: `siteRift` (nome, tema fixo, `RiftDef.dungeon`) em `content/rifts.ts`; ação do hex em `locations.ts`
- Servidor: `toRiftDto` (`RiftDto.dungeon`) e loot 1×/dia em `finish` (`rifts.service.ts`, `RunRewardsDto.dailyLootUsed`), `victoriesIn(…, since)` (`rifts.repository.ts`)
- Web: `dungeonMarker` (`world/map-scene.ts`), etiqueta `hex-dungeon` (`WorldPage.tsx`), `dungeon-note` (`RiftsPage.tsx`), `daily-loot-used` (`EndOverlay.tsx`)
- Testes: `game-core/test/dungeons.test.ts`, `server/test/dungeons.test.ts`; quem procura "a Rift de tier 1 mais próxima" exclui dungeons (`firstRiftSite` em `helpers.ts`, `world-systems.test.ts`, e2e `foundation.spec.ts`/`mobile.spec.ts`)

## Navegação do jogo e amigos (pedidos #143–#148)

- Barra de baixo: `BottomNav` em `GameShell.tsx` (Character, World, Here, Crafts, **Guild** com convites)
- Amigos: `AlliesMenu` (`features/social/AlliesMenu.tsx`, `allies.css`) no `HudTop.tsx`; testids `friends-link` (botão), `allies-menu`, `friends`, `friend-row`; `/friends` redireciona (`router.tsx`)
- Estações do Here: `HomePage.tsx` filtra `map` e `npcs` das ações de `locationAt` (o `ACTION.map` continua em `locations.ts`)
- People: `LocalsPanel` (`people/PeoplePage.tsx`: lista `locals-who` + `locals-talk`, `Offer`), CSS `.locals-*` em `city.css`
- Guild: `GuildPage.tsx` (`MyGuild` com `guild-stats` e separadores `guild-tab-*`: `Members`, `Bank`, `Land`); armazém só com terreno em `storageHere`/`assertStorage` (`guilds.service.ts`, A184)
- Rumores removidos da UI e do `ProfessionsDto`; `gatheringRumours` continua em `game-core/gathering.ts` (sem uso no servidor)

## Qualidade dos materiais e armazém por cidade (pedido #149, D162, A185–A187)

- Regras: `packages/game-core/src/quality.ts` (`QUALITY_RULES`, `craftedGrade`, `recipeMinGrade`, `upgradeMinGrade`, `materialSuccessBonus`, `gradedPrice`, `dropGrade`, `takesGrade`, `minGradeText`) e `quality-core.ts` (`gradeOf`, `gearGradeMultiplier`, sem imports — usado por `weapons.ts`, `equipment.ts` (`OwnedItem.grade`, `abilityMultipliers`) e `stats.ts` (armadura) para evitar ciclos); `ChanceInput.materialBonus` (`professions.ts`)
- **Mudar os números da qualidade** = `QUALITY_RULES`/`GRADE_NUMBERS_STEP` e o teste `game-core/test/quality.test.ts`
- Armazém por cidade: `items.storage_city` + tabela `city_storages` (`schema.ts`, migração 0031; **TRUNCATE** em `helpers.ts` e `worker.test.ts`); `STORAGE_RULES`/`storageExpansion` (`economy.ts`); `placeWhere(characterId, place, city)`, `firstFreeSlot(…, city)`, `storageSlotsOf`, `overflowCity` (`bag.ts`); `city.service.ts` (`storageCity`, `assertStoredHere`, `expandStorage`, `CityDto.storageExpansion`/`otherStorages`); rota `…/city/storage/expand`; web `Storage` em `CityPage.tsx` (`storage-title`, `storage-expand`, `other-storages`). **Código novo que ponha algo no armazém** tem de pôr `storageCity`
- Crafting com qualidade: `profession_jobs.material_grades` (migração 0032); `professions.service.ts` (`materials` = mochila + armazém da capital, `pickGrades`, `consumeGrade`, `giveBack`, `giveCrafted`, `ActivityDto.inputs[].minGrade/minGradeName/grades`, `ProfessionJobDto.materials`); `startJobSchema.grades`; web `MaterialPicker`/`cheapestGrade` em `ProfessionsPage.tsx`, `useStartJob` (`grades`), CSS `.mat-*` em `professions.css`
- Ferreiro: `consumeGraded`/`planMaterialUse` e quote `material.minGrade/uses/better` (`city.service.ts`, `shared/city.ts`); web `upgrade-material-*` em `city/Blacksmith.tsx`
- Preços: caravanas `buys[].grades` e venda com `grade` (`caravanTradeSchema`), web `people/PeoplePage.tsx` (`local-sell`)
- Drops das Rifts: `riftGrade` em `rifts.service.ts` (loot, achados e Need/Greed)
- Ficha: `toOwned` (grade do equipamento), `toItemDto` (armadura/dano pela qualidade; raridade do equipamento continua pelos efeitos) em `sheet.service.ts`

## Melhorias de armadura (pedido #150, A188)

- `ARMOR_UPGRADE_MATERIALS`, `upgradeMaterial`, `upgradeQuote` (`economy.ts`); `armorValue`/`ARMOR_UPGRADE_RULES` (`stats.ts`, pedido #154: +10 % por nível, mínimo +1; usado em `computeStats`, `toItemDto` em `sheet.service.ts` e na comparação do ferreiro em `city.service.ts`); `UpgradeStatsDto` (`shared/city.ts`); web `Blacksmith`/`SmithCompare` (`city/Blacksmith.tsx`)

## Ícones de itens nos textos (pedido #151)

- `ItemText` (nomes de itens num texto → ícone + nome) e `ItemName` em `apps/web/src/features/items/ItemText.tsx` (+ `item-text.css`); ligados em `FormError` (todos os erros) e nas mensagens `city-message`. **Texto novo que nomeie itens** = usar `ItemText` ou `ItemName`. Um item novo é reconhecido pelo nome automaticamente (`ITEMS`)
- Ferreiro (pedidos #152/#153): `Blacksmith` em `city/Blacksmith.tsx` — lista `smith-item-<defId>` (Weapons/Armour, pronto/em falta), `smith-detail` com a bigorna (agora → depois, anel da probabilidade), `SmithCompare` (`upgrade-compare`), casas `.smith-slot` de `SmithNeed` (ouro, `upgrade-material-<id>`, essência, scroll; `data-short` = em falta), botão `Upgrade <nome>` que diz o que falta; CSS `.smith-*` em `city.css`

## Escolhas dos eventos das Rifts (pedidos #132, #157)

- `describeEventEffects`, `eventEffectTone` (`content/events.ts`); vista `EventApproachView.onSuccess/onFailure/costs` (`shared/combat.ts`) montada em `rifts.service.ts`; cartões em `RunPage.tsx` (`.event-card`, `.approach[data-tone]`: good/mid/bad/safe/cost) com CSS em `rift-map.css`. **Efeito novo de evento** = acrescentar a `eventEffectTone` se puder magoar

## Estações de crafting (pedido #158, D165, A191)

- Regras `STATION_RULES`, `PROFESSION_STATIONS`, `stationFee` e receitas das estações (fim de `content/professions.ts`); mobília em `content/furniture.ts` (`FurnitureDef.station` em `items.ts`); à venda em `FURNITURE_SHOP` (`housing.ts`)
- Servidor `professions.service.ts`: `stationsHere` (capital + mobília colocada na casa dessa capital), `stationFeeFor`, `payStation` (em `startJob` e `perform`), devolução em `settleJob`; BD `profession_jobs.fee_paid` (migração 0033)
- Contrato `ProfessionDto.station`, `ActivityDto.fee`; web `craft-station` (`professions.css`; era `station-bar`, nome que colidia com as estações da cidade, pedido #185) e custo no botão (`ProfessionsPage.tsx`)
- **Profissão de crafting nova** = acrescentar a `PROFESSION_STATIONS`, uma estação em `furniture.ts`, a receita em `STATION_RECIPES` e à venda em `FURNITURE_SHOP`. Testes que fabricam usam `crafter()` (capital + ouro)

## Ícones dos tipos de dano e dos efeitos (pedido #177)

- Tipos de dano: `content/damage-types/<tipo>/_damage_icon_<tipo>.png` → `DAMAGE_ICON` (`shared/art.ts`) → `DamageIcon`/`DamageType`/`DamageTypes` (`apps/web/src/shared/ui/DamageType.tsx`, desenho provisório e cor em `GLYPH`, CSS `damage-type.css`); usados em `AbilityCard.tsx`, `ItemTooltip.tsx` (tipo da arma, armadura que resiste), `CombatPage.tsx` (`Readout`, `ElementLine`). **Tipo de dano novo:** `DAMAGE_ELEMENTS` (shared), `ELEMENT_NAMES` (`elements.ts`), `GLYPH` + `.dmg-chip[data-element]`, pasta em `content/damage-types/`
- Efeitos (estados e intenções): `content/effects/<id>/_effect_icon_<id>.png` → `EFFECT_ICON` → `EffectIcon` (`shared/ui/EffectIcon.tsx`, `.fx-art` em `effect-icons.css`). **Estado novo:** também a pasta em `content/effects/` (o teste `content-folders.test.ts` falha sem ela)

## People do hex (pedidos #109, #147, #162)

- Ecrã `/people` (`PeoplePage` em `features/people/PeoplePage.tsx`, rota em `router.tsx`, estação People do `HomePage.tsx` é um link); `LocalsPanel` monta `Person { greeting, tabs[] }` — **interação nova com NPCs (rumores, quests…) = um separador novo** na pessoa; CSS `.people-*` em `city.css`
- Fim da Rift: `EndOverlay.tsx` (`.end-banner`, `.end-tiles`, `.end-damage` em `combat.css`); reparar: `repair-pick` em `ProfessionsPage.tsx`
- **Pesquisa global (pedido #177):** `PersonTab.items` (o que cada separador lista) → pesquisa por cima da lista (`people-side-list`, rótulo "Search what they offer") esconde quem não vende/compra nada que combine, `Wares` mostra os ícones do que vendem (ou do que combina), contagem por separador (`people-tab-hits`), testid `people-no-match`; filtros só no painel (`people/PeoplePage.tsx`, `people.css`). Artesãos: pesquisa "Search what they make" em `Artisans` (`CityPage.tsx`, `makes`)

## Amizade com NPCs e página-tipo (pedido #163, D167, A192)

- Regras `packages/game-core/src/npc-friendship.ts` (`FRIENDSHIP_LEVELS`, `FRIENDSHIP_RULES`, `friendshipOf`, `friendPrice`); BD `npc_friendship` (migração 0034; **TRUNCATE** em `helpers.ts`/`worker.test.ts`); servidor `friendships`/`befriend` em `city.service.ts` (ids: `<supplierId>`, `caravan:<id>`, `merchant:<nome>`); contrato `FriendshipDto` e `basePrice` (`shared/city.ts`). **NPC novo com loja** = id próprio, `friendship` no DTO, `friendPrice` no preço e `befriend` na compra
- Página-tipo: `people/PeoplePage.tsx` (`Person { portrait, greeting, friendship, tabs }`, `Friendship`, `Offer` com tooltip) + `people.css`; retrato placeholder `packages/game-core/src/content/npcs/placeholder.png` (fonte `art/npc/placeholder.svg`). **Retratos por NPC (pedidos #173–#175):** `apps/web/src/features/people/npc-art.ts` (`NPC_PORTRAIT`, `npcSlug`, `npcPortraitOf`, `npcPortrait`) → uma pasta para todos, junto das outras imagens (pedido #178): `packages/game-core/src/content/npcs/<nome>/portrait.png`; `<nome>` = nome do NPC e, se faltar, o papel; usado em `people/PeoplePage.tsx` e no `NpcPortrait` dos artesãos (`city/Artisans.tsx`, CSS `.npc-portrait.painted`); teste `apps/web/test/npc-art.test.ts` exige uma pasta por **papel** (os nomes vêm da tabela `npcs`, pedido #180; o retrato carregado no Admin tem prioridade). **Retrato de um NPC** = upload em Admin → NPCs (ou pasta `content/npcs/<nome>/`). Apresentação (pedido #176): retrato grande sem moldura (`.people-stage`, `.people-portrait` com `contain`); miniatura redonda com zoom na cara só para retratos verdadeiros (`img.painted` em `people.css`, `NPC_PLACEHOLDER` em `npc-art.ts`) Back geral: `shared/ui/BackButton.tsx` (+ `PageHeader back=`)
- **Artesãos no People (pedido #182):** `city/Artisans.tsx` exporta `ArtisanOrders` (cartões das encomendas), `artisanWares` e `NpcPortrait`; `people/PeoplePage.tsx` junta cada artesão da capital como `Person` — separador **Order** com um `Offer` por receita (materiais `.artisan-deal` em `people.css`, botão Order) e **Your orders** com as encomendas desse artesão; encomendas noutras capitais numa faixa no topo — com dados de `useCity` (`CityDto.artisans`) e ações `useCityAction` (`artisans/order`, `artisans/collect`; invalida `locals`). Já não há separador Artisans na cidade (`CityPage.tsx`; o lugar "Workshops" passou a "Blacksmith"); o botão Artisans da Home vai para `/people` (`HomePage.tsx`). e2e: `foundation.spec.ts` ("city storage…")

## Avisos e Back (pedido #165)

- Notificações (sucessos e erros, pedido #168): `shared/ui/toast.ts` (`toast`, `useToastMessage(source, message, tone)`), `Toaster.tsx` (montado em `main.tsx`, raiz da app), `toaster.css`; testids `toast` / `toast-error`. **Mensagem nova** = `useToastMessage` com a resposta do servidor (nada de `<p className="city-message">`) ou `FormError` para erros de pedidos. Ícones dos itens nos textos: `DefIcon` em `ItemIcon.tsx` (mesmo desenho do item)
- Back: `shared/ui/BackButton.tsx` + `back-button.css` (placa com ponta); testid `back-button`

## Lojista e mercado (pedido #166, D168, A193)

- Lojista: `shopkeeperIn`/`shopkeeperOf` (`content/npcs.ts`, tabela `npcs`, pedido #180; stock = `offers` do NPC, `SHOP_STOCK` é só o stock inicial) + `npcSellPrice` (`economy.ts`); servidor `shopView`, `shopkeeperBuy`, `shopkeeperSell` (`city.service.ts`; amizade `shop:<capital>`), rotas `locals/shop/buy|sell`; contrato `LocalsDto.shop`; web pessoa "shop" em `people/PeoplePage.tsx`. As rotas antigas `city/shop/*` continuam no servidor (sem UI)
- Pesquisa/filtro do People: `people-tools` em `people/PeoplePage.tsx` (usa `ITEM_FILTERS`/`itemMatches`), CSS em `people.css`
- Mercado: `MarketPage` (`features/market/MarketPage.tsx`), rota `/market`, estação "Market" da capital (`CAPITAL_PLACES.shops` em `locations.ts`, `ACTION_TO` em `HomePage.tsx`)

## Páginas homogéneas: molde, separadores, pesquisa, carregar (pedidos #170, #178)

- **Página nova do jogo = `Page`** (`apps/web/src/shared/ui/Page.tsx`: Back, título, `lead`, `actions`, `width` narrow/normal/wide, `className`, `testId`; usa `PageHeader`). Não escrever `screen-body`/`contain`/`<h1>` à mão. Exceções com layout próprio: `HomePage`, `WorldPage`, ficha do herói (`CharacterSheetPage`), ecrãs fora do jogo (login, personagens, lobby, admin)
- **Separadores = `Tabs`** (`shared/ui/Tabs.tsx` + `tabs.css`: `items` com `badge`/`alert`/`testId`, `size="sm"` para a segunda linha). Usado em People, ficha, cidade, casa, guilda, admin
- **Pesquisa e filtro = `SearchBox` + `FilterChips`** (`shared/ui/Filters.tsx` + `filters.css`, `.grid-tools` para alinhar com botões) e `ITEM_FILTERS`/`itemMatches` (`items/item-filters.ts`). Usado em `ItemGrid.tsx` (`GridTools`), `city/Storage.tsx`, `city/Artisans.tsx`, `market/MarketPage.tsx`, `GuildPage.tsx`, `AbilitiesTab.tsx`, `people/PeoplePage.tsx`
- **A carregar = `Loading`** (`shared/ui/Loading.tsx`; ecrã inteiro: `FullPageMessage`)
- **Dicas flutuantes = `Tooltip`/`useHover`** (`shared/ui/Tooltip.tsx`); arrastar e largar itens em `features/items/drag.tsx`
- Rotas carregadas a pedido: `page(() => import(...), 'Nome')` em `app/router.tsx` (cada página é um ficheiro JS à parte). **Página nova:** rota com `lazy: page(...)`
- **CSS sempre carregado no início, por ordem** (pedido #179): `apps/web/src/app/styles.ts` importa todos os `.css` (primeiro os das features, depois `global.css`, `theme.css`, `game-feel.css`, `filters.css`) e é o primeiro import de `main.tsx`. **CSS novo** = acrescentar a `styles.ts`; `apps/web/test/styles.test.ts` falha se faltar. Sem isto, o CSS de uma página chegava depois do `theme.css` e as classes partilhadas (ex.: `.item-icon` em `sheet.css`) faltavam noutras páginas
- **Um seletor, um bloco** (pedido #193): dentro de cada `.css`, um seletor aparece uma vez por `@media`. **Mudar um estilo** = procurar o seletor no ficheiro e mudar esse bloco, em vez de acrescentar outro mais abaixo (foi assim que a grelha do armazém ficou deformada, pedido #192). Ficaram de propósito em dois blocos 26 seletores, em que juntar mudaria qual regra ganha (sobretudo em `combat.css`). **Componente apagado** = apagar também as suas classes no `.css`

## Drops das Rifts (pedidos #171, #172)

- Tabelas e regras: `packages/game-core/src/content/rifts.ts` — `rewards` (boss: 1 item por jogador), `lootRoom` (~70 % materiais, `LOOT_ROOM_MATERIAL_WEIGHT`), `secretRoom` (acessórios + materiais, `SECRET_ROOM_MATERIAL_WEIGHT`), `THEME_DROP_RULES` (materiais de monstros), `RIFT_GOLD_RULES`, `BOOK_DROP_RULES`/`bookDropPct` (livros), `NAMED_DROP_RULES`/`namedDropPct` (nomeados), `RIFT_DROP_RULES.secretGradeBonus`
- Raridade e qualidade: `AFFIX_RULES.dropAffixWeightsByTier` (`affixes.ts`), `QUALITY_RULES.dropThresholds/dropPerTier` + `dropGrade` (`quality.ts`)
- Onde se rola: `rift/run.ts` (`grant`, `rollMonsterDrops` — materiais por jogador, livros e nomeados por grupo; sala secreta), `apps/server/src/modules/rifts/rifts.service.ts` (`finish`: boss, Need/Greed, `riftGrade`)
- Testes: `game-core/test/book-drops.test.ts`, `themed-drops.test.ts`, `apps/server/test/lobbies.test.ts`

## NPCs na base de dados e editor no Admin (pedido #180, D169, A195, ADR-058)

- Contrato `packages/shared/src/npcs.ts` (`NPC_KINDS`, `GATHERER_ROLES`, `npcInputSchema`, `NpcDto`, `npcPortraitInputSchema`); `LocalsDto.merchant` (pode ser null, tem `id`) e `NpcArtisansDto.orders[].npcId` em `shared/city.ts`
- Registo `packages/game-core/src/content/npcs.ts` (`DEFAULT_NPCS` = semente de uma BD vazia, `setNpcs`, `allNpcs`, `activeNpcs`, `getNpc`, `shopkeeperIn`, `shopkeeperOf`, `friendshipIdOf`, `greetingOf`, `DEFAULT_GREETINGS`, `npcProblem`). Leem dele: `npc-artisans.ts` (`npcArtisans`, `getNpcArtisan`, `npcArtisansIn`), `npc-locals.ts` (`suppliersAt`, `getSupplier`, `wanderingMerchant`), `caravans.ts` (`caravans`, `getCaravan`, `caravanNow`)
- BD `npcs` (definição em jsonb) e `npc_portraits` (bytea), migração `0036_npcs.sql` (também muda a amizade do mercador para `merchant:zarek`). **Não** estão no TRUNCATE dos testes: o servidor volta a semear a tabela vazia (`server/test/npcs.test.ts` limpa-a e chama `t.npcs.reload()`)
- Servidor `apps/server/src/modules/npcs/` (`NpcService`: `reload` semeia e enche o registo, `create`/`update`/`setPortrait`/`removePortrait`; rotas `GET /api/npcs`, `GET /api/npcs/:id/portrait`, `POST|PUT /api/admin/npcs`, `PUT|DELETE /api/admin/npcs/:id/portrait`); registado em `app.ts` (`BuiltApp.npcs`, recarrega com `content.changed`); usado por `city.service.ts` (`shopView`, `shopkeeperHere`, `localsView`, `merchantBuy`, `artisansView`)
- Web: `useNpcs` (carregado em `auth/guards.tsx` antes de qualquer ecrã), `useSaveNpc`, `useNpcPortrait` (`admin/api.ts`); editor `admin/NpcEditor.tsx` (separador NPCs em `AdminPage.tsx`, CSS `.adm-npc-pick`, `.adm-portrait`, `.adm-offers` em `admin.css`); itens à escolha em `admin/catalog.ts` (`itemGroups`, grupo "Tools & other"); saudação e retrato em `people/PeoplePage.tsx` (`said` → `greetingOf`), `city/Artisans.tsx` (`NpcPortrait`), `people/npc-art.ts` (`npcPortrait(id, name, role)`: upload → pasta do nome → pasta do ofício → placeholder); mapa `world/map-scene.ts` (`caravans()`)
- Testes: `game-core/test/npc-registry.test.ts`, `server/test/npcs.test.ts`, `e2e/admin.spec.ts` (NPCs), `web/test/npc-art.test.ts`
- **Tipo novo de NPC** = `NPC_KINDS` (shared) + check da tabela (`schema.ts` + migração) + registo/regras em game-core + `npcProblem` + formulário em `NpcEditor.tsx` + quem o usa no servidor. **Campo novo** = `npcInputSchema` + `base()` em `content/npcs.ts` + `NpcEditor.tsx`

## Reinos dos Rifts, regras e identidades dos monstros (pedido #183, D170, A196, ADR-059)

- Um reino = pasta `packages/game-core/src/content/realms/<id>/`: `realm.ts` (`RiftTheme`: materiais, `rule`, `scale`, salas, boss) e `monsters.ts` (`MONSTER_ABILITIES`, `MONSTERS`); peças comuns em `realms/kit.ts` (só imports de tipos). Registo em `content/themes.ts` (`RIFT_THEMES`, `themeRuleFor`, `themeRuleValues`, `refreshThemeRule`); habilidades juntas em `content/abilities.ts`, monstros em `content/enemies.ts` (`withRealm` põe o `theme`)
- **Reino novo** = pasta nova + entrada em `RIFT_THEMES` + id da regra em `ThemeRuleView['id']` (`shared/combat.ts`) + o efeito da regra em `themeRuleTick`/`onEnemyFalls` (`combat/engine.ts`) + material especial (`content/items.ts`) + afinar `scale` com `SIM=themes TIER=1 pnpm sim`; o teste `game-core/test/realms.test.ts` confere que as salas só usam monstros do próprio reino
- Regras e escalada no motor: `combat/engine.ts` (`themeRuleTick`, `onEnemyFalls`, `refract`, `flavourOf`, `escalationBonus`, `resolveIntent`), números em `COMBAT_RULES.escalationFlavours` (`combat/state.ts`); força do reino aplicada em `rift/run.ts`; contrato `ThemeRuleView`, `ESCALATION_FLAVOURS`, `IntentView.flavour/boostPct`, `CombatView.themeRule`, `RiftDto.realm` (`shared/combat.ts`)
- Identidades (`EnemyDef.horde`, `devours`, `deathBurst`, `martyr`, `silencedByDamage` em `content/enemies.ts`) — tratadas em `combat/engine.ts`
- Web: regra por cima do combate (`CombatPage.tsx`, `.realm-rule` em `combat.css`); texto da escalada `escalationText` (`UnitChips.tsx`); reino no cartão do Rift (`rifts/RiftsPage.tsx`, `toRiftDto`/`realmOf` em `server/modules/rifts/rifts.service.ts`)
- Estado **Pinned** (Reload & Pin): `STATUS_IDS` (shared), `STATUS_NAMES`/`STATUS_DESCRIPTIONS`/`statusEffectText` (`content/abilities.ts`), `BUDGET_RULES.status.pinned` (`balance.ts`), `moveUnit`/`addStatus` (`engine.ts`), `EffectIcon.tsx`, `combat-scene.ts` (`STATUS_COLORS`), pasta `content/effects/pinned/`. Campo `gainFocus` do dano: `AbilityEffect` + `describeEffects` (`abilities.ts`), `abilityValue` (`balance.ts`), motor
- Armas da espada/besta: `content/items.ts` (`training_sword`, `light_crossbow`), `content/ability-power.ts`, `shared/ui/AbilityIcon.tsx`, `content/elements.ts` (Cleave e Piercing Bolt ficam para itens do Admin)
- Simulação: `scripts/simulate-balance.ts` (`SIM=themes`, `THEME`), `scripts/balance/fuzz-combat.ts`

## Aspeto de jogo no PC (pedido #185)

- **Regra:** as palavras vão para os tooltips (`title`, cartões) e o ecrã mostra ícones e números grandes. A arte já decidida não se toca: retratos (`CharacterToken`), herói e monstros em ossos (`avatar/`), ícones pintados (`docs/ICONS.md`)
- **Barra de baixo = dock de ícones com tecla:** `BottomNav` em `features/game/GameShell.tsx`; teclas em `features/game/nav-hotkeys.ts` (`NAV_HOTKEYS`, `navHotkey`: C, M, H, K, G); CSS `.game-nav`, `.nav-item`, `.nav-key`, `.nav-label` (nome ao passar o rato) em `game.css`. Teste `apps/web/test/nav-hotkeys.test.ts`. **Destino novo na barra** = entrada em `items` + tecla livre em `NAV_HOTKEYS` (não usar dígitos nem R)
- **HUD de cima:** `hud/HudTop.tsx`. As palavras "Health", "Action points" e "gold" e o "N online · tick" só existem para leitores de ecrã (`sr-only`). O e2e verifica o tick com `toBeAttached`
- **Cidade (`HomePage.tsx` + `game.css`):**
  - nome em faixa ao centro (`.place-plate`), com a descrição e as coordenadas no `title`;
  - objetivo e atividade como uma só linha clicável (`.next-step`, `.is-activity`, com `hint` curto);
  - estações como medalhões redondos em arco (`.station-bar`, `.station-art`);
  - chat recolhido num botão com a última frase (`HexChat`, `.hex-chat-folded`; o e2e abre-o com o botão "Chat")
- **Combate (`CombatPage.tsx` + bloco "Request #185" no fim de `combat.css`):**
  - Log e Abandon passam a botões redondos (`tb-ring-btn`; o `aria-label` mantém os nomes);
  - temporizador redondo;
  - a regra do reino mostra só o nome (o texto fica no `title`);
  - intenções em medalhão (`.intent-card`);
  - dano a caminho em número grande (`.incoming`);
  - habilidades grandes sem nome por baixo (o nome está no tooltip `AbilityCard`);
  - "End turn" redondo;
  - o cartão do lado direito não mostra o próprio herói;
  - o log fechado não mostra nada
- **Ficha:** a ajuda do saco passou a `.help-dot` "?" (`EquipmentTab.tsx`, CSS em `global.css`)
- **Cabeçalho de página:** `shared/ui/PageHeader.tsx`. Grelha de três colunas: Back, título ao centro e ações. O `lead` aparece dentro de `.page-help` (um "?" com `.page-lead` em tooltip). CSS em `theme.css` ("Every in-game page introduces itself")
- **Congelar (motor):** `addStatus` e o início de ronda em `combat/engine.ts`. Uma ronda Frozen dá `stun_immune`; durante essa proteção o Chill pára em `freezeAtChill − 1` (A199). Teste em `game-core/test/positions-statuses.test.ts` ("no freeze-lock")
