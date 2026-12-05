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
- Web: `CharacterSheetPage.tsx` (tabs), `characters/sheet/EquipmentTab.tsx` (boneco, mochila, drag and drop, stats), `sheet/ItemTooltip.tsx` (tooltip do item), `sheet/ItemIcon.tsx` (ícone por tipo de item: `BY_DEF`, `BY_WEAPON`, `SLOT_GLYPH`), `sheet/slots.ts` (`SLOT_LABELS`, `LEFT_SLOTS`/`RIGHT_SLOTS`), `sheet/drag.tsx` (drag and drop por ponteiro, `Tooltip`), `sheet/sheet.css`; `api.ts` (`useEquipment`)
- Testes: `character-system.test.ts`, `character-sheet.test.ts`, `e2e`
- Itens feitos pelo admin: ver "Admin e conteúdo personalizado" (`getItemDef` procura primeiro em `ITEMS`, depois no registo)
- **Item novo:** acrescentar em `content/items.ts`; se for arma, o tipo tem de existir em `content/weapons.ts` (a 1.ª habilidade é o ataque básico do tipo) e o desenho em `features/avatar/CharacterAvatar.tsx` (`Weapon`/`Offhand`) + `weapon-art.ts` (`MAIN`, `artFromAbilities`); se for de kit inicial, rever a migração de dados para personagens antigos e `startingSlot`/`BUILDS` do simulador; se puder cair de Rifts, `content/rifts.ts` (`rewards.loot`, `lootRoom`, `secretRoom`)
- **Espaço de equipamento novo:** `EQUIP_SLOTS` (shared), `SLOT_LABELS`/`LEFT_SLOTS`/`RIGHT_SLOTS` (`sheet/slots.ts`), `SLOT_GLYPH` (`sheet/ItemIcon.tsx`), itens que o usam (`content/items.ts`), migração de dados para itens equipados no espaço antigo, testes (`character-system.test.ts`, `character-sheet.test.ts`)
- **Item novo:** também o ícone em `sheet/ItemIcon.tsx` (`BY_DEF`) se o ícone do tipo não servir

## Habilidades (armas, skills aprendidas, universais)

- Conteúdo (dados): `packages/game-core/src/content/abilities.ts` (`ABILITIES` com dano em intervalo, `scaling` por 2 atributos, efeitos `damage`/`heal`/`block`/`status`/`swap`; `STATUS_NAMES`, `STATUS_DESCRIPTIONS`, `describeTargeting`, `describeEffects`, `describeScaling`)
- Regras: `availableAbilities` em `packages/game-core/src/equipment.ts` (arma equipada + skills **preparadas** + universais, D69), `planLoadout` (8 espaços, só skills aprendidas, sem repetidas)
- Habilidades feitas pelo admin: ver "Admin e conteúdo personalizado" (`getAbility` procura primeiro em `ABILITIES`, depois no registo); **campo novo em `AbilityDef`/`AbilityEffect`** → acrescentar também a `customAbilityInputSchema` (`shared/src/admin.ts`), `toCustomAbilityDef` e ao formulário `AbilityEditor.tsx`
- Contrato: `AbilityDto` (`api.ts`, inclui `effects` e `scaling` em texto), `MAX_PREPARED_SKILLS`, `CharacterSheetDto.learnedSkills`/`loadout`, `loadoutRequestSchema`
- BD: `character_skills` (skills aprendidas por livros; `loadout_slot` 0–7 = preparada; as de arma não se guardam)
- Servidor: `sheet.service.ts` (`abilities`, `learnedSkills`, `loadout`, `setLoadout`, `combatProfile` usa só as preparadas), `items.repository.ts` (`learnedSkills`, `setLoadout`), `characters.routes.ts` (`PUT /:id/loadout`)
- Web: `characters/sheet/AbilitiesTab.tsx` (pedido #94: kit de combate Weapon/Prepared/Basic, biblioteca agrupada por escola com botão +, painel de detalhe; estilos `.sk-*`, `.kit-*`, `.library-*` em `sheet.css`), `api.ts` (`useLoadout`), `CharacterCreatePage.tsx` (habilidades de cada arma inicial); ícones em `rifts/AbilityIcon.tsx` (estilos `.ability-icon`/`.school-*` em `styles/global.css`)
- **Número de skills preparadas:** `MAX_PREPARED_SKILLS` (shared) + CHECK `character_skills_loadout_range` (schema + migração)
- Testes: `character-system.test.ts`, `character-sheet.test.ts` (loadout), `e2e` (tab Abilities)
- Futuro: execução em combate no motor M2

## Ícones dos itens (pedido #73)

- `apps/web/src/features/characters/sheet/ItemIcon.tsx`: `paintedIconFor` (arte por tipo de arma — `item.weapon.type` ou `weaponType` da definição para escudos — e por ferramenta em `TOOL_ICON`), senão `GLYPHS`
- Arte: `sheet/icons/<tipo>.webp` (o nome do ficheiro = tipo de arma), moldura `frame.webp`, fundo `tile.webp`; estilos em `styles/theme.css` (`.item-icon`, `::before` = cor da raridade, `::after` = moldura)
- **Arma nova / arte nova:** recortar com `scripts/art/cut-sheet.py`, gravar como `icons/<tipo>.webp` (fica ligado sozinho)
- Equipamento e livros (pedido #75): variantes `book_n`, `mask_n`, `boots_n`, `belt_n`, `helm_n` escolhidas por `variant(defId)`; capacetes/botas por peso em `BY_WEIGHT`; espaço → tipo em `SLOT_ART`
- Usado na mochila, equipamento, cidade (loja, mercado, armazém, ferreiro) e banco da guilda

## Ficha do personagem (tabs, pedido #39)

- `apps/web/src/features/characters/CharacterSheetPage.tsx` (`TABS`, `?tab=`), `sheet/EquipmentTab.tsx`, `sheet/AbilitiesTab.tsx`, `professions/SkillsPanel.tsx` (tab Professions, pedido #81), `sheet/sheet.css`
- Testes: `e2e/foundation.spec.ts` (character system: tabs, drag and drop, tooltip)

## Reputação (moeda por personagem)

- BD: `characters.reputation`
- Contrato: `CharacterSheetDto.reputation`
- Servidor: `sheet.service.ts`; (M2) atribuída no fim dos Rifts
- Web: `CharacterSheetPage.tsx` (`data-testid="reputation"`)

## Nome do personagem (regras)

- `packages/game-core/src/character.ts` (`CHARACTER_NAME_MIN/MAX`, `NAME_PATTERN`)
- `apps/web/src/features/characters/CharacterCreatePage.tsx` (texto de ajuda)
- Unicidade: `schema.ts` (`lower(name)`), erro `CHARACTER_NAME_TAKEN` em `characters.service.ts`
- Testes: `game-core/test/character.test.ts`, `characters.test.ts`, `e2e/foundation.spec.ts` (`randomName`, só letras)

## Limite de personagens por conta

- `apps/server/src/config.ts` (`MAX_CHARACTERS_PER_ACCOUNT`), `.env.example`, `.env`
- `characters.service.ts` (verificação com bloqueio da linha da conta)
- `apps/server/test/helpers.ts` (usa 3 nos testes), `characters.test.ts`
- Web: `CharacterSelectPage.tsx` (mostra `x / limite` e o espaço bloqueado `locked-slot`)
- Produção: variável no Railway (se estiver definida)
- Docs: `DATABASE.md`, `DECISIONS.md` ADR-015, D73

## Entrada no jogo / troca de personagem

- Rota `/` → `PlayEntry.tsx` (ativo do separador ou `lastPlayed`; sem personagens → `/characters/new`)
- Redirecionamentos para `/`: `guards.tsx` (`GuestOnly`), `LoginPage.tsx`, `GameShell.tsx` e páginas do jogo sem personagem (`RiftsPage`, `RunPage`, `LobbyPage`, `FriendsPage`, `ProfessionsPage`)
- Troca de personagem: só o botão "Switch character" do `TopBar` (`GameShell.tsx`) → `/characters`
- `lastPlayedAt` é marcado em `gateway.ts` → `enterWorld` (`markPlayed`)
- Testes: `e2e/foundation.spec.ts` (login volta a `/home`, botão de troca)

## Locais (o hex onde estás: cidade, campo, …)

- Conteúdo/regras: `packages/game-core/src/content/locations.ts` (`locationAt`, `namedLocations`, ações `npcs`/`shop`/`rifts`/`workshop`/`map`, `available`)
- Web: `apps/web/src/features/game/HomePage.tsx` (ecrã `/home`: cena, ações → rotas em `ACTION_TO`, ícones em `ACTION_ICON`), `LocationScene.tsx` (um desenho por `LocationScene`), `game.css` (`.place*`)
- **Local novo:** acrescentar em `NAMED` (`locations.ts`); cena nova → `LocationScene` (tipo) + desenho em `LocationScene.tsx`; ação nova → `LocationActionId`, `ACTION`, `ACTION_ICON`/`ACTION_TO`
- Testes: `game-core/test/locations.test.ts`, `e2e` (`place-name`)

## Chat do hex

- Contrato: `packages/shared/src/protocol.ts` (`ChatMessage`, `CHAT_MAX_LENGTH`, `CHAT_HISTORY`, `chat.send`, `chat.message`, `world.entered.chat`)
- Servidor: `gateway.ts` (`chat`, `chatHistory`, filtro `onlyHex` em `onWorldBroadcast`), `connection.ts` (`chatBucket`), `server-kit/src/bus.ts` (`chatKey`, `WorldBroadcast.onlyHex`)
- Web: `world-state.ts` (`chat`), `world-store.ts` (`send`/`setSender`), `useWorldConnection.ts`, `HomePage.tsx` (`HexChat`)
- **Quando houver movimento:** ao mudar de hex, enviar o histórico do novo hex e atualizar `PresencePlayer.position` (o filtro usa a posição da presença)
- Testes: `realtime.test.ts`, `apps/web/test/world-state.test.ts`, `e2e` (`hex-chat-log`)

## Aparência do personagem (corpo base editável) e arte

- Contrato: `packages/shared/src/api.ts` (`appearanceV1Schema` antigo, `appearanceV2Schema`, `BODY_TYPES`, `SKIN_TONES`, `HAIR_STYLES`, `HAIR_COLORS`, `EYE_COLORS`, `APPEARANCE_COLORS` = roupa, `DEFAULT_APPEARANCE`, `normalizeAppearance`)
- BD: `characters.appearance` (JSONB com `version`); ao mudar a forma, **criar nova versão** e manter `normalizeAppearance` a converter as antigas
- **Herói base (pedido #72, ADR-054):** peças da arte do dono em `apps/web/src/features/avatar/base/*.webp` (importadas com `?inline`, para o canvas também as ler); posições e pivôs (`RIG`: pescoço, ombros, mão, punho de trás) em `CharacterAvatar.tsx`; o combate (`combat-scene.ts` → `loadArt`) usa `RIG` para as âncoras. **Peça nova / arte nova:** recortar, juntar a `PARTS` e à camada certa
- **Armas na mão (pedido #76):** `avatar/weapons/*.webp` + `weapon-poses.ts` (punho, rotação, alcance; `weaponScale`), `HeldWeapon`/`HeldOffhand`/`weaponTip` em `CharacterAvatar.tsx`. O combate recebe `CombatantView.look` (`WeaponLook`, `weaponLook` em `game-core/equipment.ts` → `combatProfile` → `RunMember.look` → `PartyMemberInput.look`); brilho e faíscas em `combat-scene.ts` (`renderSparks`)
- Arte antiga (SVG em camadas; estilo gótico ¾ desde o pedido #69, D127; só as armas continuam em uso): `apps/web/src/features/avatar/CharacterAvatar.tsx` (camadas: cabelo de trás, pernas, tronco, braços, arma, cabeça, olhos, cabelo da frente; mão da arma em (97, 113), mão secundária em (23, 110) — as armas desenham-se nessas posições), `avatar.css` (animações idle), `weapon-art.ts` (arma desenhada por tipo de arma)
- Inimigos: `apps/web/src/features/avatar/EnemyAvatar.tsx` (um desenho por `enemyDefId`) — **inimigo novo precisa de arte aqui**
- Usos no DOM: `CharacterToken.tsx` (retrato), `AppearanceEditor.tsx` + `CharacterCreatePage.tsx` (editor), `CharacterSheetPage.tsx` (herói: `CharacterSheetPage` em `/characters/:id`, `HeroPage` em `/hero`), `rifts/CombatStage.tsx` (só sem WebGL)
- Usos no canvas (PixiJS): `apps/web/src/features/render/avatar-textures.tsx` transforma as camadas em texturas (`part`: `base`/`weapon`/`head` + `eyesClosed`; âncoras usadas em `rifts/combat-scene.ts` → `UnitView`). **Camada nova** (ex.: equipamento) → acrescentar a `AvatarPart`, a `characterTextures` e ao `UnitView` (a mão secundária já é a camada `offhand`); retrato do mapa → `portraitTexture` (`world/map-scene.ts`)
- Presença: `PresencePlayer.appearance` (`protocol.ts`)
- Testes: `helpers.ts` (v1, compatibilidade), `server-kit/test/presence.test.ts`, `web/test/world-state.test.ts`, `e2e` (botões "Hair style …")
- Futuro (D136): a armadura equipada muda as peças (kits); na criação só cabelo e cara

## Posição no mapa / hexágonos

- Regras: `packages/game-core/src/hex.ts` (axial q,r, distância, vizinhos, píxeis, `pixelToHex`/`hexRound` para clicar)
- Contrato: `HexCoord` em `packages/shared/src/api.ts`; `position` em `CharacterDto` e `PresencePlayer`
- BD: `characters.hex_q/hex_r`, `worlds.spawn_q/spawn_r`
- Servidor: `characters.service.ts` (spawn, `toCharacterDto`), `gateway.ts` (presença)
- Web: `apps/web/src/features/world/map-scene.ts` (desenho em PixiJS: `HEX_SIZE`, `REGION_COLORS`, `MAP_BOUNDS`, tokens, rato/teclado), `map-camera.ts` (zoom, arrastar, limites `MIN_ZOOM`/`MAX_ZOOM`), `HexMap.tsx` (componente React + botões de zoom), `WorldPage.tsx` (seleção, hexágono por baixo do rato, `HexInfo`)
- Testes: `game-core/test/hex.test.ts`, `characters.test.ts` (posição inicial), `apps/web/test/map-camera.test.ts`
- Futuro (AP, terreno): `ARCHITECTURE.md` §8, `DATABASE.md` → map_hexes

## País de origem, kits iniciais e criação curta (pedido #43)

- Contrato: `NATION_IDS`, `STARTER_KIT_IDS`, `createCharacterRequestSchema` (`nation` obrigatório, `starterKit`, `attributes` opcional), `CharacterDto.nation` (`api.ts`)
- Regras/dados: `STARTER_KITS`, `getStarterKit` (`content/items.ts`), habilidade `fireball` (`content/abilities.ts`), `capitalOf` (`world-map.ts`)
- BD: `characters.nation` (migração 0013)
- Servidor: `characters.service.ts` (`create`: capital, kit, Fireball preparada)
- Web: `CharacterCreatePage.tsx` (`choice-card`), cores dos países em `world/region-colors.ts`
- Testes: `characters.test.ts`, `helpers.ts` (`createCharacter` envia `nation`), `e2e/foundation.spec.ts` (`createCharacter` clica país e kit)

## Action Points (AP) e viajar (pedido #43)

- Regras: `packages/game-core/src/ap.ts` (`AP_RULES`: máx., por hora, custo por hexágono; `currentAp`, `apFullAt`, `checkMove`)
- Contrato: `ApDto`, `CharacterDto.ap`, `moveRequestSchema` (`api.ts`); mensagem WS `player.moved` (`protocol.ts`); `ControlMessage` `character.moved` (`server-kit/src/bus.ts`)
- BD: `characters.ap`, `characters.ap_updated_at`
- Servidor: `characters.service.ts` (`move`, `toCharacterDto`), rota `POST /api/characters/:id/move`, `gateway.ts` (`onControl` → `character.moved`)
- Web: `world/ap.ts` (`liveAp`, `fullIn`), `world/api.ts` (`useTravel`), `world-store.ts` (`updateSelf`), `world-state.ts` (`player.moved`), `GameShell.tsx` (`ApPill`), `WorldPage.tsx` (`HexInfo`: "Travel here")
- Testes: `game-core/test/world-systems.test.ts`, `characters.test.ts` ("travels"), `web/test/world-state.test.ts`, e2e (viagem no mapa)
- **Atividade nova que custe AP:** usar `currentAp`/gravar `ap` + `ap_updated_at` como em `move`

## Terreno, entradas de Rift e dificuldade por profundidade (pedido #43)

- Mapa: `world-map.ts` (`TERRAINS`, `TERRAIN_NAMES`, `MapHex.terrain/riftDepth/rift`, `carveRivers`, `placeRifts`, `RIFT_TIERS`, `RIFT_SITE_COUNT`, `riftSites`, `riftSiteById`)
- Rifts: `content/rifts.ts` (`RIFT_TIER_RULES`, `riftTierModifiers`, `getRift` resolve `rift_q_r`), `rift/run.ts` (Threat inicial, modificadores por tier), `RiftDto.tier/site` (`combat.ts`)
- Servidor: `rifts.service.ts` (`list` = entradas, `assertAtRift`), `lobbies.service.ts` (criar/começar no hexágono); erro `NOT_HERE` (`errors.ts`)
- Rifts diários (pedido #55): `RIFT_LAYOUT_RULES`, `riftDay`, `nextRiftReset`, `riftSiteId`, `parseRiftId`, `riftLayout`, `isRiftOpen` (`world-map.ts`); `worldMapHexes`/`mapHexAt`/`riftSites` aceitam `now`; `siteRift` (`rifts.ts`); `assertAtRift` (`rifts.service.ts`) recusa Rifts fechados; `WorldPage.tsx` (dica)
- Profissões: `GATHERING_TERRAIN`, `professionTerrains` (`content/professions.ts`), `professions.service.ts` (terreno), `ProfessionDto.terrains/availableHere`, `ProfessionsPage.tsx`
- Locais: `content/locations.ts` (capital, terreno, Rift, world boss) → `HomePage.tsx`
- Web: `map-scene.ts` (`terrainTint`, `drawTerrainGlyph`, `riftMarker`), `RiftsPage.tsx` (Rift no teu hexágono + lista)
- Testes: `world-systems.test.ts`, `locations.test.ts`, `rifts.test.ts` / `lobbies.test.ts` / `professions.test.ts` (`placeCharacter`, `firstRiftSite`), e2e (`travel`)

## World boss (pedido #43)

- Conteúdo: `content/world-boss.ts` (`WORLD_BOSS_SEASONS`, `WORLD_BOSS_RULES`, `nextBossHex`, `partyKeyOf`), inimigo `hollow_colossus` (`enemies.ts`), `createWorldBossRun`/`worldBossDamage` (`rift/run.ts`, `RunState.mode = 'worldboss'`)
- **Época nova:** acrescentar a `WORLD_BOSS_SEASONS` (+ inimigo e arte em `EnemyAvatar.tsx`); a linha da BD cria-se sozinha
- BD: `world_bosses`, `world_boss_attempts` (migração 0013); TRUNCATE em `helpers.ts` e `worker.test.ts`
- Contrato: `WorldBossDto`, `worldBossFightSchema` (`world-boss.ts`), `RunDto.mode/worldBoss`, erro `NO_ATTEMPTS_LEFT`
- Servidor: `modules/worldboss/` (`worldboss.service.ts`, `worldboss.repository.ts` → `settleWorldBossFight`, rotas `/api/world-boss`), `rifts.service.ts` (`createWorldBossRun`, `finish`), `lobbies.service.ts` (`riftId = 'world_boss'`)
- Web: `features/worldboss/WorldBossPage.tsx` (rota `/world-boss`), `world/api.ts` (`useWorldBoss`, `useWorldBossFight`), `map-scene.ts` (`placeBoss`), `CombatPage.tsx`/`EndOverlay.tsx` (dano)
- Testes: `apps/server/test/world-boss.test.ts`, `world-systems.test.ts`

## Inimigos com mecânicas, estados novos e ícones (pedido #44)

- Estados: `STATUS_IDS` (`shared/combat.ts`) → `STATUS_NAMES`, `STATUS_DESCRIPTIONS` (`abilities.ts`) → regras em `engine.ts` (`startRound`: ritual, rastilho; `applyEffect`: força, intangível, espinhos, dreno; `summon`, `explode`) → ícone em `shared/ui/EffectIcon.tsx` (`ICONS`) → cor em `combat-scene.ts` (`STATUS_COLORS`). **Estado novo: tocar em todos estes.**
- Efeitos de habilidade: `AbilityEffect` (`drain`, `summon`), `describeEffects`, `abilityEffectIcons` (`EffectIcon.tsx`), IA `expectedValue` (`engine.ts`)
- Inimigos: `ENEMIES` (`startStatuses`, `mechanic`), `enemyCombatant` (`combat/state.ts`), salas em `content/rifts.ts`, arte em `EnemyAvatar.tsx` (`ART`). **Inimigo novo: dados + arte + sala + `pnpm sim`.**
- Log: `summon` / `explode` (`CombatLogEntry`) → `combat-text.ts`, `combat-timeline.ts`, `combat-scene.ts`
- Ícones na interface: `UnitChips.tsx` (estados e intenções), `CombatPage.tsx` (lista de inimigos + mecânica), `AbilityBar.tsx`, `sheet/AbilitiesTab.tsx`
- Dodge + Agilidade: `BASIC_ACTIONS.block.perAgility`
- Testes: `game-core/test/combat.test.ts` ("enemy mechanics")

## Skills e livros de skill (pedido #47)

- Dados: `packages/game-core/src/content/skills.ts` (`SKILLS`, `SkillDef.requirements`, `getSkill`, `skillBookId`); `getAbility` procura também aqui (`abilities.ts`)
- Livros: `SKILL_BOOKS` (`items.ts`, `ItemDef.teaches`). **De onde vêm (pedido #171):** só de Elites e bosses — `BOOK_DROP_RULES`, `bookDropPct`, `ALL_SKILL_BOOKS` (`content/rifts.ts`) → um rolo por grupo em `rollMonsterDrops` (`rift/run.ts`; vai para o 1.º membro ativo e, em grupo, para o Need/Greed em `rifts.service.ts`). Não estão nas recompensas do boss, salas de loot/secretas, mercador (`npc-locals.ts`) nem caravanas (`caravans.ts`); teste `game-core/test/book-drops.test.ts`
- Efeitos/estados: `cleanse` (`AbilityEffect`), estado `regen` (`STATUS_IDS`) → `engine.ts`, `EffectIcon.tsx`, `combat-scene.ts`
- Servidor: `sheet.service.ts` (`useItem`, `toAbilityDto.requirements`), rota `POST /characters/:id/items/:itemId/use`; contrato `AbilityDto.requirements`
- Web: `characters/api.ts` (`use`), `sheet/EquipmentTab.tsx` (duplo clique no livro), `sheet/ItemTooltip.tsx` ("Teaches …")
- Testes: `combat.test.ts` ("skills"), `character-sheet.test.ts` ("Skill Books")
- **Níveis (pedidos #50, #53):** 21 níveis 1–10, M1–M10, P — `SKILL_RULES`, `skillLevelLabel`, `skillLevelMultiplier`, `skillExtraTurns`, `skillAtLevel` (`skills.ts`); BD `character_skills.level`; servidor `sheet.service.ts` (`useItem` sobe o nível, `leveledSkillDto`, `combatProfile` → `abilityMultipliers` + `abilityExtraTurns`); combate `abilityExtraTurns` (`PartyMemberInput`, `CombatantView` em `shared/combat.ts`, `RunMember` em `run.ts`, `rifts.service.ts`), `markFactor`/`weakenFactor` e valores com uma casa decimal (`engine.ts`, `COMBAT_RULES.maxMarkPct/maxWeakenPct`); web `AbilityDto.levelLabel` (`AbilitiesTab.tsx`); testes `game-core/test/skill-levels.test.ts`
- Livros por nível (pedido #66): `booksToReach`, `readChance`, `SKILL_RULES.readChance*` (`skills.ts`); `useItem` (`sheet.service.ts`) gasta N livros e pode falhar; `AbilityDto.nextLevel`, `CharacterSheetDto.notice`; web: aba Abilities, tooltip do livro (`ItemTooltip.tsx`), aviso em `EquipmentTab.tsx`
- **Skill nova:** só dados em `SKILLS` (o livro e o saque aparecem sozinhos); ícone opcional em `AbilityIcon.tsx`; Mark/Weaken com `value` (percentagem) para crescerem com o nível

## Ouro, cidade (loja, armazém, ferreiro) e mochila (pedido #50)

- **Tamanho do armazém (pedido #114: 200):** `INVENTORY_RULES.storageSlots` (`economy.ts`) **e** o valor por defeito de `characters.storage_slots` (`schema.ts`) + migração que sobe as personagens existentes (0026)

- Regras: `content/economy.ts` (`INVENTORY_RULES`, `SHOP_STOCK`, `npcSellPrice`, `WEAPON_FAMILIES`, `weaponFamily`, `UPGRADE_STEPS`, `upgradeQuote`, `upgradeOutcome`), ouro dos Rifts `RIFT_GOLD_RULES` (`rifts.ts`), raridade por tier `dropAffixWeightsByTier` (`affixes.ts`)
- BD: `characters.gold`, `items.in_storage`, `character_skills.level` (migração 0015)
- Servidor: `modules/city/` (`CityService`, rotas `/characters/:id/city/...`), `characters/bag.ts` (`giveItem`, `assertBagRoom`, `bagUsed` — **toda a entrada de itens deve passar por `giveItem`**), `characters/ap.ts` (`spendAp`); `itemsRepository.listByCharacter` exclui o armazém
- Contrato: `CityDto` (`shared/city.ts`), erros `BAG_FULL`, `NOT_ENOUGH_GOLD`, `NOT_ENOUGH_AP`; `RunRewardsDto.gold/items[].rarity/inStorage`; `RoomOutcomeView.gold`
- Web: `features/city/` (`CityPage.tsx`, `api.ts`), `rifts/LootList.tsx` (popup), `GameShell.tsx` (ouro na barra), `sheet/EquipmentTab.tsx` (pesquisa, 20 espaços, tooltips dos atributos)
- Testes: `apps/server/test/city.test.ts`

## Reputação (pedido #49)

- Regras: `packages/game-core/src/reputation.ts` (`REPUTATION_RULES`, `riftClearFactor`, `gearReputationBonusPct`, `riftReputation`)
- Servidor: `rifts.service.ts` (`finish`), `rifts.repository.ts` (`victoriesIn`), `sheet.service.ts` (`reputationGearBonus`, `reputationBonusPct`)
- Contrato: `RunRewardsDto.clearNumber/clearFactorPct/gearBonusPct`, `CharacterSheetDto.reputationBonusPct`
- Web: `EndOverlay.tsx`, `CharacterSheetPage.tsx`
- Testes: `game-core/test/reputation.test.ts`, `rifts.test.ts` ("full run")
- **Fonte nova de reputação** (ex. profissões): somar `characters.reputation` e decidir se o bónus do equipamento se aplica

## Recompensa da época do world boss (pedido #44)

- `WORLD_BOSS_SEASONS[].endsAt/reward` (`world-boss.ts`), item `hollow_heart` (`items.ts`), `world_bosses.rewarded_at` (migração 0014), `WorldBossService.settleSeason`/`seasonOver`, `WorldBossDto.endsAt/seasonOver/rewardedAt/reward`, `WorldBossPage.tsx`
- Testes: `world-boss.test.ts` ("season reward")

## Combate sem Dodge aleatório; Block chama-se Dodge (pedido #43)

- Regras: `engine.ts` (`applyEffect` sem esquiva), `stats.ts` (sem `dodgeChance`), `affixes.ts` (sem o efeito "dodge"), `enemies.ts`
- Contrato: `DerivedStatsDto` sem `dodgeChance`; `CombatLogEntry` sem `dodge`
- Textos ("Dodge" = o antigo Block): `abilities.ts` (nome/descrições, `describeEffects`), `combat-text.ts`, `combat-scene.ts`, `UnitChips.tsx`, `CombatPage.tsx`, `AbilitiesTab.tsx`, `AbilityEditor.tsx`, `rooms.ts`, `items.ts`. O código continua a chamar-lhe `block`.

## Sensação de jogo (pedido #43)

- `apps/web/src/lib/app-feel.ts` (sem menu do botão direito fora dos campos de texto, sem arrastar imagens/links), `main.tsx`, `global.css` (`.app-feel`)

## Mapa do mundo: continente, regiões (países + Riftlands), capitais

- Dados/regras (puros, determinísticos): `packages/game-core/src/content/world-map.ts` (`REGIONS` com nome, tipo e capital; `CONTINENT_HALF_WIDTH/HEIGHT`, `RIFTLANDS_CENTER`, `RIFTLANDS_WEIGHT`; `worldMapHexes`, `mapHexAt`, `regionAt`)
- Web: `map-scene.ts` (`REGION_COLORS` — **região nova precisa de cor aqui**; fronteiras/costa, `capitalMarker`, nomes das regiões, `MAP_BOUNDS` para a câmara), `WorldPage.tsx` (`HexInfo` mostra região/capital)
- Spawn: na capital do país (`capitalOf`, pedido #43); `worlds.spawn_q/spawn_r` já não é usado na criação
- Testes: `game-core/test/world-map.test.ts` (forma, capitais, ligação, fronteiras), `e2e/foundation.spec.ts` ("The Riftlands" no hexágono inicial)
- Mudar a forma ou as capitais muda que hexágonos existem: rever personagens guardados fora de terra e o teste do spawn

## Mundo (world) e relógio (tick)

- BD: `schema.ts` → `worlds`; `packages/db/src/seed.ts` (`ensureWorld`, nome)
- Contrato: `WorldDto` (`api.ts`), mensagem `world.tick` (`protocol.ts`)
- Servidor: `modules/world/world.routes.ts` (`toWorldDto`, `loadWorld`), `app.ts` (`ensureWorld` no arranque)
- Worker: `apps/worker/src/jobs/advance-tick.ts`, `world-loop.ts` (`MAINTENANCE_EVERY`), `config.ts` (`WORLD_TICK_MS`)
- Web: `features/world/world-state.ts` (`tick`), `WorldPage.tsx`
- Config: `WORLD_SLUG`, `WORLD_TICK_MS`

## Mensagem WebSocket (adicionar ou alterar)

1. `packages/shared/src/protocol.ts`: cliente→servidor em `clientMessageSchema`; servidor→cliente em `ServerMessage`
2. Servidor: `apps/server/src/realtime/gateway.ts` (`onMessage` → `switch`)
3. Se for difundida a vários jogadores: `publishToWorld` (`packages/server-kit/src/bus.ts`)
4. Web: `apps/web/src/features/world/world-state.ts` (`applyServerMessage`; o `switch` tem de cobrir todos os tipos — o TypeScript avisa se faltar algum)
5. Testes: `apps/server/test/realtime.test.ts`, `apps/web/test/world-state.test.ts`
6. Docs: `ARCHITECTURE.md` §5 (tabela do protocolo); se for incompatível, subir `PROTOCOL_VERSION`

## Códigos de fecho WebSocket

- `packages/shared/src/protocol.ts` (`WsCloseCode`)
- `gateway.ts` (quem fecha), `apps/web/src/lib/realtime.ts` (como o cliente reage), `WorldPage.tsx` (mensagens ao jogador)
- Testes: `realtime.test.ts`; Docs: `ARCHITECTURE.md` §5

## Presença (quem está online)

- `packages/server-kit/src/presence.ts` (formato, `PRESENCE_STALE_MS`, `PRESENCE_REFRESH_MS`)
- `apps/server/src/realtime/gateway.ts`, `connection.ts`
- `apps/worker/src/jobs/maintenance.ts` (`sweepPresence`)
- Web: `world-state.ts` (`players`), `WorldPage.tsx` (lista)
- Testes: `server-kit/test/presence.test.ts`, `realtime.test.ts`

## "Um personagem ativo por conta"

- `gateway.ts` (`enterWorld` → `account.replace`; `onControl`), `server-kit/src/bus.ts`
- Web: `lib/realtime.ts` (não volta a ligar com 4002), `WorldPage.tsx` (painel "Playing elsewhere")
- Testes: `realtime.test.ts`, `e2e/foundation.spec.ts`

## Código de erro (adicionar)

- `packages/shared/src/errors.ts` (`ErrorCode`)
- Onde é lançado (`new AppError(...)` no serviço)
- Web: tratar em `apps/web/src/lib/api.ts` / no ecrã, se precisar de comportamento próprio
- Testes do módulo

## Evento do mundo (world_events) — novo tipo

- Escrever na **mesma transação** da alteração (ver `characters.service.ts`)
- Documentar o tipo em `DATABASE.md` → world_events
- Teste que verifica o evento (ex.: `characters.test.ts`)

## Tabela ou coluna nova na base de dados

1. `packages/db/src/schema.ts`
2. `pnpm db:generate` → rever o SQL em `packages/db/migrations/` → `pnpm db:migrate`
3. Repositório e serviço do módulo; DTO em `packages/shared/src/api.ts` se for exposta
4. `apps/server/test/helpers.ts` → `resetState` (TRUNCATE) e `apps/worker/test/worker.test.ts` (TRUNCATE)
5. `DATABASE.md`

## Variável de ambiente

- Validação: `apps/server/src/config.ts` e/ou `apps/worker/src/config.ts`
- `.env.example` (com comentário) e o `.env` local
- `infra/docker-compose.prod.yml`, `.github/workflows/ci.yml`, `playwright.config.ts` (se for relevante nesses ambientes)
- `apps/server/test/helpers.ts` (valores de teste); `ADMIN_EMAILS` também em `apps/server/test/admin.test.ts`
- **Railway (produção):** as variáveis vivem no painel do Railway, não no código. Atualizar a lista em `docs/DEPLOY_RAILWAY.md` e avisar o dono para a acrescentar no serviço certo (`server` e/ou `worker`)

## Ecrã / rota nova no frontend

- `apps/web/src/app/router.tsx` (+ comentário com o mapa de rotas)
- Ecrã de jogo (com barra de topo/navegação e ligação ao mundo): pôr a rota dentro do `GameShell` no router e renderizar só o conteúdo (`<div className="screen-body">` ou posição absoluta em `.game-main`); acrescentar à `BottomNav` (`features/game/GameShell.tsx`) se for um destino principal
- Pasta `apps/web/src/features/<feature>/`
- Estilos: `apps/web/src/styles/global.css` (tokens em `tokens.css`)
- e2e em `e2e/`; Docs: `ARCHITECTURE.md` §9

## Módulo de servidor novo (ex.: combat, economy)

- `apps/server/src/modules/<domínio>/{routes,service,repository}.ts`
- Registar em `apps/server/src/app.ts`
- Contratos em `packages/shared`, regras em `packages/game-core`
- Testes em `apps/server/test/<domínio>.test.ts`; `ROADMAP.md`, `DECISIONS.md` se houver decisão

## Formação / posições (uma linha de 4, D60 — antes 3 × 2, D38)

- **Agora:** `SLOTS_PER_SIDE = 4`, `COMBAT_COLUMNS = front, second, third, back` (uma "coluna" = uma posição), `LOBBY_MAX_MEMBERS = 4`, PvP `PVP_MAX_MEMBERS = 8`/`PVP_TEAM_B_OFFSET = 4`; ecrã: `combat-layout.ts` (`place`), `LobbyPage.tsx` (`COLUMNS`) + `.lobby-formation` em `global.css`; migração 0010 (fecha corridas/lobbies antigos)
- O que se segue descreve o modelo antigo e continua válido nos nomes das funções:

- Fonte única: `columnOfSlot`, `lineOfSlot`, `COMBAT_COLUMNS` em `packages/shared/src/combat.ts` (0–1 front, 2–3 mid, 4–5 back)
- Alcance das habilidades: `reach` (`first`/`any`/colunas) e `area` (`single`/`column`/`all`) em `content/abilities.ts`; `validTargets`/`resolveTargets`/`targetColumns`/`intentTargets` no motor
- **Ataques escolhem a coluna (D41):** ação com `targetColumn` (`combatActionSchema`); só o apoio a aliados usa `targetId`; ecrã: `targetAction` + destaque da coluna (`col-mode` em `combat.css`)
- IA por formação (D42): `bestMove`/`expectedValue`/`planEnemyIntents` no motor (Block vale mais com a coluna partilhada); intenções com `column` (`IntentView`)
- Posições dos inimigos: `content/rifts.ts`; posições iniciais dos jogadores: `startingSlot` (`rifts.service.ts`) e `preferredSlot` (`lobbies.service.ts`)
- Ecrãs: `Formation` em `CombatPage.tsx` + `combat.css` (bloco "D38"), `COLUMNS` em `LobbyPage.tsx`
- Testes: `game-core/test/combat.test.ts` ("targeting by columns"), `lobbies.test.ts`, `rifts.test.ts` (posições iniciais)
- Simulação de equilíbrio: posições do grupo no script
- **Posições dos poderes e movimento (pedido #97, C2, A152/A157):** regra `positionRule` + `POSITION_RULES.weakFrontPct` + `AbilityDef.from` (`content/abilities.ts`); motor `rankOf`, `positionCheck` (em `validatePlan`, `resolvePlanned` e no dano), efeito `{ kind: 'move', who, by }` → `moveUnit`/`onMoved` (`engine.ts`; troca de lugar, log `swap`, `CombatantView.movedRound`); orçamento `BUDGET_RULES.moveTarget/moveSelf` (`balance.ts`); texto `moveText`/`describeEffects`; web: `AbilityBar.tsx` (`position`: ⇄ fora de posição, − fraco; `.slot-position`, `.tip-position` em `combat.css`), `CombatPage.tsx` (calcula `position`), ícone em `abilityEffectIcons` (`EffectIcon.tsx`); bot da simulação (`scripts/simulate-balance.ts`); testes `game-core/test/positions-statuses.test.ts`

## Combate (motor)

- **C7 — ecrã (pedido #104, A165):** cartões de intenção `IntentChips` (`UnitChips.tsx`, `.intent-card`/`.ic-*` em `combat.css`; `showTargets` vem de `CombatStage.tsx`), "Incoming" (`incoming` em `CombatPage.tsx`, `.incoming`), telemóvel: linhas da grelha `.combat` no bloco C7 de `combat.css` e `byWidth` em `combat-layout.ts`
- **Bónus de nível das skills (pedido #104, A164):** `SkillDef.perks`/`SkillPerk`, `skillPerks`, `effectsAtLevel` (`content/skills.ts`) → `applyAbility` (`engine.ts`, usa `CombatantView.abilityLevels`); UI: `AbilitiesTab.tsx` ("Level bonuses") e `AbilityBar.tsx` (`.tip-perks`); teste `positions-statuses.test.ts`. **Skill nova:** pasta `skills/<id>/skill.ts` + `skills/index.ts` + tipo de dano em `ABILITY_ELEMENTS` (o teste falha se faltar) + `WRITE=1 pnpm tsx scripts/balance/normalize-abilities.ts`

- **Ritmo e telemóvel (pedido #101):** `COMBAT_PACE` (`combat-scene.ts`: duração máxima de um replay e pausas de impacto proporcionais), intenções só em `planning` (`CombatStage.tsx`), `.combat-overlay` acima dos chips, intenções em várias linhas no telemóvel (`combat.css`), `VIEW_TRANSITIONS` (`lib/view-transitions.ts`, usado em `GameShell.tsx`, `HudTop.tsx`, `HomePage.tsx`); teste `e2e/mobile.spec.ts`

- Regras e números: `packages/game-core/src/combat/state.ts` (`COMBAT_RULES`: Focus por turno/máximo, crítico, 60 s, reviver com 1 HP)
- Motor: `packages/game-core/src/combat/engine.ts` (`createEncounter`, `applyAction`, `validTargets`, IA dos inimigos, `enterNextRoom`, `timeoutTurn`), `rng.ts` (aleatoriedade determinística)
- **PvE (D59, Slay the Spire):** `planAction` resolve logo (`resolvePlanned`); `setReady` = End turn → `resolveRound` só com as intenções dos inimigos; `isPvp`; Block do grupo no início da ronda, dos inimigos no início da fase deles; ecrã: `pvp ? … : …` em `CombatPage.tsx` (`useReplayState.resolving` espera pela entrada `resolve`)
- Ronda PvP (D47–D50): `startRound` (Block reset, estados, Focus, `rollInitiative`), `planAction`/`unplanAction`/`setReady`/`timeoutTurn`, `resolveRound` (alternância), `resolvePlanned`/`resolveIntent`, `absorbWithBlock`, `reservedBy` (Focus/Mana reservados)
- Números: `COMBAT_RULES` (state.ts), `FOCUS_RULES` (stats.ts), `BASIC_ACTIONS` (abilities.ts: Block e mudar de posição), `WEAPON_RULES` (weapons.ts)
- Contrato: `packages/shared/src/combat.ts` (`CombatView` com `plan`/`ready`/`initiative`, `CombatantView` com `focusPerRound`/`stunned`/`abilityMultipliers`, `PlannedActionView`, `CombatLogEntry` (`initiative`, `resolve`, `skipped`), `combatActionSchema`: `plan`/`unplan`/`ready`)
- Ecrã: `apps/web/src/features/rifts/CombatPage.tsx` (`CombatScreen`: fila do plano à esquerda, ronda/iniciativa em cima, intenções à direita, painel do personagem e barra em baixo; `useReplayState`), `RunPage.tsx` (escolhe combate ou exploração), `EndOverlay.tsx`, `CombatStage.tsx` (canvas + botões DOM por cima), `combat-scene.ts` (desenho e animações em PixiJS, `stepMs`), `combat-timeline.ts` (log → passos de animação), `combat-layout.ts` (posição de cada slot no ecrã), `combat.css`, `combat-text.ts` (texto do log)
- Testes: `game-core/test/combat.test.ts`, `apps/server/test/rifts.test.ts`, `apps/web/test/combat-render.test.ts`, `e2e` ("Rift combat")
- **Entrada nova no log:** `CombatLogEntry` (shared) → engine → `combat-text.ts` → `combat-timeline.ts` (`FxEvent`, `buildTimeline`, `applyStep`) → `combat-scene.ts` (`applyEvents`) se tiver animação
- **Ação nova:** `combatActionSchema` → `planAction`/`resolvePlanned` (engine) ou `rift/run.ts` + `rifts.service.ts` (`act`) se for de corrida → `CombatPage.tsx`/`RunPage.tsx`
- **Posições da formação (D38, 3 colunas × 2 linhas) mudarem:** `combat-layout.ts` (`place`) e o teste `combat-render.test.ts`
- Equilíbrio: `pnpm sim` (`scripts/simulate-balance.ts`) depois de mudar números; metas em `docs/REQUESTS.md` (A23)
- **Tipo de dano das armas (pedido #102):** `element` em `weapons/<tipo>/weapon.ts` (tipo `WeaponTypeDef.element` em `weapons/define.ts`) → `abilityElement` herda para os poderes da arma (`content/elements.ts`), `WeaponInfoDto.element` (`weaponInfo`) → `ItemTooltip.tsx`; teste `item-coherence.test.ts`
- **Armaduras por classe × slot (pedido #102, A162):** `ARMOR_STATS`/`armorOf` (`content/items.ts`) — mudar uma classe é aqui; o teste `item-coherence.test.ts` confirma que todas as peças seguem a tabela
- **Pontos de interesse e contratos (pedido #110, A169/A170):** `POI_RULES`, `poiAt`, `searchRuins`, `dayKey`, `CONTRACT_RULES`, `dailyContracts` (`game-core/src/world-life.ts`); mortes por família `RunState.kills` em `rollMonsterDrops` (`rift/run.ts`) → `addHuntProgress` em `finish()` (`rifts.service.ts`); BD `poiVisits`/`contractProgress` (migração 0025, no TRUNCATE dos testes); servidor `poiUse`, `contractsView`, `contractTurnIn` (`city.service.ts`), rotas `/:id/locals/poi`, `/:id/city/contracts/turn-in`; contrato `ContractDto`, `contractTurnInSchema`, `LocalsDto.poi`, `CityDto.contracts` (`shared/city.ts`); web `Contracts` (`CityPage.tsx`), POI em `Locals.tsx`, ação `contracts` (`locations.ts`, `HomePage.tsx`). Textos `[story]` = provisórios até à história
- **Gatherers NPC e mercador errante (pedido #109, A167/A168):** `NPC_SUPPLY_RULES`, `suppliersAt` (pedido #177: os da tabela `npcs` num hexágono substituem o gerado), `gathererGoods`, `getSupplier`, `supplyLeft`, `WANDERING_MERCHANT_RULES`, `wanderingMerchant` (`game-core/src/npc-locals.ts`); BD `npcSupply`/`merchantPurchases` (migração 0024, no TRUNCATE dos testes); servidor `localsView`/`supplyBuy`/`merchantBuy` + rotas `/:id/locals*` (`city.service.ts`, `city.routes.ts`, `supplyBuySchema`, `merchantBuySchema`); contrato `LocalsDto` (`shared/city.ts`); web `LocalsPanel` (`city/Locals.tsx`), `useLocals`/`useLocalsAction` (`city/api.ts`), estação `people` em `HomePage.tsx`; ação `artisans` da capital (`locations.ts` + `ACTION_ICON`/`ACTION_TO`)
- **Artesãos NPC (pedido #106, A166):** regras e lista `NPC_CRAFT_RULES`, `npcArtisans()` (da tabela `npcs`, pedido #177), `npcCanMake`, `npcChance`, `resolveNpcOrder`, `npcAfterOrder` (`game-core/src/npc-artisans.ts`); BD `npcArtisans`/`npcOrders` (`schema.ts`, migração 0023 — **acrescentadas ao TRUNCATE** de `apps/server/test/helpers.ts` e `apps/worker/test/worker.test.ts`); servidor `artisansView`/`npcOrder`/`npcCollect` (`city.service.ts`), rotas em `city.routes.ts` (`npcOrderSchema`, `npcCollectSchema`); contrato `NpcArtisansDto` (`shared/city.ts`); web separador `Artisans` (`CityPage.tsx`, `.npc-head` em `city.css`); testes `npc-artisans.test.ts`, `city.test.ts`. **Profissão de crafting nova** = ganha um NPC em cada capital automaticamente
- **Curandeiro (pedido #102, A163):** `HEALER_RULES`/`healerPrice` (`game-core/src/health.ts`) → `heal()` e `healer` em `view()` (`city.service.ts`), rota `POST /:id/city/healer/heal` (`city.routes.ts`), `CityDto.healer` (`shared/city.ts`), `Healer` em `CityPage.tsx` + `.city-healer` (`city.css`); teste `city.test.ts`
- **Armaduras com resistência (pedido #100, A161):** `ItemDef.resists` + armaduras em `content/items.ts`, `ARMOR_RESIST_RULES` (`content/elements.ts`), soma em `computeStats` → `GearCombatEffects.elementResistPct` (`stats.ts`, `shared/api.ts`), dano em `applyEffect` (`engine.ts`), loot `armorLoot` (`rifts.ts`), `ItemDto.resists` (`sheet.service.ts` → `ItemTooltip.tsx`), `ElementLine` do herói (`CombatPage.tsx`); tipos dos ataques dos inimigos em `ABILITY_ELEMENTS`; teste `positions-statuses.test.ts`
- **Tipos de dano e fraquezas (pedido #99, C3, A159):** `DAMAGE_ELEMENTS`/`DamageElement` (`shared/src/api.ts`), `hit` na entrada `damage` (`shared/src/combat.ts`); dados `content/elements.ts` (`ABILITY_ELEMENTS` — **poder de dano novo tem de estar aqui**, o teste falha se faltar; `FAMILY_ELEMENTS`, `ELEMENT_RULES`, `elementFactor`, `elementTraits`); motor: fator no dano e imunidades em `addStatus` (`engine.ts`); web: `ElementLine` no `UnitCard` e tipo no `AbilityReadout` (`CombatPage.tsx`), `.tip-element` no `AbilityBar.tsx`, "WEAK!"/"Resisted" em `combat-scene.ts`, texto em `combat-text.ts`, `combat-timeline.ts`; bot da simulação (`score`); teste `positions-statuses.test.ts` ("C3"). Família nova de inimigo = entrada em `FAMILY_ELEMENTS`
- **Armas de Precision com menos dano (pedido #98, D142/A158):** `PRECISION_WEAPON_RULES`/`precisionDamageFactor` (`game-core/src/balance.ts`) → alvo do `normalize-abilities.ts`, teto do fator no `tune.ts`, teste `balance.test.ts` (orçamento × poder × fator). Mudar o atributo de uma arma (`weapons/<tipo>/weapon.ts`) muda isto também

## Estados, Block e intenções (Slay the Spire + Darkest Dungeon)

- Contrato: `STATUS_IDS`, `StatusView`, `IntentView`, `CombatantView.block/statuses/intents`, entradas de log `block`/`status`/`tick`/`stunned` (`shared/src/combat.ts`)
- Motor: `combat/engine.ts` (`beginTurn`: Block expira, dano contínuo, contagem; `applyEffect`; `planEnemyIntents` no início da ronda; `runEnemyPhase` executa as intenções), `COMBAT_RULES.markMultiplier/weakenMultiplier`
- Web: `rifts/UnitChips.tsx` (`IntentChips`, `StatusChips`, colocados por cima do canvas em `CombatStage.tsx`), `combat.css` (cores dos chips), `combat-timeline.ts` + `combat-scene.ts` (animação de Block/estado/tick/atordoado; cores `STATUS_COLORS`), `combat-text.ts`
- Testes: `game-core/test/combat.test.ts` ("Combat 2.0", "enemy intents"), `e2e`
- **Escalada dos inimigos (pedido #95, A150):** `COMBAT_RULES.enemyEscalation` (`combat/state.ts`) → `escalationBonus` + contagem em `resolveIntent` + `repeats` em `planEnemyIntents` (`engine.ts`); contrato `CombatantView.escalation/escalatedAt`, `IntentView.repeats` (`shared/combat.ts`); web `IntentChips` (`UnitChips.tsx`, `.intent[data-repeats]`, `.intent-up` em `combat.css`); teste `combat.test.ts` ("Enemies escalate"). Mudar os valores = voltar a correr `scripts/balance/tune.ts` e `RIFT_TIER_RULES.basePower`
- **Estado novo:** `STATUS_IDS` (shared) → efeito no motor → nome/descrição em `content/abilities.ts` → cor em `combat.css` e `STATUS_COLORS` (`combat-scene.ts`) → texto/animação
- **Estados com regras próprias (pedido #97, C4, A156):** `STATUS_IDS` (+ poison, vulnerable, frozen, shock, guard, counter, stun_immune), `CombatantView.guardedBy` (`shared/combat.ts`); números `COMBAT_RULES.freezeAtChill/shatterMultiplier/poisonHealFactor/vulnerablePct/shockJumpFactor` (`state.ts`); motor `addStatus` (acumular, Chill → Frozen, Steadfast, Guard), `startRound` (ticks de Poison, Burn tira Dodge, `spreadBurns`, Frozen/Stun → `stun_immune`), dano em `applyEffect` (Vulnerable, Mark = crítico garantido, partir o gelo, Riposte, Shock), `applyAbility` (Guard redireciona), `heal`/`poisonFactor`; textos `STATUS_NAMES`/`STATUS_DESCRIPTIONS`/`HARMFUL_STATUSES`; orçamento `BUDGET_RULES.status` (`balance.ts`); log `{ t: 'note' }` → `combat-text.ts`, `combat-timeline.ts`, `combat-scene.ts`; ícones em `EffectIcon.tsx` (`ICONS`), cores `STATUS_COLORS`; testes `positions-statuses.test.ts`
- **Bom/mau à vista (pedido #97):** `statusPolarity` (`content/abilities.ts`, a partir de `HARMFUL_STATUSES`) → `EffectIcon` (`polarity`: moldura redonda dourada ▲ = buff, quadrada vermelha ▼ = debuff, `tabIndex` para abrir com toque; CSS no fim de `effect-icons.css`), `statusText` (nome + o que faz + rondas) usado no `UnitCard` (`CombatPage.tsx`, `.unit-card-statuses`), texto no canvas com ▲/▼ (`combat-scene.ts`, caso `status`), condições da Rift com ícone (`conditionIcon` em `RunPage.tsx`, `.condition` em `rift-doors.css`)

## Inimigos

- Conteúdo: `packages/game-core/src/content/enemies.ts` + habilidades em `content/abilities.ts` (`source: 'enemy'`)
- Arte: `apps/web/src/features/avatar/EnemyAvatar.tsx` (usada no canvas via `enemyTexture` em `render/avatar-textures.tsx`)
- Tipo de animação (corpo a corpo / projétil / magia / cura) vem da habilidade: `abilityFxKind` em `rifts/combat-timeline.ts`
- Uso em Rifts: `content/themes.ts` (salas de cada tema) e `content/rifts.ts` (modelo)
- **Inimigo novo (pedido #71):** `ENEMIES` (com `theme`, e se for o caso `isMiniBoss`/`isBoss`, `phases`, `innate`, `mechanic`) → habilidades em `ABILITIES` (`enemyAbilities({...})`) → salas em `RIFT_THEMES` → arte em `EnemyAvatar.tsx` (`ART`) → teste `rift-themes.test.ts` confirma que tudo existe
- **Fases de boss (pedido #71):** `EnemyDef.phases` (`atHpPct`, `text`, `abilities`, `statuses`, `summon`, `healPct`); motor `checkPhases` (`combat/engine.ts`); registo `{ t: 'phase' }` (`shared/combat.ts`) → texto em `combat-text.ts`, faixa em `CombatPage.tsx` (`phase-reveal`)
- **Campeões (pedido #71):** `content/champions.ts` (`CHAMPION_AFFIXES`, `CHAMPION_RULES`, `makeChampion`); escolhidos em `pickChampions` (`engine.ts`) com `EnemyModifiers.champions` (vindo de `championRulesForTier` em `rift/run.ts`); `CombatantView.affixes`; UI `AffixChips` (`UnitChips.tsx`) e `UnitCard` (`CombatPage.tsx`). **Afixo novo:** acrescentar a `CHAMPION_AFFIXES` e um `case` em `makeChampion`
- **Estado Taunt (pedido #71):** `STATUS_IDS` (`shared`), `STATUS_NAMES`/`STATUS_DESCRIPTIONS`, `validTargets` (`engine.ts`), ícone em `EffectIcon.tsx`, cor em `combat-scene.ts` (`STATUS_COLORS`)

## Temas de Rift (pedido #71)

- Dados: `packages/game-core/src/content/themes.ts` (`RIFT_THEMES`: nome, descrição, `minTier`, salas `combat`/`elite`/`boss`; `themeFor(q, r, tier, day)`, `themesForTier`)
- Ligação: `siteRift` em `content/rifts.ts` (cada entrada do mapa recebe um tema; `RiftDef.theme`), `themedRift` (sim e testes; ids `theme_<id>_<tier>` resolvidos por `getRift`)
- Corridas antigas: `enterRoom` (`rift/run.ts`) usa o índice da sala módulo o número de salas do tema
- Dificuldade por tier: `RIFT_TIER_RULES` (`hpPerTier`, `powerPerTier`) e `CHAMPION_RULES`
- **Tema novo:** entrada em `RIFT_THEMES` + inimigos/arte (ver "Inimigos") + `pnpm sim` com `SIM=themes THEME=<id>` + `rift-themes.test.ts`
- Equilíbrio: `SIM=themes pnpm sim` (opções `THEME`, `TIER`, `RUNS`, `SAMPLE`, `VERBOSE`, `ROOMS`; "Legacy rooms" = salas de antes, para comparar)
- Servidor: `bossName` em `rifts.service.ts` vem das salas do tema; teste `apps/server/test/rifts.test.ts`

## Rifts e corridas (runs)

- Conteúdo: `packages/game-core/src/content/rifts.ts` (`MapTemplate`, encontros combat/elite/boss com posições, eventos, recompensas do boss, `lootRoom`, `secretRoom`) → ver "The Rift"
- BD: `rift_runs` (`RunState` v2 em JSONB, `version`, `turn_deadline` = fim do voto/planeamento, `room_index` = salas visitadas), `rift_run_participants` (resultado por personagem)
- Servidor: `apps/server/src/modules/rifts/` (`rifts.service.ts`: começar, agir, avançar, abandonar, temporizador, recompensas/penalização; `rifts.routes.ts`; `rifts.repository.ts`)
- Bloqueios durante um Rift: `assertNotInRift` em `characters/sheet.service.ts` (equipar/desequipar) e `characters.service.ts` (apagar); erro `IN_RIFT`
- Recompensas/penalização: `finish()` em `rifts.service.ts`; durabilidade em `game-core/equipment.ts` (`qualityAfterDefeat`)
- Eventos do mundo: `rift.entered`, `rift.completed`, `rift.failed`, `rift.left`; PvP: `pvp.entered`, `pvp.finished`
- Web: `apps/web/src/features/rifts/` (`RiftsPage.tsx`, `RunPage.tsx`, `CombatPage.tsx`, `RiftMap.tsx`, `api.ts`); `HomePage.tsx` (cartão "Inside…"), `LobbyPage.tsx` (`depth`); rotas em `router.tsx`
- Testes: `apps/server/test/rifts.test.ts` (TRUNCATE em `helpers.ts` e `worker.test.ts` — **tabela nova = acrescentar lá**), `e2e`
- **Tudo dividido em grupo, ouro igual (pedido #99, D144/A160):** `finish()` em `rifts.service.ts` põe também os `grants` (salas, eventos, monstros) no monte e dá o mesmo ouro a todos (`goldRng` por corrida); tempo `lootRollSeconds` (`rift/loot-roll.ts`)
- **Loot de grupo Need/Greed/Pass (pedido #95, A151):** regras `LOOT_ROLL_RULES`/`rollForItem`/`lootRollComplete` (`game-core/src/rift/loot-roll.ts`), `RunState.lootRoll` (`rift/run.ts`); servidor `finish()` (junta os drops do boss quando há 2+ jogadores), `lootChoice`, `settleLootRoll`, `saveLootRoll`, `lootRollDto`, resolução por tempo em `get()` (`rifts.service.ts`), rota `POST /runs/:runId/loot` (`rifts.routes.ts`); contrato `LootRollDto`, `LootChoiceDto`, `lootChoiceRequestSchema`, `RunDto.lootRoll` (`shared/combat.ts`); web `LootRoll.tsx` (no `EndOverlay.tsx`), `useLootChoice` + polling em `useRun` (`rifts/api.ts`), `.loot-roll*` e `.end-card` (`combat.css`); testes `lobbies.test.ts` ("Group loot")
- Futuro: lobby (M3), entrada pelo mapa (Fase 4)
- **Drops temáticos (pedido #97, D140, A153–A155):** materiais por tema `RiftTheme.materials` (`content/themes.ts`); tabelas `FAMILY_MATERIALS`, `THEME_DROP_RULES`, `themeTable`/`themedLoot` em `siteRift`/`themedRift`, `monsterDropTable` (`content/rifts.ts`); drop ao morrer `rollMonsterDrops` em `syncFromCombat` (`rift/run.ts`; `CombatState.dropsRolled`, `ItemGrant.source = 'monster'`, log `{ t: 'loot' }`, `CombatantView.elite` de `enemyCombatant`); materiais `content/items/materials/{bone_dust,rift_crystal,blood_ink,abyssal_pearl,void_essence}/`; receitas em `professions.ts`; Void Essence nas melhorias `VOID_ESSENCE_STEPS`/`UpgradeQuote.essence` (`economy.ts`) → `city.service.ts` (cotação e `upgrade`) → `CityDto.upgrades[].essence` (`shared/city.ts`) → `CityPage.tsx`; texto/animação `combat-text.ts`, `combat-timeline.ts` (`loot`), `combat-scene.ts`; teste `game-core/test/themed-drops.test.ts`

## Amigos (por personagem)

- Contrato: `packages/shared/src/social.ts` (`CharacterRefDto`, `FriendsDto`, `friendRequestSchema`, `characterScopedSchema`); erro `ALREADY_FRIENDS`
- BD: `friendships` (um registo por par, ids ordenados `character_a < character_b`; `pending`/`accepted`)
- Servidor: `apps/server/src/modules/social/` (`friends.service.ts`, `social.routes.ts` em `/api/social`, `presence-status.ts` = quem está online: no mundo, num lobby aberto ou num Rift)
- Web: `apps/web/src/features/social/` (`api.ts`, `FriendsPage.tsx` em `/friends`); contador de pedidos no link "Friends" de `WorldPage.tsx`
- Testes: `apps/server/test/social.test.ts`, `e2e` ("friends + private lobby")

## Lobbies de Rift (até 6)

- Contrato: `packages/shared/src/social.ts` (`LobbyDto`, `LobbyOverviewDto`, `LOBBY_MAX_MEMBERS`, schemas de criar/convidar/posição/pronto/expulsar); erros `IN_LOBBY`, `LOBBY_FULL`, `NOT_LEADER`, `NOT_READY`
- BD: `rift_lobbies`, `rift_lobby_members` (posição única por lobby), `rift_lobby_invites`
- Servidor: `apps/server/src/modules/rifts/lobbies.service.ts` + `lobbies.routes.ts` (em `/api/rifts/lobbies`, registadas **antes** das rotas `/api/rifts/:riftId` em `app.ts`); `assertFreeForRift` em `rifts.service.ts` (um Rift e um lobby de cada vez)
- Início em grupo: `LobbiesService.start` → `RiftsService.createRun` (bloqueia as personagens por ordem de id)
- Web: `apps/web/src/features/rifts/lobby-api.ts`, `LobbyPage.tsx` (`/rifts/lobbies/:id`), `RiftsPage.tsx` (criar, públicos, convites)
- Atualização: polling (A29) — intervalos em `lobby-api.ts` e `api.ts` (`useRun`)
- Testes: `apps/server/test/lobbies.test.ts`, `e2e`

## Combate em grupo

- Sair a meio: `leaveParty` (motor) + `penalise(…, left=true)` e `rift_run_participants.left_at` (servidor); `activeRunIdFor` ignora quem saiu; entrada de log `left`
- Recompensas/penalização no fim ignoram quem saiu (`finish`)
- Web: texto "Waiting for X…" e confirmação de saída em `CombatPage.tsx`; polling em `useRun`
- Testes: `game-core/test/combat.test.ts` ("group runs"), `apps/server/test/lobbies.test.ts` ("group combat"), `e2e`

## Deploy / produção (Railway)

- Imagem: `infra/Dockerfile` (um passo novo de build ou um ficheiro novo no runtime têm de ser acrescentados aqui)
- Configuração por serviço: `railway.json` (raiz; serviço `server`), `infra/railway/worker.json` (serviço `worker`) (comando de arranque, migrações antes do deploy, health check, `watchPatterns`)
- Pasta nova em `apps/` ou `packages/`: acrescentar aos `watchPatterns` de `railway.json` e `infra/railway/worker.json` e um `COPY …/package.json` no Dockerfile
- Guia do dono: `docs/DEPLOY_RAILWAY.md`; arquitetura: `ARCHITECTURE.md` → Deployment; decisão: ADR-018
- Migrações no arranque: `packages/db/src/client.ts` (`migrateWithLock`), `apps/server/src/main.ts`, `apps/worker/src/main.ts`, variável `MIGRATE_ON_START` (ADR-019)
- Onde estão as migrações e o site em produção: `findMigrationsDir` (`packages/db/src/client.ts`) e `findWebDist` (`apps/server/src/app.ts`). Funcionam com o Dockerfile (`MIGRATIONS_DIR`, `WEB_DIST_DIR`) e também se o Railway construir sozinho e correr `pnpm start` (pedido #26). **Mudar a estrutura de pastas** → rever as listas de caminhos nestas duas funções
- Ligação ao Redis: `packages/server-kit/src/redis.ts` (`family: 0`, necessário para IPv6)

## Renderer canvas (PixiJS) — combate e mapa

- Decisão: `DECISIONS.md` ADR-029; dependência `pixi.js` em `apps/web/package.json`
- Arranque: `apps/web/src/features/render/pixi-app.ts` (imports de `pixi.js/*` que registam o que desenhamos — **um tipo de objeto novo do Pixi pode precisar de mais um import aqui**; `unsafe-eval` por causa da CSP)
- Ciclo de vida React: `render/usePixiScene.ts` (`PixiScene`: `resize`, `destroy`; recurso sem WebGL → `failed`)
- Texturas: `render/svg-texture.ts` (SVG → textura por `data:` URL, brilho, vinheta, gradientes), `render/avatar-textures.tsx` (arte dos personagens e inimigos)
- Cenas: `rifts/combat-scene.ts`, `world/map-scene.ts`
- CSP do servidor: `apps/server/src/plugins/security.ts` (`imgSrc` tem de manter `data:`; sem `blob:`/workers)
- Dev server: `apps/web/vite.config.ts` → `optimizeDeps.include` (acrescentar aqui qualquer novo import `pixi.js/*`)
- Testes e2e: fechar as páginas/contextos abertos (um mapa aberto continua a desenhar)
- Docs: `ARCHITECTURE.md` §7–§9

## Tema visual (aspeto de jogo) e tamanhos de ecrã

- **Aspeto "Darkest Dungeon" (pedido #69, ADR-050):** cores em `apps/web/src/styles/tokens.css` (`--ink`, `--bone`, `--blood`, `--torch`, `--iron`, `--grain`; os nomes antigos `--gold-*`/`--frame-*` continuam e apontam para a paleta nova); a camada final é `apps/web/src/styles/theme.css` (painéis, botões, inputs, HUD, tooltips, ícones, cabeçalhos de página, regras de "sem scroll")
- **Cor nova num CSS:** usar os tokens; não usar fundos azuis/roxos (o tema é quente)
- Estilos base: `styles/global.css`; por ecrã: `features/*/*.css`
- Fontes: `@fontsource/grenze-gotisch` (títulos e nomes, `--font-title`), `@fontsource/alegreya` (texto), `@fontsource/alegreya-sc` (rótulos e botões, `--font-display`) em `apps/web/src/main.tsx`; no canvas: `FONT` em `rifts/combat-scene.ts` e `world/map-scene.ts`
- Moldura de ecrã: `apps/web/src/shared/ui/Screen.tsx` (cenário, brasas, vinheta); cenário `shared/ui/Landscape.tsx` (`DeadTree` também usada em `game/LocationScene.tsx`); ícones: `shared/ui/Icon.tsx`
- **Janela por cima de tudo (modal):** usar `shared/ui/Modal.tsx` (portal para o `<body>`, pedido #70) — nunca um `position: fixed` dentro de outra caixa
- **Ecrãs pequenos (pedido #70):** em `theme.css`, ≤ 56.25em de largura ou ≤ 47em de altura a página rola uma vez e as caixas ficam com a altura natural; não criar caixas com scroll próprio nesses tamanhos
- **Sem saltos (pedido #70):** um só `DIM` no `GameShell`; fundo parado; o que chega depois de carregar vai por baixo do que já está; teste e2e "rooms without a fight never lock the run"
- **Página nova dentro do jogo:** `<div className="screen-body"><div className="contain stack">` + `<PageHeader title lead actions />` (`shared/ui/PageHeader.tsx`: título + uma frase a explicar o sítio)
- **Ecrã novo fora do jogo:** envolver em `<Screen>` com `<header className="topbar">` e `<main className="screen-body">`
- Avatares em `rem` no DOM; no canvas usar `inSvg` (píxeis exatos) — ver `render/avatar-textures.tsx`
- Teste: `e2e/foundation.spec.ts` → "screens fit every screen size" (a página nunca passa do ecrã)
- Decisões: ADR-030, ADR-050

## Hub, barra de topo e navegação (GameShell)

- Layout: `apps/web/src/features/game/GameShell.tsx` (ligação ao mundo `useWorldConnection`, avisos "Playing elsewhere"/"Entering the world", `TopBar`, `BottomNav`), estilos em `features/game/game.css`
- Hub: `features/game/HomePage.tsx` (cartão de atividade, menus laterais, losangos, faixa da Crónica)
- Rotas dentro do layout: `/home`, `/hero` (ficha do herói ativo, `HeroPage`, pedido #70), `/world`, `/rifts`, `/friends`, `/guild`, `/professions`, `/city/:tab`, `/world-boss` (`app/router.tsx`); entrar no jogo vai para `/home` (`CharacterCreatePage`, `CharacterSelectPage`, `CharacterSheetPage`)
- **Navegação (pedido #69, A133):** `BottomNav` = Character · World · Here · Crafts · Allies (`also` marca as rotas que acendem cada entrada); Amigos/Guilda em separadores `social/AlliesTabs.tsx` (testids `friends-link` na barra, `guild-link` no separador)
- Recursos do topo com rótulo (`.res-text`); guia de principiante `NextStep` em `HomePage.tsx` (A134)
- Cenário: `shared/ui/Landscape.tsx` (placeholder) via `Screen`/`SceneBackground` (`dim` por ecrã em `DIM` no `GameShell`)
- Ícones de interface: `shared/ui/Icon.tsx`
- Testes: `e2e/foundation.spec.ts` (Hub, navegação "World" com `exact: true`, Allies → Guild)
- Decisão: ADR-031; valores provisórios A35, A133, A134

## Barra de habilidades (combate)

- `apps/web/src/features/rifts/AbilityBar.tsx` (slots, teclas 1–9, Esc, tooltip), `AbilityIcon.tsx` (ícones placeholder: `GLYPH_BY_ABILITY` e cor por tipo `abilitySchool`), estilos no fim de `combat.css`
- **Habilidade nova:** acrescentar o ícone em `GLYPH_BY_ABILITY` (senão usa o ícone do tipo); o texto da tooltip vem de `describeEffects`/`describeTargeting`/`describeScaling` (`game-core/content/abilities.ts`)
- Usada em `CombatPage.tsx` (HUD ao estilo DD, pedido #69: `hud-hero` · `hud-skills` com `AbilityReadout` · `hud-target` com `UnitCard` + End turn; `onHover` da barra alimenta a leitura); e2e procura os botões pelo nome ("Slash", "Raise Shield")
- **HUD placeholder:** o dono vai desenhar o HUD final — manter as classes `.combat-hud`, `.hud-*`, `.bar`, `.focus-pips` e os tokens para a arte nova entrar sem mexer na lógica

## The Rift — dungeon, mapa e salas (pedido #31)

- Regras puras: `packages/game-core/src/rift/map.ts` (`MapTemplate`, `generateRiftMap`, `validateMap`, `attachSecret`, `allPaths`), `rift/run.ts` (`RunState` v2, `createRun`, `vote`/`resolveDecision`, `enterRoom`, `resolveEvent`, `combatAction`, `continueRun`, `leaveRun`, `timeoutRun`, `toMapDto` — **nunca enviar salas secretas escondidas**), `rift/tests.ts`
- Dados: `content/rifts.ts` (`DEFAULT_MAP_TEMPLATE`, encontros, eventos permitidos, loot), `content/rooms.ts` (`ROOM_TYPE_INFO`, `EXPLORATION_RULES`: campsite, procura secreta, dado dos testes, tempo de voto; `CONDITIONS`), `content/events.ts` (`EVENTS`, efeitos `hp`/`mana`/`condition`/`removeDebuffs`/`item`/`revealSecret`), `content/enemies.ts` (`ELITE_RULES`)
- Contrato: `packages/shared/src/combat.ts` (`ROOM_TYPES`, `RiftDto`, `MapDto`, `MapNodeDto`, `RunMemberDto`, `ConditionView`, `VoteView`, `EventView`, `TestRollView`, `RoomOutcomeView`, `RunPhase`, `RunDto`; ações `vote`/`continue`); `LobbyDto.depth` (`social.ts`)
- Servidor: `modules/rifts/rifts.service.ts` (`createRun`, `act`, `catchUpTimers`, `grantItems`, `decisionKey`, `toRunDto`, `startingSlot`), `lobbies.service.ts` (líder do lobby = líder da corrida)
- BD: `rift_runs.state` (`version: 2`); itens encontrados → `items.source` (`loot_room`, `secret_room`, `event`)
- **Portas (pedido #69, D129, ADR-051):** os jogadores escolhem entre portas sem ver o que há atrás — `toMapDto` manda `type: null` para salas onde ainda não se entrou (exceto boss e secretas encontradas); `availableRooms` dá no máximo `MAX_DOORS` (3) da esquerda para a direita (A131); `MapNodeDto.type` é `RoomType | null`
- Web: `features/rifts/RunPage.tsx` (`ExplorationScreen`, painel do grupo, eventos com escolha de quem tenta e % de sucesso, resultado das salas), `RiftDoors.tsx` (`RiftDoors`, `doorNames`, `ROOM_GLYPH`, caminho percorrido), `rift-doors.css`; revelação da luta: `RoomReveal` em `CombatPage.tsx`
- **Tipo de sala novo:** `ROOM_TYPES` (shared) → `ROOM_TYPE_INFO` (rooms.ts) → `enterRoom` (run.ts) → pesos em `MapTemplate.themes` → `ROOM_GLYPH` (`RiftDoors.tsx`) → texto em `RoomReveal` se for de luta → testes
- **Evento novo:** `content/events.ts` + id em `RIFTS.*.events`; **estado novo:** `CONDITIONS`
- Testes: `game-core/test/rift.test.ts` (regras do mapa em 150 seeds, votos, campsite, loot, eventos, segredos escondidos, tipos escondidos, ≤ 3 portas), `apps/server/test/rifts.test.ts` (corrida completa até ao boss, loot, só o boss tem nome), `lobbies.test.ts` (votos em grupo), `e2e` ("Rift: map, plan…", testids `rift-doors`/`door`)
- Equilíbrio: `pnpm sim` joga corridas completas
- Futuro: Dungeon Threat (ADR-035)

## Regra dos BASE STATS (D44)

- Fonte única dos atributos base: `baseAttributesOf` (`apps/server/src/modules/characters/sheet.service.ts`) → `asBaseAttributes` (`game-core/src/rift/tests.ts`)
- Testes: `attributeTest`, `baseStat`, `testChance` (`rift/tests.ts`); `RunMember.baseAttributes` (run.ts), `searchForSecret`, `resolveEvent`
- Contrato/ecrã: `RunMemberDto.baseAttributes`, `TestRollView.base`; `RunPage.tsx` mostra "(base)"
- **Qualquer teste novo fora do combate** tem de usar `attributeTest`/`baseStat` (nunca `attributes` totais)

## Armas (catálogo, pedido #31)

- Catálogo: `packages/game-core/src/content/weapons.ts` (`WEAPON_TYPES`, `WEAPON_RULES`: pesos 60/40, upgrade por nível, máx. especiais/runas, custo do ataque básico; `weaponScaling`, `weaponDamage`, `upgradeMultiplier`, `normalizeWeaponInstance`, `weaponInfo`)
- Custo do ataque básico **por tipo** (D54): `basicAttackCost` em `WEAPON_TYPES`; mostrado no cartão do item (`ItemDto.weapon.basicAttackCost`, `sheet/ItemTooltip.tsx`)
- Ataques básicos: `basicAttack()` em `content/abilities.ts` (slash, chop, stab, thrust, crush, aimed_shot, staff_strike, wand_bolt, spark)
- Itens: `content/items.ts` (`weaponType`, `twoHanded` tem de bater com `hands`); upgrades → `abilityMultipliers` (`equipment.ts`) → `PartyMemberInput.abilityMultipliers` → `valueMultiplier` no motor
- Contrato: `ItemDto.weapon` (`WeaponInfoDto`, `WeaponSpecial`, `WeaponRuneSlot` em `api.ts`)
- BD: `items.upgrade_level`, `items.specials`, `items.rune_slots` (migração 0008)
- Servidor: `toItemDto` e `combatProfile` (`sheet.service.ts`)
- **Pasta por arma (pedido #77):** `packages/game-core/src/content/weapons/<tipo>/` — `weapon.ts` (características + `art`: pose da arma na mão), `_weapon_icon_<tipo>.png` (ícone 100×100), `_weapon_hand_<tipo>.png` (arma na mão); `weapons/index.ts` (`WEAPON_DEFS`), `weapons/define.ts` (tipos, `WeaponArtDef`); `weapons.ts` reexporta como `WEAPON_TYPES`
- Imagens encontradas pelo nome: `apps/web/src/features/items/art.ts` (`WEAPON_ICON`, `WEAPON_HAND`) → `sheet/ItemIcon.tsx` (ícones) e `avatar/CharacterAvatar.tsx` (`PosedWeapon`, `weaponTip`); no PixiJS as imagens são embutidas em `render/avatar-textures.tsx` (`inlineImages`)
- Moldura/fundo dos ícones: `content/items/_item_frame.png`, `_item_tile.png` → `.item-icon` em `styles/theme.css`
- Arte desenhada (recurso para tipos sem PNG): `CharacterAvatar.tsx` (`WeaponArt`, `Weapon`, `Offhand`), `weapon-art.ts` (`MAIN`, `OFF`, `ART_BY_BASIC`)
- **Regra (pedido #46):** 21 tipos = 1 por atributo + 1 por cada par; cada item de arma tem 2 habilidades (básico + 1 poder) — `weapons.test.ts` verifica. Mudar atributos de um tipo obriga a rever a descrição do item.
- **Tipo de arma novo:** `WEAPON_TYPES` + ataque básico e poderes (`abilities.ts`) + item (`items.ts`) + saque (`rifts.ts`) + pasta `weapons/<tipo>/` (weapon.ts + 2 PNG) e entrada em `weapons/index.ts` + ícone (`AbilityIcon.tsx`) + build em `scripts/simulate-balance.ts` + `startingSlot` se for à distância
- Ícones: `GLYPH_BY_ABILITY` (`AbilityIcon.tsx`)
- Testes: `game-core/test/weapons.test.ts`, `character-system.test.ts`; equilíbrio: `pnpm sim`
- Futuro: Runemaster, runas (só a estrutura existe); os especiais passaram a ser os efeitos bónus → ver "Cartão do item e efeitos bónus"

## Cartão do item e efeitos bónus (pedido #37, D62–D65)

- Catálogo/regras: `packages/game-core/src/content/affixes.ts` (`AFFIXES`, `AFFIX_RULES`: máx. 5, pesos dos drops, duração/valor dos estados on-hit; `rarityOf`, `RARITY_NAMES`, `normalizeAffixes`, `describeAffix`, `rollAffixes`, `rollAffixCount`, `gearTotals`, `isGear`)
- Stats: `computeStats` (`stats.ts`) soma `gearTotals` dos itens equipados (`OwnedItem.affixes`) e devolve `gear` (efeitos de combate)
- Requisitos (atributos base, não dependem do upgrade — D66): `REQUIREMENT_RULES`, `itemRequirements`, `checkRequirements`, `planEquip(…, baseAttributes)` (`equipment.ts`); `ItemDef.requirements` (`content/items.ts`)
- Combate: `GearCombatEffects` (`api.ts`) → `CombatantView.gear` (`combat.ts`) → `PartyMemberInput.gear` / `partyCombatant` (`state.ts`) → `RunMember.gear` (`rift/run.ts`) → `applyEffect` + `gearOnHit` + `addStatus` (`combat/engine.ts`)
- Contrato: `ItemDto.rarity`, `affixes` (`ItemAffixDto`), `requirements` (`ItemRequirementDto`), `runeSlots`; `ITEM_RARITIES`, `ItemRarity`, `AffixGroup` (`api.ts`)
- BD: `items.specials` (efeitos `{ id, value }`), `items.rune_slots` (só os desbloqueados aparecem no cartão) — sem migração
- Servidor: `toOwned`, `toItemDto(row, base)`, `equip` (passa os atributos base), `combatProfile` (`sheet.service.ts`); drops e itens encontrados → `rollDropAffixes` em `finish()` (`rifts.service.ts`); `gear: profile.gear` em `createRun`/`createPvpRun`
- Interface: `apps/web/src/features/characters/sheet/ItemTooltip.tsx` (o cartão do item vive na caixa que aparece ao passar o rato: nome com a cor da raridade, "Requires", "Bonus effects", "Rune slots"); `sheet/EquipmentTab.tsx` (`data-rarity` nos espaços e na mochila → contorno com a cor); `sheet/sheet.css` (secção "rarity"); cores `--rarity-*` em `tokens.css` e `[data-rarity]` em `global.css`
- Testes: `game-core/test/affixes.test.ts`; `apps/server/test/character-sheet.test.ts` ("item cards"); `e2e/foundation.spec.ts` (ficha)
- **Efeito novo:** só dados em `AFFIXES` (se for de um tipo novo, acrescentar o `kind` a `AffixEffect` e tratá-lo em `gearTotals` e, se for de combate, em `GearCombatEffects` + motor)
- **Pedido #67 (pools por slot, D124–D125):** catálogo e regras em `affixes.ts` (`AFFIXES` com `tiers`/`slots`/`category`, `GEAR_SLOTS`, `gearSlotOf`, `poolFor`, `affixValueRange`, `rollAffixes(rng, slot, n, tier)`, `rollItemAffixes`, `DUAL_WIELD_RULES`); efeitos em `GearCombatEffects` (`shared/api.ts`, campos opcionais) → `gearTotals` → `computeStats` (`stats.ts`: Mana regen, duas armas) → motor `engine.ts` (`gearDamageFactor`, `gearDefenceFactor`, `effectiveReduction`, `inflict`, `gearOnHit`, `isBasicAttack`, `startRound`: regen e Chill, `applyAbility`: devolver Focus); +níveis de skill em `combatProfile` (`sheet.service.ts`); drops em `rifts.service.ts` (`rollDropAffixes`) e `rift/run.ts` (`grant`); famílias `ENEMY_FAMILIES` (`shared/api.ts`) → `EnemyDef.family` (`enemies.ts`) → `CombatantView.family` (`enemyCombatant`); estados `chill`/`blind`/`impale` (ver "Estado novo"); documento `docs/EQUIPMENT_SPECIALS.md`
- **Bónus novo:** só dados em `AFFIXES` (se precisar de um campo novo: `GearCombatEffects` + usar no motor); **inimigo novo:** dar-lhe uma `family` (D123)

## Pasta por item de craft (pedido #78)

- `packages/game-core/src/content/items/{materials,consumables,tools}/<id>/item.ts` + `_item_icon_<id>.png`; lista em `<grupo>/index.ts`; `items/define.ts` (`defineItem`); juntados em `content/items.ts` (`MATERIALS`, `TOOLS`)
- Ícones encontrados pelo nome: `ITEM_ICON` (`apps/web/src/features/items/art.ts`) → `paintedIconFor` (`sheet/ItemIcon.tsx`, tem prioridade)
- Raridade pelo grau: `GRADE_RARITY`, `gradeRarity` (`gathering.ts`) → `toItemDto` (`sheet.service.ts`); cor do grau = cor da raridade (`[data-grade]` em `global.css`)
- **Item novo:** copiar uma pasta, mudar o `id`/nome dos ficheiros e acrescentar ao `index.ts` do grupo
- Testes: `game-core/test/gathering.test.ts` (pastas e raridade)

## Ícones e pastas das habilidades (pedido #79)

- Ataques/poderes das armas: `content/weapons/<tipo>/_ability_icon_<id>.png` (nomes listados em cada `weapon.ts`; escudo/talismã em `README.md`)
- Skills: `content/skills/<id>/skill.ts` + `_skill_icon_<id>.png`; `skills/index.ts` (ordem por atributo), `skills/define.ts` (`defineSkill`, alvos comuns); `skills.ts` reexporta como `SKILLS`
- Cliente: `ABILITY_ICON` (`apps/web/src/features/items/art.ts`) → `AbilityIcon.tsx` (imagem se houver, senão o desenho); CSS `.ability-icon.painted` (`global.css`)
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
- Trabalhos (pedido #56): `JOB_RULES`, `jobApCost`, `jobSeconds` (`game-core/professions.ts`); BD `profession_jobs` (migração 0018; TRUNCATE em `helpers.ts`/`worker.test.ts`); `startJob`/`settleJob`/`dismissJob`/`runAttempts` (`professions.service.ts`), rotas `…/activities/:activityId/jobs` e `…/professions/jobs/dismiss`; contrato `startJobSchema`, `JobResponseDto`, `JobResultDto`, `ProfessionJobDto`, `ProfessionsDto.job`; web `useStartJob`/`useDismissJob`/`useCancelJob` (refetch quando acaba), `JobBanner`/`JobControls` (`ProfessionsPage.tsx`). **Só tempo real (pedido #142):** `cancelJob` (rota `…/professions/jobs/cancel`, parte proporcional), ocupado = `assertNotWorking` (`professions/busy.ts`, erro `BUSY`) chamado em `characters.service.ts` (`move`) e `rifts.service.ts` (`assertFreeForRift`) — **ação nova que tire o herói do sítio** tem de o chamar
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
- **Profissão/atividade nova:** só dados em `content/professions.ts` (+ item novo em `MATERIALS`/`TOOLS` se precisar); mudar os 15 ids obriga a migração (como a 0016) e a `RENAMED_PROFESSIONS`
- **Tipo de ferramenta novo:** `ToolType`, `TOOL_TYPE_NAMES`, `TOOLS`, `STARTER_TOOLS`?, `BY_TOOL` (`ItemIcon.tsx`)
- Testes: `game-core/test/professions.test.ts`, `game-core/test/world-systems.test.ts`, `apps/server/test/professions.test.ts` (+ `character-sheet`, `city`, `rifts` contam com as ferramentas na mochila), `e2e` ("professions")

## Armazém e filtros de itens (pedidos #50, #52, #59)

- Posições (pedido #59): BD `items.slot`, `characters.storage_slots` (migração 0020); `ensureSlots`, `firstFreeSlot`, `placeWhere` (`bag.ts`, usados por `giveItem`, `buildSheet`, `equip`/`unequip`, cidade, guildas); `move`/`sort` (`city.service.ts`, rotas `/characters/:id/items/move|sort`, esquemas `moveItemSchema`/`sortItemsSchema`); `compareItemsForSort`, `INVENTORY_RULES.storageSlots` (`economy.ts`); `ItemDto.slot`, `CityDto.storageSlots`, `CityDto.shop[].item`
- Web: `ItemGrid`, `SplitDialog`, `GridTools`, `parseCellKey` (`sheet/ItemGrid.tsx`); `useInventoryActions` (`city/api.ts`); `DropMods` (Shift) em `drag.tsx`; ficha (`EquipmentTab.tsx`), armazém e loja (`CityPage.tsx`)

- Filtros/pesquisa partilhados: `apps/web/src/features/characters/sheet/item-filters.ts` (`ITEM_FILTERS`, `itemMatches`, `isGear`) usados por `EquipmentTab.tsx` e `CityPage.tsx`
- Arrastar-e-largar: `useDragAndDrop`/`DragGhost` (`sheet/drag.tsx`); no armazém `data-drop="bag|storage"` → `storage/deposit|withdraw` (`city.routes.ts`)
- **Vários itens de uma vez (pedido #94):** `useItemSelection` (`sheet/selection.ts`) em `EquipmentTab.tsx` (barra `.sel-bar`, layout `eq-layout`) e `CityPage.tsx`; `ItemGrid` aceita `selected` como Set; servidor `moveMany` (`city.service.ts`), rotas `storage/deposit-many|withdraw-many` (`city.routes.ts`), esquema `itemsActionSchema` (`shared/city.ts`); web `useInventoryActions().moveMany` (`city/api.ts`); teste `city.test.ts` ("several items go to storage and back at once")
- **Deitar fora (drop, pedido #68):** rota `POST /characters/:id/items/:itemId/drop` (`characters.routes.ts`, `dropItemRequestSchema` em `shared/api.ts`) → `dropItem` (`sheet.service.ts`: só itens da mochila, funciona em qualquer lado, também num Rift; apaga ou reduz a pilha); web `useEquipment().drop` (`characters/api.ts`), menu do botão direito `ItemMenu` e confirmação `DropDialog` (`sheet/ItemGrid.tsx`, prop `onContextMenu`), usados em `sheet/EquipmentTab.tsx`, estilos `.item-menu*` (`sheet.css`); testes `character-sheet.test.ts` ("dropping items") e `e2e/foundation.spec.ts`
- Ferreiro, comparação (pedido #54): `CityDto.upgrades[id].compare/preview` (`shared/city.ts`, `city.service.ts` com `weaponInfo`/`upgradeMultiplier`), `UpgradeCompare` (`CityPage.tsx`)
- **Tipo de item novo (`ItemKind`):** acrescentar a `ITEM_FILTERS` e a `KIND_LABEL` (`ItemTooltip.tsx`)
- Testes: `apps/server/test/city.test.ts`, e2e "city storage"

## Ecrãs sem scroll (pedido #59, D114)

- `theme.css` (`.screen-body` sem scroll; `.contain` em coluna; painéis com scroll interno); `sheet.css`, `professions.css`, `city.css` (grelhas que enchem o ecrã)
- Teste: `expectFitsViewport` (`e2e/foundation.spec.ts`) verifica `.screen-body` em todos os ecrãs; **ecrã novo:** acrescentar a `screens`/`paths` desse teste

## Tamanho dos Rifts (pedido #60, D117)

- `RIFT_SIZE_RULES`, `riftLength`, `mapTemplateForTier` (`content/rifts.ts`, usado em `siteRift`); `MapTemplate.maxCampsitesPerPath`, `maxOnAnyPath`, `validateMap` (`rift/map.ts`); testes `rift-size.test.ts`, `rifts.test.ts` (servidor)

## Mercado de jogadores (pedido #63, D120)

- Regras: `MARKET_RULES` (`economy.ts`); ação `market` no hub (`locations.ts`, `HomePage.tsx`)
- BD: `market_listings` (migração 0021; TRUNCATE em `helpers.ts`/`worker.test.ts`); eventos `market.listed`, `market.sold`
- Servidor: `apps/server/src/modules/market/` (`market.service.ts`, `market.routes.ts` em `/api/characters/:id/market…`), registado em `app.ts`
- Contrato: `packages/shared/src/market.ts` (`MarketDto`, `MarketListingDto`, esquemas)
- Web: `Market` em `CityPage.tsx` (separador `/city/market`), `useMarket`/`useMarketAction` (`city/api.ts`)
- Testes: `apps/server/test/market.test.ts`, e2e "city storage"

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
- **Erros (pedidos #119 → #168):** `FormError`/`NearMessage` (`shared/ui/FormError.tsx`) publicam a mensagem na notificação de baixo (`toast(…, 'error')`, testid `toast-error`); já não há bolha junto ao clique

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

## Página dos Rifts (pedido #122)

- `RiftsPage.tsx`: só o Rift do hex + lobbies desse Rift (`LobbySummaryDto.riftId`, `lobbies.service.ts`); world boss e arena PvP em `WorldPage.tsx` (`WorldExtras`)
- e2e: `foundation.spec.ts` (ecrã "rifts" espera `no-rift-here`)

## Caravanas, correio, quadro de encomendas, selo, preços por região (pedido #124, D154)

- **Caravanas:** regras e rotas em `packages/game-core/src/caravans.ts` (`CARAVAN_RULES`, `caravans()` — da tabela `npcs`, pedido #177 —, `caravanRoute`, `caravanNow`, `caravanTrade`); contrato `CaravanDto` em `LocalsDto` (`packages/shared/src/city.ts`, `caravanTradeSchema`); servidor `city.service.ts` (`caravansView`, `caravanTrade`; stock por viagem em `npc_supply` com `supplier_id = caravan:<id>:<trip>`), rotas `/locals/caravan/buy|sell` (`city.routes.ts`); web `Locals.tsx`, `world/caravans.ts` (`useCaravans`), `map-scene.ts` (`drawRoads`, `placeCaravans`), `HexMap.tsx`, `WorldPage.tsx`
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
- Página da cidade: `GROUPS` em `CityPage.tsx` (lugar → separadores), `.city-subtabs` em `city.css`. **Serviço novo na cidade:** acrescentar o separador a `TABS` e ao grupo certo em `GROUPS`

## Ecrãs sem scroll (pedido #131, D157)

- Grelhas que cabem: `.pane-fit` (`city.css`, células calculadas com `--cols`/`--rows` postos por `ItemGrid.tsx`); páginas do armazém `STORAGE_PAGE` (`CityPage.tsx`, prop `start` de `ItemGrid`)
- Atributos compactos: `.allocate` em `sheet.css`; lista de profissões `professions.css`/`theme.css`; telemóvel em `global.css` (fim do ficheiro)
- **Ecrã novo:** medir com uma passagem de Playwright (zonas com `scrollHeight > clientHeight`) antes de dar por acabado

## Eventos das Rifts (pedido #132)

- Conteúdo `content/events.ts` (`EVENTS`, `EVENT_RULES`, `describeEventEffects`); regras `rift/run.ts` (`bestTester`, ouro em `resolveEvent`); vista `rifts.service.ts` → `EventApproachView` (`onSuccess`, `onFailure`, `tester`) em `packages/shared/src/combat.ts`; janela `RunPage.tsx` (`.approach*` em `combat.css`)
- Testes `game-core/test/rift.test.ts` ("events (request #132)")

## Log do combate (pedido #134)

- `apps/web/src/features/rifts/CombatLog.tsx` (agrupa por ação; texto de apoio em `combat-text.ts`), usado em `CombatPage.tsx`; estilos `.cl-*` em `combat.css`. **Entrada de log nova:** um `case` em `group`/`chip` (e em `describeLog`)

## Força dos skills (pedido #137)

- `SKILL_POWER`/`powerOf` em `content/ability-power.ts` → usados por `scripts/balance/normalize-abilities.ts` (reescreve os números com `WRITE=1`) e por `balance.test.ts`. **Mudar o prémio:** alterar `SKILL_POWER` e correr `WRITE=1 pnpm tsx scripts/balance/normalize-abilities.ts` (rever e repor os ±1 das armas que o arredondamento mexer)

## Rank de aventureiro (pedido #138, D158)

- Regras `packages/game-core/src/adventurer.ts` (`ADVENTURER_RANKS`, `ADVENTURER_RULES`, `examOpen`, `examTier`, `canEnterTier`, `rankForTier`); missões `dailyContracts(id, day, rank)` em `world-life.ts`
- Pontos: `adventurePoints` (pedido #141; coluna `guild_points` na BD) em `ContractDef`/`CONTRACT_RULES`/`ContractDto`
- BD `characters.adventurer_rank`, `characters.guild_points` (migração 0030) → `CharacterDto`/`CharacterRefDto`/`PresencePlayer.adventurerRank`
- Servidor: `city.service.ts` (`contractsView`, `contractTurnIn`, `adventurerView` → `CityDto.adventurer`), `rifts.service.ts` (`addHuntProgress` com missões de Rift, exame no fim da Rift → `RunRewardsDto.rankUp`, `assertAtRift` → erro `RANK_TOO_LOW`)
- Web: `shared/ui/RankBadge.tsx` (ao lado de `NationFlag` em `HudTop`, ficha, lobby, amigos, mundo), cartão em `CityPage.tsx` (`Contracts`), aviso em `RiftsPage.tsx`; estação `guild` em `locations.ts`
- Testes `world-life.test.ts`, `rifts.test.ts` ("higher tiers need a higher adventurer rank"), `city.test.ts`

## Skills: burst, rebentar, posturas, reações (pedido #139)

- Efeito de dano: `weaponPct` e `consume` em `AbilityEffect` (`content/abilities.ts`) → `engine.ts` (`weaponBasic`, bloco "payoff" no dano); texto em `describeEffects`; valor em `balance.ts` (`referenceWeaponHit`, `payoffChance`); nível em `skillAtLevel` (`skills.ts`); ícone em `EffectIcon.tsx` (`abilityEffectIcons`)
- Estados novos `rage`, `last_stand`, `opportunist`: `STATUS_IDS` (`packages/shared/src/combat.ts`), `STATUS_NAMES`/`STATUS_DESCRIPTIONS`/`statusEffectText` (`abilities.ts`), reações em `engine.ts`, valor em `balance.ts` (`statusValue`), ícones (`EffectIcon.tsx`), cores (`combat-scene.ts`). **Estado novo:** todos estes sítios
- Posturas = estados com `turns: 99` (o orçamento conta `stanceRounds`)
- Testes `positions-statuses.test.ts` ("request #139"), `skill-levels.test.ts`, `balance.test.ts`

## Dungeons fixas (pedido #140, D160, A183)

- Conteúdo e regras: `packages/game-core/src/content/dungeons.ts` (`DUNGEONS`, `DUNGEON_RULES`, `DUNGEON_KINDS`/`DUNGEON_KIND_NAMES`, `DUNGEON_TERRAINS`, `isDungeonId`, `getDungeon`)
- Posição: `placeDungeons`, `dungeonSites`, `dungeonHex`, `MapHex.dungeon` (e `MapHex.rift` = a dungeon) em `world-map.ts`; `riftLayout` afasta as Rifts diárias (`riftSpacing`); `isRiftOpen`/`riftSiteById` aceitam ids `dungeon_*`. **Mudar o mapa** (`buildMap`, regiões) muda as posições
- Rift: `siteRift` (nome, tema fixo, `RiftDef.dungeon`) em `content/rifts.ts`; ação do hex em `locations.ts`
- Servidor: `toRiftDto` (`RiftDto.dungeon`) e loot 1×/dia em `finish` (`rifts.service.ts`, `RunRewardsDto.dailyLootUsed`), `victoriesIn(…, since)` (`rifts.repository.ts`)
- Web: `dungeonMarker` (`world/map-scene.ts`), etiqueta `hex-dungeon` (`WorldPage.tsx`), `dungeon-note` (`RiftsPage.tsx`), `daily-loot-used` (`EndOverlay.tsx`)
- Testes: `game-core/test/dungeons.test.ts`, `server/test/dungeons.test.ts`; quem procura "a Rift de tier 1 mais próxima" exclui dungeons (`firstRiftSite` em `helpers.ts`, `world-systems.test.ts`, e2e `foundation.spec.ts`/`mobile.spec.ts`)

## Navegação do jogo e amigos (pedidos #143–#148)

- Barra de baixo: `BottomNav` em `GameShell.tsx` (Character, World, Here, Crafts, **Guild** com convites)
- Amigos: `AlliesMenu` (`features/social/AlliesMenu.tsx`, `allies.css`) no `HudTop.tsx`; testids `friends-link` (botão), `allies-menu`, `friends`, `friend-row`; `/friends` redireciona (`router.tsx`)
- Estações do Here: `HomePage.tsx` filtra `map` e `npcs` das ações de `locationAt` (o `ACTION.map` continua em `locations.ts`)
- People: `LocalsPanel` (`city/Locals.tsx`: lista `locals-who` + `locals-talk`, `Offer`), CSS `.locals-*` em `city.css`
- Guild: `GuildPage.tsx` (`MyGuild` com `guild-stats` e separadores `guild-tab-*`: `Members`, `Bank`, `Land`); armazém só com terreno em `storageHere`/`assertStorage` (`guilds.service.ts`, A184)
- Rumores removidos da UI e do `ProfessionsDto`; `gatheringRumours` continua em `game-core/gathering.ts` (sem uso no servidor)

## Qualidade dos materiais e armazém por cidade (pedido #149, D162, A185–A187)

- Regras: `packages/game-core/src/quality.ts` (`QUALITY_RULES`, `craftedGrade`, `recipeMinGrade`, `upgradeMinGrade`, `materialSuccessBonus`, `gradedPrice`, `dropGrade`, `takesGrade`, `minGradeText`) e `quality-core.ts` (`gradeOf`, `gearGradeMultiplier`, sem imports — usado por `weapons.ts`, `equipment.ts` (`OwnedItem.grade`, `abilityMultipliers`) e `stats.ts` (armadura) para evitar ciclos); `ChanceInput.materialBonus` (`professions.ts`)
- **Mudar os números da qualidade** = `QUALITY_RULES`/`GRADE_NUMBERS_STEP` e o teste `game-core/test/quality.test.ts`
- Armazém por cidade: `items.storage_city` + tabela `city_storages` (`schema.ts`, migração 0031; **TRUNCATE** em `helpers.ts` e `worker.test.ts`); `STORAGE_RULES`/`storageExpansion` (`economy.ts`); `placeWhere(characterId, place, city)`, `firstFreeSlot(…, city)`, `storageSlotsOf`, `overflowCity` (`bag.ts`); `city.service.ts` (`storageCity`, `assertStoredHere`, `expandStorage`, `CityDto.storageExpansion`/`otherStorages`); rota `…/city/storage/expand`; web `Storage` em `CityPage.tsx` (`storage-title`, `storage-expand`, `other-storages`). **Código novo que ponha algo no armazém** tem de pôr `storageCity`
- Crafting com qualidade: `profession_jobs.material_grades` (migração 0032); `professions.service.ts` (`materials` = mochila + armazém da capital, `pickGrades`, `consumeGrade`, `giveBack`, `giveCrafted`, `ActivityDto.inputs[].minGrade/minGradeName/grades`, `ProfessionJobDto.materials`); `startJobSchema.grades`; web `MaterialPicker`/`cheapestGrade` em `ProfessionsPage.tsx`, `useStartJob` (`grades`), CSS `.mat-*` em `professions.css`
- Ferreiro: `consumeGraded`/`planMaterialUse` e quote `material.minGrade/uses/better` (`city.service.ts`, `shared/city.ts`); web `upgrade-material-*` em `CityPage.tsx`
- Preços: caravanas `buys[].grades` e venda com `grade` (`caravanTradeSchema`), web `Locals.tsx` (`local-sell`)
- Drops das Rifts: `riftGrade` em `rifts.service.ts` (loot, achados e Need/Greed)
- Ficha: `toOwned` (grade do equipamento), `toItemDto` (armadura/dano pela qualidade; raridade do equipamento continua pelos efeitos) em `sheet.service.ts`

## Melhorias de armadura (pedido #150, A188)

- `ARMOR_UPGRADE_MATERIALS`, `upgradeMaterial`, `upgradeQuote` (`economy.ts`); `armorValue`/`ARMOR_UPGRADE_RULES` (`stats.ts`, pedido #154: +10 % por nível, mínimo +1; usado em `computeStats`, `toItemDto` em `sheet.service.ts` e na comparação do ferreiro em `city.service.ts`); `UpgradeStatsDto` (`shared/city.ts`); web `Blacksmith`/`UpgradeCompare` (`CityPage.tsx`)

## Ícones de itens nos textos (pedido #151)

- `ItemText` (nomes de itens num texto → ícone + nome) e `ItemName` em `apps/web/src/features/items/ItemText.tsx` (+ `item-text.css`); ligados em `NearMessage`/`FormError` (todos os erros) e nas mensagens `city-message`. **Texto novo que nomeie itens** = usar `ItemText` ou `ItemName`. Um item novo é reconhecido pelo nome automaticamente (`ITEMS`)
- Ferreiro (pedidos #152/#153): `Blacksmith` em `CityPage.tsx` — lista `smith-item-<defId>` (Weapons/Armour, pronto/em falta), `smith-detail` com a bigorna (agora → depois, anel da probabilidade), `SmithCompare` (`upgrade-compare`), casas `.smith-slot` de `SmithNeed` (ouro, `upgrade-material-<id>`, essência, scroll; `data-short` = em falta), botão `Upgrade <nome>` que diz o que falta; CSS `.smith-*` em `city.css`

## Escolhas dos eventos das Rifts (pedidos #132, #157)

- `describeEventEffects`, `eventEffectTone` (`content/events.ts`); vista `EventApproachView.onSuccess/onFailure/costs` (`shared/combat.ts`) montada em `rifts.service.ts`; cartões em `RunPage.tsx` (`.event-card`, `.approach[data-tone]`: good/mid/bad/safe/cost) com CSS em `rift-doors.css`. **Efeito novo de evento** = acrescentar a `eventEffectTone` se puder magoar

## Estações de crafting (pedido #158, D165, A191)

- Regras `STATION_RULES`, `PROFESSION_STATIONS`, `stationFee` e receitas das estações (fim de `content/professions.ts`); mobília em `content/furniture.ts` (`FurnitureDef.station` em `items.ts`); à venda em `FURNITURE_SHOP` (`housing.ts`)
- Servidor `professions.service.ts`: `stationsHere` (capital + mobília colocada na casa dessa capital), `stationFeeFor`, `payStation` (em `startJob` e `perform`), devolução em `settleJob`; BD `profession_jobs.fee_paid` (migração 0033)
- Contrato `ProfessionDto.station`, `ActivityDto.fee`; web `station-bar` e custo no botão (`ProfessionsPage.tsx`)
- **Profissão de crafting nova** = acrescentar a `PROFESSION_STATIONS`, uma estação em `furniture.ts`, a receita em `STATION_RECIPES` e à venda em `FURNITURE_SHOP`. Testes que fabricam usam `crafter()` (capital + ouro)

## People do hex (pedidos #109, #147, #162)

- Ecrã `/people` (`PeoplePage` em `features/city/Locals.tsx`, rota em `router.tsx`, estação People do `HomePage.tsx` é um link); `LocalsPanel` monta `Person { greeting, tabs[] }` — **interação nova com NPCs (rumores, quests…) = um separador novo** na pessoa; CSS `.people-*` em `city.css`
- Fim da Rift: `EndOverlay.tsx` (`.end-banner`, `.end-tiles`, `.end-damage` em `combat.css`); reparar: `repair-pick` em `ProfessionsPage.tsx`

## Amizade com NPCs e página-tipo (pedido #163, D167, A192)

- Regras `packages/game-core/src/npc-friendship.ts` (`FRIENDSHIP_LEVELS`, `FRIENDSHIP_RULES`, `friendshipOf`, `friendPrice`); BD `npc_friendship` (migração 0034; **TRUNCATE** em `helpers.ts`/`worker.test.ts`); servidor `friendships`/`befriend` em `city.service.ts` (ids: `<supplierId>`, `caravan:<id>`, `merchant:<nome>`); contrato `FriendshipDto` e `basePrice` (`shared/city.ts`). **NPC novo com loja** = id próprio, `friendship` no DTO, `friendPrice` no preço e `befriend` na compra
- Página-tipo: `Locals.tsx` (`Person { portrait, greeting, friendship, tabs }`, `Friendship`, `Offer` com tooltip) + `people.css`; retrato placeholder `features/city/npc/placeholder.png` (fonte `art/npc/placeholder.svg`). **Retratos por NPC (pedidos #173–#175):** `apps/web/src/features/city/npc-art.ts` (`NPC_PORTRAIT`, `npcSlug`, `npcPortraitOf`, `npcPortrait`) → uma pasta para todos, `features/city/npc/<nome>/portrait.png`; `<nome>` = nome do NPC e, se faltar, o papel; usado em `Locals.tsx` e no `NpcPortrait` dos artesãos (`CityPage.tsx`, CSS `.npc-portrait.painted`); teste `apps/web/test/npc-art.test.ts` exige uma pasta por NPC (lê `SHOPKEEPERS`, `CARAVANS`, `wanderingMerchant`, `NPC_ARTISANS`, `suppliersAt`). **NPC novo ou nome mudado** = criar/renomear a pasta em `npc/`. Apresentação (pedido #176): retrato grande sem moldura (`.people-stage`, `.people-portrait` com `contain`); miniatura redonda com zoom na cara só para retratos verdadeiros (`img.painted` em `people.css`, `NPC_PLACEHOLDER` em `npc-art.ts`) Back geral: `shared/ui/BackButton.tsx` (+ `PageHeader back=`)

## Avisos e Back (pedido #165)

- Notificações (sucessos e erros, pedido #168): `shared/ui/toast.ts` (`toast`, `useToastMessage(source, message, tone)`), `Toaster.tsx` (montado em `main.tsx`, raiz da app), `toaster.css`; testids `toast` / `toast-error`. **Mensagem nova** = `useToastMessage` com a resposta do servidor (nada de `<p className="city-message">`) ou `FormError` para erros de pedidos. Ícones dos itens nos textos: `DefIcon` em `ItemIcon.tsx` (mesmo desenho do item)
- Back: `shared/ui/BackButton.tsx` + `back-button.css` (placa com ponta); testid `back-button`

## Lojista e mercado (pedido #166, D168, A193)

- Lojista: `shopkeeperIn`/`shopkeeperOf` (`content/npcs.ts`, tabela `npcs`, pedido #177; stock = `offers` do NPC, `SHOP_STOCK` é só o stock inicial) + `npcSellPrice` (`economy.ts`); servidor `shopView`, `shopkeeperBuy`, `shopkeeperSell` (`city.service.ts`; amizade `shop:<capital>`), rotas `locals/shop/buy|sell`; contrato `LocalsDto.shop`; web pessoa "shop" em `Locals.tsx`. As rotas antigas `city/shop/*` continuam no servidor (sem UI)
- Pesquisa/filtro do People: `people-tools` em `Locals.tsx` (usa `ITEM_FILTERS`/`itemMatches`), CSS em `people.css`
- Mercado: `MarketPage` (em `CityPage.tsx`), rota `/market`, estação "Market" da capital (`CAPITAL_PLACES.shops` em `locations.ts`, `ACTION_TO` em `HomePage.tsx`)

## Pesquisa e filtros (pedido #170)

- Aparência única: `apps/web/src/shared/ui/filters.css` (`.bag-search`, `.people-search`, `.bag-filters .chip-btn`, `.grid-tools`). **Pesquisa/filtro novo** = usar estas classes (`bag-search` no input, `bag-filters` + `chip-btn` com `aria-selected`) e `ITEM_FILTERS`/`itemMatches` (`sheet/item-filters.ts`); não criar estilos próprios
- Usado em: `ItemGrid.tsx` (`GridTools`), `CityPage.tsx` (armazém, mercado), `GuildPage.tsx`, `AbilitiesTab.tsx`, `Locals.tsx` (People, classes `people-*` com o mesmo aspeto)

## Drops das Rifts (pedidos #171, #172)

- Tabelas e regras: `packages/game-core/src/content/rifts.ts` — `rewards` (boss: 1 item por jogador), `lootRoom` (~70 % materiais, `LOOT_ROOM_MATERIAL_WEIGHT`), `secretRoom` (acessórios + materiais, `SECRET_ROOM_MATERIAL_WEIGHT`), `THEME_DROP_RULES` (materiais de monstros), `RIFT_GOLD_RULES`, `BOOK_DROP_RULES`/`bookDropPct` (livros), `NAMED_DROP_RULES`/`namedDropPct` (nomeados), `RIFT_DROP_RULES.secretGradeBonus`
- Raridade e qualidade: `AFFIX_RULES.dropAffixWeightsByTier` (`affixes.ts`), `QUALITY_RULES.dropThresholds/dropPerTier` + `dropGrade` (`quality.ts`)
- Onde se rola: `rift/run.ts` (`grant`, `rollMonsterDrops` — materiais por jogador, livros e nomeados por grupo; sala secreta), `apps/server/src/modules/rifts/rifts.service.ts` (`finish`: boss, Need/Greed, `riftGrade`)
- Testes: `game-core/test/book-drops.test.ts`, `themed-drops.test.ts`, `apps/server/test/lobbies.test.ts`

## NPCs na base de dados e editor no Admin (pedido #177, D169, A195, ADR-058)

- Contrato `packages/shared/src/npcs.ts` (`NPC_KINDS`, `GATHERER_ROLES`, `npcInputSchema`, `NpcDto`, `npcPortraitInputSchema`); `LocalsDto.merchant` (pode ser null, tem `id`) e `NpcArtisansDto.orders[].npcId` em `shared/city.ts`
- Registo `packages/game-core/src/content/npcs.ts` (`DEFAULT_NPCS` = semente de uma BD vazia, `setNpcs`, `allNpcs`, `activeNpcs`, `getNpc`, `shopkeeperIn`, `shopkeeperOf`, `friendshipIdOf`, `greetingOf`, `DEFAULT_GREETINGS`, `npcProblem`). Leem dele: `npc-artisans.ts` (`npcArtisans`, `getNpcArtisan`, `npcArtisansIn`), `npc-locals.ts` (`suppliersAt`, `getSupplier`, `wanderingMerchant`), `caravans.ts` (`caravans`, `getCaravan`, `caravanNow`)
- BD `npcs` (definição em jsonb) e `npc_portraits` (bytea), migração `0036_npcs.sql` (também muda a amizade do mercador para `merchant:zarek`). **Não** estão no TRUNCATE dos testes: o servidor volta a semear a tabela vazia (`server/test/npcs.test.ts` limpa-a e chama `t.npcs.reload()`)
- Servidor `apps/server/src/modules/npcs/` (`NpcService`: `reload` semeia e enche o registo, `create`/`update`/`setPortrait`/`removePortrait`; rotas `GET /api/npcs`, `GET /api/npcs/:id/portrait`, `POST|PUT /api/admin/npcs`, `PUT|DELETE /api/admin/npcs/:id/portrait`); registado em `app.ts` (`BuiltApp.npcs`, recarrega com `content.changed`); usado por `city.service.ts` (`shopView`, `shopkeeperHere`, `localsView`, `merchantBuy`, `artisansView`)
- Web: `useNpcs` (carregado em `auth/guards.tsx` antes de qualquer ecrã), `useSaveNpc`, `useNpcPortrait` (`admin/api.ts`); editor `admin/NpcEditor.tsx` (separador NPCs em `AdminPage.tsx`, CSS `.adm-npc-pick`, `.adm-portrait`, `.adm-offers` em `admin.css`); itens à escolha em `admin/catalog.ts` (`itemGroups`, grupo "Tools & other"); saudação e retrato em `city/Locals.tsx` (`said` → `greetingOf`), `city/CityPage.tsx` (`NpcPortrait`), `city/npc-art.ts` (`npcPortrait(id, name, role)`: upload → pasta do nome → pasta do ofício → placeholder); mapa `world/map-scene.ts` (`caravans()`)
- Testes: `game-core/test/npc-registry.test.ts`, `server/test/npcs.test.ts`, `e2e/admin.spec.ts` (NPCs), `web/test/npc-art.test.ts`
- **Tipo novo de NPC** = `NPC_KINDS` (shared) + check da tabela (`schema.ts` + migração) + registo/regras em game-core + `npcProblem` + formulário em `NpcEditor.tsx` + quem o usa no servidor. **Campo novo** = `npcInputSchema` + `base()` em `content/npcs.ts` + `NpcEditor.tsx`
