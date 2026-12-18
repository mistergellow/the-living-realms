# Registo de pedidos

Histórico de tudo o que o dono do projeto pediu, com as decisões tomadas e
onde foi implementado. **Entradas mais recentes no fim.** Ver regras em
[`../CLAUDE.md`](../CLAUDE.md).

---

## Decisões de game design já tomadas (pelo dono do projeto)

| #    | Decisão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Data       | Onde se reflete                                                                                                                                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1   | Cada jogador pode ter vários personagens, mas só joga com um de cada vez                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-17 | `apps/server/src/realtime/gateway.ts` (account.replace), `MAX_CHARACTERS_PER_ACCOUNT`, ADR-012                                                   |
| D2   | Um único mundo, partilhado por todos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-17 | `worlds` (slug `main`), `world_id` em tudo, ADR-013                                                                                              |
| D3   | Criação de personagem na fase 1: só nome + aparência básica                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-17 | `packages/shared/src/api.ts`, `CharacterCreatePage.tsx`, ADR-015                                                                                 |
| D4   | Tudo o que é do jogo em inglês (a conversa é em português)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-17 | ADR-014                                                                                                                                          |
| D5   | Mapa do mundo em hexágonos; a distância entre hexágonos custa X AP                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-17 | `packages/game-core/src/hex.ts`, `characters.hex_q/hex_r`, ADR-011                                                                               |
| D6   | Conta só com email + password, por agora                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-17 | `modules/auth/*`                                                                                                                                 |
| D7   | Prioridade: personagem e combate antes do mapa. Rifts = portais para raids; solo ou em lobby; a dificuldade não muda com o nº de jogadores                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-17 | `ROADMAP.md` (Fases 2 e 3)                                                                                                                       |
| D8   | Poder do personagem vem de skills e equipamento. Reputação é uma moeda ganha ao fazer atividades                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-17 | Fase 2                                                                                                                                           |
| D9   | Sem classes: as armas definem como se ataca                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-17 | Fase 2                                                                                                                                           |
| D10  | Atributos: os 6 do D&D (STR, DEX, CON, INT, WIS, CHA)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-17 | Fase 2                                                                                                                                           |
| D11  | Sem limite de skills ("infinitas")                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-17 | Fase 2/3 (ver perguntas em aberto)                                                                                                               |
| D12  | Recursos de combate: HP e Mana, por agora                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-17 | Fase 3                                                                                                                                           |
| D13  | Combate em filas como Darkest Dungeon: 6 posições por lado em 2 filas; vista lateral ao estilo Darkest Dungeon                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 2026-11-17 | Fase 3                                                                                                                                           |
| D14  | PvE: primeiro os jogadores, por ordem de iniciativa, depois os inimigos. PvP: todos declaram as ações ao mesmo tempo, depois resolvem por ordem de iniciativa da equipa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-17 | Fase 3 (PvP mais tarde)                                                                                                                          |
| D15  | Energia por turno ao estilo Slay the Spire (sem lhe chamar AP); ações diferentes custam quantidades diferentes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 2026-11-17 | Fase 3                                                                                                                                           |
| D16  | 60 segundos por turno                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-17 | Fase 3                                                                                                                                           |
| D17  | Rift = várias salas até ao boss                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-17 | Fase 3                                                                                                                                           |
| D18  | Lobby até 6 jogadores; a dificuldade não muda (quem vai sozinho fica em desvantagem)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-17 | Fase 3                                                                                                                                           |
| D19  | Derrota: o equipamento perde qualidade; a 0 parte-se e fica inutilizável                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-17 | Fases 2/3                                                                                                                                        |
| D20  | Recompensas: drops e reputação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 2026-11-17 | Fase 3                                                                                                                                           |
| D21  | Atributos por point-buy (D&D 5e: 27 pontos, 8–15). Não crescem sozinhos: o equipamento pode dar bónus                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-17 | M1                                                                                                                                               |
| D22  | STR = dano físico; DEX = iniciativa, distância, esquiva, crítico; CON = HP e defesa; INT = Mana máxima e feitiços; WIS = cura, resistência, recuperação de Mana; CHA = buffs/debuffs (e comércio/reputação)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-17 | M1 (`game-core/stats`)                                                                                                                           |
| D23  | Todas as skills conhecidas estão disponíveis em combate: as de arma vêm da arma equipada; as outras aprendem-se por drops                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-17 | M1/M2                                                                                                                                            |
| D24  | Energia por turno chama-se **Focus**; o Focus não gasto passa para o turno seguinte; os feitiços gastam Focus e Mana                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-17 | M2                                                                                                                                               |
| D25  | Espaços: mão principal, mão secundária, cabeça, corpo, pernas, 2 acessórios                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-17 | M1                                                                                                                                               |
| D26  | Reputação é por personagem                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-17 | M1                                                                                                                                               |
| D27  | Sem regra geral de "fila da frente protege": cada ataque define o que atinge (várias filas, fila de trás…); a maioria atinge a primeira. Trocar de posição gasta Focus; trocar com outro jogador gasta aos dois                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-17 | M2                                                                                                                                               |
| D28  | A 0 HP o personagem cai; levanta-se com 1 HP se o grupo passar a sala                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-17 | M2                                                                                                                                               |
| D29  | HP e Mana mantêm-se entre salas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-17 | M2                                                                                                                                               |
| D30  | Derrota: −25% de qualidade em todo o equipamento equipado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-17 | M1/M2                                                                                                                                            |
| D31  | Entrada em Rifts: lista por agora. Convites a amigos + lobby público de Rifts. Mais tarde (mapa) conta o AP gasto para chegar ao hexágono do Rift                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-17 | M2/M3/Fase 4                                                                                                                                     |
| D32  | Visual dos personagens ao estilo da referência enviada (personagens ilustrados tipo "chibi", com animações; equipamento à volta do personagem no ecrã de herói). Para já, aparência = editar o corpo base; mais tarde o equipamento passa a ver-se no personagem                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-17 | M2 (renderer em camadas)                                                                                                                         |
| D33  | Atributos: 6 lineares sem "atributos inúteis" (Might, Agility, Precision, Vitality, Arcana, Spirit), base 5 + 12 pontos na criação (máx. 10); o equipamento dá o resto. Armas escalam com 2 atributos; mão principal + secundária combinam habilidades                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-17 | Combate 2.0                                                                                                                                      |
| D34  | Defesa passiva com retornos decrescentes (redução = rating ÷ (rating + 50)) + Block ativo que expira no início do próprio turno (estilo Slay the Spire)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-17 | Combate 2.0                                                                                                                                      |
| D35  | Estados: Bleed, Burn, Mark (+25% dano recebido), Weaken (−25% dano), Stun (perde o turno); sinergias entre habilidades                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-17 | Combate 2.0                                                                                                                                      |
| D36  | O combate é "Slay the Spire sem cartas + Darkest Dungeon": inclui **intenções dos inimigos** visíveis antes do turno dos jogadores                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-17 | Combate 2.0                                                                                                                                      |
| D37  | Sistema de amigos (adicionar amigo) e Rifts com lobby                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-18 | M3                                                                                                                                               |
| D38  | **Formação corrigida:** cada lado tem 3 colunas (back, mid, front) × 2 linhas = 6 posições (substitui a interpretação "2 filas de 3" do D13)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-18 | motor, combate, lobby                                                                                                                            |
| D39  | A coluna mid está a salvo do corpo-a-corpo enquanto houver alguém na front                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-18 | motor                                                                                                                                            |
| D40  | Há habilidades que atingem tudo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-18 | conteúdo                                                                                                                                         |
| D41  | **Nos ataques escolhe-se a coluna, não o alvo**: um ataque contra a front atinge sempre os dois da front (jogadores e inimigos)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-18 | motor, conteúdo, ecrã                                                                                                                            |
| D42  | Os inimigos jogam com a formação: ocupam as 3 colunas e/ou, na mesma coluna, um bloqueia e o outro ataca — conforme a dificuldade do Rift                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-18 | IA, conteúdo dos Rifts                                                                                                                           |
| D43  | **The Rift:** cada Rift é uma dungeon com mapa ramificado estilo Slay the Spire (≥ 10 salas, caminhos que convergem, salas opcionais, boss obrigatório, geração procedural com templates e regras). Salas: Combat, Elite, Campsite, Random Event, Loot, Secret, Boss                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-21 | `game-core/src/rift/*`, `content/rifts.ts`, `content/rooms.ts`, `content/events.ts`, ADR-032                                                     |
| D44  | **Regra dos BASE STATS:** todos os testes de exploração (eventos, salas secretas, verificações, rolls na dungeon) usam só os atributos base; equipamento, acessórios e buffs não contam                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-21 | `game-core/src/rift/tests.ts` (`BaseAttributes`), `baseAttributesOf`                                                                             |
| D45  | Recompensas: combates e elites sem drops; Loot/Secret com recompensas próprias; eventos podem dar vantagens; o loot principal vem do boss. Evitar combates é uma estratégia válida                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-21 | `run.ts`, `content/rifts.ts`                                                                                                                     |
| D46  | Atributos renomeados: Might, Agility, Precision, **Intellect** (ex-Arcana), **Will** (ex-Spirit), **Endurance** (ex-Vitality), com os papéis da especificação de combate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-21 | migração 0008, `ATTRIBUTE_KEYS`, `ATTRIBUTE_SUMMARIES`                                                                                           |
| D47  | **Ronda de combate:** fase de planeamento separada da resolução; resolução alternada entre equipas, uma ação de cada vez; começa a equipa com mais iniciativa (roll + Agility, melhor resultado da equipa). **Substitui D14 (PvE)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-21 | `combat/engine.ts`, ADR-033                                                                                                                      |
| D48  | **Focus** (o antigo "Flow" não existe): gerado por personagem no início de cada ronda pela Precision, mínimo 3. O Focus não gasto **acumula até um limite** (resposta do dono; mantém D24)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-21 | `FOCUS_RULES`, `COMBAT_RULES.focusMax`                                                                                                           |
| D49  | Dentro de cada equipa, as ações resolvem-se **pela ordem planeada**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-21 | `resolveRound`                                                                                                                                   |
| D50  | Mudar de posição custa 1 Focus; Block custa 1 Focus, acumula e desaparece no fim da ronda (substitui "expira no próprio turno" de D34). Dano no HP = max(0, dano − Block)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-21 | `BASIC_ACTIONS`, `absorbWithBlock`                                                                                                               |
| D51  | Decisões de grupo no Rift (caminho e abordagem dos eventos): **votação**, maioria, o líder desempata                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-21 | `run.ts` (`vote`, `tally`)                                                                                                                       |
| D52  | Num evento com teste, **o grupo escolhe quem tenta** (rola dado + atributo base dessa pessoa)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-11-21 | `run.ts` (`resolveDecision`)                                                                                                                     |
| D53  | **Armas:** catálogo por tipo (espada, machado, adaga, lança, maça, arco, cajado, varinha); a mesma arma do mesmo nível tem sempre os mesmos números e o mesmo ataque básico; upgrades +1, +2…; até 5 especiais e 2 slots de runa trancados (Runemaster = futuro)                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-21 | `content/weapons.ts`, ADR-034                                                                                                                    |
| D54  | **Custo do ataque básico depende da arma:** armas pesadas e de muito dano custam 3 Focus; adagas 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-21 | `WEAPON_TYPES.*.basicAttackCost`                                                                                                                 |
| D55  | **Se a equipa morrer toda, não leva loot do Rift** (nem o que encontrou pelo caminho)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-21 | `finish()` em `rifts.service.ts`                                                                                                                 |
| D56  | Dungeon Threat: implementar já uma versão simples para testar a mecânica                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-21 | `THREAT_RULES`, ADR-035                                                                                                                          |
| D57  | Modo PvP de teste                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-21 | `createPvpEncounter`, lobbies `pvp_arena`, ADR-037                                                                                               |
| D58  | **Profissões** (estilo Project Zomboid): muitas (Runesmith, Blacksmith, Pescador, …), com níveis que melhoram o sucesso e os resultados; equilíbrio depois                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-21 | `content/professions.ts`, `modules/professions`, ADR-036                                                                                         |
| D59  | **PvE é como Slay the Spire:** as ações dos jogadores acontecem logo (em tempo real); quando todos terminam o turno, os inimigos fazem as ações deles. Mais fácil e fluido. **O PvP mantém** o planeamento + resolução alternada (substitui D47 no PvE)                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-21 | `planAction`/`resolveRound` (`combat/engine.ts`), `CombatPage.tsx`, ADR-038                                                                      |
| D60  | **Formação em linha:** 4 posições por lado numa só linha (frente, 2.ª, 3.ª, trás), como na imagem de referência; grupo/lobby de **4** (PvP 4 contra 4). Substitui D38 (3 × 2) e D18 (lobby de 6); D41 (ataque à coluna) passa a ser ataque a uma posição                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-21 | `SLOTS_PER_SIDE`, `COMBAT_COLUMNS`, `LOBBY_MAX_MEMBERS`, `combat-layout.ts`, `LobbyPage.tsx`, ADR-039                                            |
| D61  | **Mapa = um continente em 4 zonas:** um país a oeste, um a este, um a norte; no meio, a área neutra infetada pelos Rifts. Hexágonos com a cor do país; 1 hexágono de capital por país (tudo placeholder). A seguir: sistema de AP = tempo das atividades (mover entre hexágonos gasta AP; ganha-se X AP por hora real)                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-21 | `content/world-map.ts`, `map-scene.ts` (`REGION_COLORS`), `WorldPage.tsx` (`HexInfo`), ADR-040                                                   |
| D62  | **Cartão do item** ao estilo da imagem de referência: efeito base, nome, tipo, requisitos para usar; secção de efeitos bónus (até 5); "Rune slots [usados/total]" só aparece se o item tiver slots desbloqueados                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-21 | `ItemCard.tsx`, `ItemDto` (`affixes`, `requirements`, `runeSlots`), ADR-041                                                                      |
| D63  | **Cor/raridade = número de efeitos bónus:** 0 Common (cinza), 1 Uncommon (verde), 2 Rare (azul), 3 Epic (roxo), 4 Legendary (laranja), 5 Mythic (vermelho)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-21 | `rarityOf`, `RARITY_NAMES`, `--rarity-*` (`tokens.css`)                                                                                          |
| D64  | **Requisitos para usar = atributos base** (como a regra dos BASE STATS)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-21 | `itemRequirements`, `checkRequirements`, `planEquip`                                                                                             |
| D65  | **Efeitos bónus variados, em todo o equipamento** (armas, mão secundária, armadura, acessórios): atributos, stats derivados, ofensivos em %, efeitos de combate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-21 | `content/affixes.ts` (`AFFIXES`)                                                                                                                 |
| D66  | **Upgrades +0 a +10 só melhoram os stats base da arma** (dano/valores das habilidades); não mudam requisitos nem efeitos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-21 | `upgradeMultiplier`, `itemRequirements` (sem nível)                                                                                              |
| D67  | **Efeitos bónus = pool:** cada efeito tem um intervalo (ex.: roubo de vida 3–8%); quando aparece num item, o valor é sorteado dentro do intervalo. Os intervalos atuais são aleatórios, por definir (A67)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-21 | `AFFIXES` (`min`/`max`), `rollAffixes`                                                                                                           |
| D68  | **Espaços de equipamento:** mão principal, mão secundária, cabeça, corpo, botas, anel 1, anel 2, pendente ("pelo menos, para já"). Substitui D25                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D69  | **Skills preparadas:** as habilidades (as que se aprendem nos livros) são imensas; prepara-se **8** para o combate. Em combate: 8 skills + as habilidades da arma + Block e Swap Position (garantidos). Substitui D23 ("todas disponíveis")                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| D70  | **Perfil do personagem em tabs:** Equipamento + inventário (drag and drop, tooltips dos itens) / Habilidades / Profissões                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| D71  | **Entrar no jogo = entrar com o último personagem jogado**, no hex onde ficou; escolher personagem passa a ser secundário (botão pequeno no canto)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-21 | `PlayEntry.tsx` (rota `/`), `GameShell.tsx` (botão "Switch character"), `LoginPage.tsx`, ADR-043                                                 |
| D72  | **O ecrã principal é o hex onde estás** (pode não ser uma cidade): imagem do local + o que se pode fazer lá (falar com NPCs, sair, loja, …) e **chat do hex** com os jogadores que lá estão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-21 | `content/locations.ts`, `HomePage.tsx`, `LocationScene.tsx`, `chat.send`/`chat.message`, ADR-043                                                 |
| D73  | **2 espaços de personagem por conta**; mais espaços desbloqueiam-se mais tarde (dinheiro real ou outra forma, por decidir)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-21 | `MAX_CHARACTERS_PER_ACCOUNT=2`, `CharacterSelectPage.tsx` (espaço bloqueado)                                                                     |
| D74  | **Criação de personagem mais curta:** nome, país de origem, kit inicial e aparência; os pontos de atributo gastam-se depois na ficha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-21 | `CharacterCreatePage.tsx`, `createCharacterRequestSchema`                                                                                        |
| D75  | **País de origem** escolhido na criação; o personagem começa na **capital** desse país                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-21 | `NATION_IDS`, `capitalOf`, `characters.nation`                                                                                                   |
| D76  | **AP = tempo das atividades:** andar entre hexágonos gasta AP; **máximo 120**, **+10 AP por hora real**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-21 | `ap.ts` (`AP_RULES`), `characters.ap/ap_updated_at`, `POST /characters/:id/move`                                                                 |
| D77  | **Kits iniciais:** espada, arco, adaga, ou um feitiço de nível 1 (**Fireball**, com varinha)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-21 | `STARTER_KITS`, habilidade `fireball`                                                                                                            |
| D78  | **Perder um Rift:** cada peça equipada perde **1–3 %** de durabilidade (substitui D30)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-21 | `DEFEAT_QUALITY_LOSS`, `qualityAfterDefeat`                                                                                                      |
| D79  | **Sem Dodge (esquiva aleatória):** o personagem nunca falha por esquiva; os poderes podem falhar pelas regras deles. O antigo **Block passa a chamar-se Dodge** (mesma mecânica, sem sorte)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-21 | `engine.ts`, `stats.ts`, textos de combate                                                                                                       |
| D80  | **Admin:** o email do dono é sempre admin (guardado como hash, o repositório é público); máx. de personagens = 2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-21 | `plugins/auth.ts`, `MAX_CHARACTERS_PER_ACCOUNT`                                                                                                  |
| D81  | **Rifts em hexágonos específicos** das Riftlands; quanto mais para o centro da zona neutra, mais difíceis e com mais Threat                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-21 | `world-map.ts` (`placeRifts`), `rifts.ts` (`RIFT_TIER_RULES`)                                                                                    |
| D82  | **World boss** que vagueia pelas Riftlands, temático por **época**, com vida enorme (meses para matar), **leaderboard** das parties por dano; as parties decidem lutar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-21 | `content/world-boss.ts`, `modules/worldboss/`, `WorldBossPage.tsx`                                                                               |
| D83  | **Menos "browser":** sem o menu do botão direito do navegador                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-11-21 | `lib/app-feel.ts`                                                                                                                                |
| D84  | **Terreno nos hexágonos** (florestas, rios, minas, …) e as profissões de recolha só se fazem no terreno certo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-11-21 | `TERRAINS`, `GATHERING_TERRAIN`                                                                                                                  |
| D85  | **Equilibrar os inimigos** (não as armas)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-21 | `content/enemies.ts`, `content/rifts.ts`, `pnpm sim`                                                                                             |
| D86  | **Agilidade aumenta o valor da ação Dodge**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-21 | `BASIC_ACTIONS.block.perAgility`, `engine.ts`                                                                                                    |
| D87  | **Recompensa no fim da época do world boss** para a party que deu mais dano                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-21 | `WORLD_BOSS_SEASONS[].reward`, `settleSeason`                                                                                                    |
| D88  | **Mais inimigos com mecânicas únicas** nos Rifts; **efeitos com ícones como no Slay the Spire**, também nos poderes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-21 | `enemies.ts`, `EffectIcon.tsx`, `UnitChips.tsx`, `AbilityBar.tsx`                                                                                |
| D89  | **Mais tipos de arma**, escolhidos por mim a pedido do dono ("pensa tu"): espadão, machado grande, machado de mão, martelo, martelo grande, morning star, lança de cavaleiro, besta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-21 | `weapons.ts`, `items.ts`, `abilities.ts`                                                                                                         |
| D90  | **Uma arma por atributo e uma por cada combinação de 2 atributos** (6 + 15 = 21 tipos); **cada arma tem só 2 ações**: o ataque básico e 1 poder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-21 | `WEAPON_TYPES`, `ITEMS`, `weapons.test.ts`                                                                                                       |
| D91  | **Muitas skills (feitiços aprendidos)**: buffs, debuffs, dano, cura, mudanças de estado; umas livres e outras com requisitos de atributo, coerentes (ex. Espada Rotativa, Investida)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-21 | `content/skills.ts`, livros `SKILL_BOOKS`                                                                                                        |
| D92  | **Reputação de Rifts decrescente:** derrotar um Rift dá X; a 2.ª vez menos; depois ainda menos; depois nada (por personagem e por Rift)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-21 | `reputation.ts`, `rifts.service.ts` (`finish`)                                                                                                   |
| D93  | **Equipamento equipado melhor dá mais reputação**; mais tarde também haverá reputação por profissões                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-21 | `gearReputationBonusPct`, `reputationBonusPct`                                                                                                   |
| D94  | Viajar gasta menos AP; **entrar num Rift gasta 2 AP**; **sem separador "Rifts"** (vai-se ao hexágono e entra-se)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-22 | `AP_RULES`, `GameShell.tsx`                                                                                                                      |
| D95  | **Drops proporcionais ao tier** (raro no tier 1 = muito raro) e **popup** com o que caiu                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-22 | `dropAffixWeightsByTier`, `LootList.tsx`                                                                                                         |
| D96  | **Dinheiro (ouro)**: ao acabar um Rift e encontrado dentro do Rift                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-22 | `characters.gold`, `RIFT_GOLD_RULES`                                                                                                             |
| D97  | **Pesquisa na mochila**; **armazém** e **loja geral** nas cidades; **mochila de 20** (40 desde o pedido #72, D135)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-22 | `CityService`, `INVENTORY_RULES`                                                                                                                 |
| D98  | **Ferreiro estilo Metin2**: +1 a +3 só ouro e sorte (pode partir); **Pergaminho da Bênção**: em vez de partir, perde 1 nível; +4 a +10 também pede materiais da família da arma                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-22 | `UPGRADE_STEPS`, `WEAPON_FAMILIES`                                                                                                               |
| D99  | **Ler o livro de uma skill que já tens sobe-a de nível**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-22 | `SKILL_RULES`, `useItem`                                                                                                                         |
| D100 | **Tooltips nos atributos** a explicar o que fazem; **slots de cinto e cara (máscaras)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-22 | `attributeEffects`, `EQUIP_SLOTS`                                                                                                                |
| D101 | **Ecrãs do mesmo tamanho**, a usar o ecrã todo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 2026-11-22 | `global.css` (`.contain`)                                                                                                                        |
| D102 | **15 profissões** (spec #51): recolha — Hunting, Fishing, Herbalism, Woodcutting, Mining; criação — Crafter, Blacksmith, Runecrafter, Carpentry, Leatherworking, Tailoring, Jewelcrafting, Alchemy, Cooking, Scribing. Todos podem aprender todas                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-22 | `content/professions.ts`                                                                                                                         |
| D103 | **Mastery com 6 ranks** (Novice, Apprentice, Journeyman, Expert, Master, Grandmaster), independente por profissão; o progresso depende da complexidade (farmar coisas baratas não chega a Grandmaster); não mexe nos atributos de combate                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-22 | `MASTERY_RULES`, `complexityFactor`                                                                                                              |
| D104 | **Ferramentas são itens do inventário** (cana, machado, picareta, faca de caça); não substituem a Mastery                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-22 | `TOOLS` (`items.ts`)                                                                                                                             |
| D105 | **Atributos BASE podem ajudar** nas profissões (§21), configurável e só no servidor; complementam a Mastery                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-11-22 | `ProfessionDef.attributes`, `PROFESSION_ATTRIBUTE_RULES`                                                                                         |
| D106 | Ecrã de profissões com **Gathering Mastery** e **Crafting Mastery**; perfil profissional de outros jogadores                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-22 | `ProfessionsPage.tsx`, `InspectPage.tsx`                                                                                                         |
| D107 | Atividades de profissão custam **AP ou tempo real**: recolher gasta AP (sem espera), criar gasta tempo real (sem AP)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-22 | `AP_RULES.gatherCost`, `professions.service.ts`                                                                                                  |
| D108 | **Pesquisa, filtro e arrastar-e-largar no armazém**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-22 | `CityPage.tsx` (`Storage`)                                                                                                                       |
| D109 | **Skills com 21 níveis: 1–10, M1–M10, P**; fracas no início e a melhorar a cada nível; rever todas (ex. Expose Weakness)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-22 | por fazer (pedido #53)                                                                                                                           |
| D110 | **Rifts mudam todos os dias** de posição e de ameaça; **mais Rifts**, alguns já dentro dos territórios; **pirâmide** (muitos de ameaça baixa, poucos de alta)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-11-22 | `riftLayout`, `RIFT_LAYOUT_RULES`                                                                                                                |
| D111 | **Trabalhos de profissão**: escolher quantas tentativas e pagar **em AP** (tudo já) ou **em tempo real** (os itens chegam no fim)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-22 | `startJob`, `JOB_RULES`                                                                                                                          |
| D112 | **Guildas**: máx. 16 membros; reputação da guilda ganha a fazer coisas juntos (Rifts, raids); ícone e cor; armazém da guilda; o líder convida e expulsa; comprar terreno de guilda                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-22 | `content/guilds.ts`, `guilds.service.ts`                                                                                                         |
| D113 | **Visual coerente "premium RPG"** pela referência do dono: painéis escuros com molduras douradas, títulos dourados, ícones redondos com gradiente e símbolo branco                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-22 | `styles/theme.css`, `tokens.css`                                                                                                                 |
| D114 | **Nenhuma página com scroll**; só caixas por dentro                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-22 | `theme.css`, e2e "screens fit"                                                                                                                   |
| D115 | **Mochila, armazém e loja em grelha**; arrastar e fica na posição; juntar e dividir pilhas; botão de ordenar; **armazém com 80 espaços** (mais espaços pagos com dinheiro real no futuro)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-22 | `items.slot`, `ItemGrid.tsx`                                                                                                                     |
| D116 | **Valores dos poderes sempre inteiros, arredondados para baixo**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-22 | `skillAtLevel`, `engine.ts`                                                                                                                      |
| D117 | **Rifts com 10–20 salas por percurso (pelo tier)**; **fogueiras raras**: máx. 3 num fácil, mín. 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-22 | `RIFT_SIZE_RULES`, `mapTemplateForTier`                                                                                                          |
| D118 | O AP no topo atualiza logo que uma atividade o gasta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-22 | `GameShell.tsx`                                                                                                                                  |
| D119 | **Itens com nome (named)**: versões de um item base com bónus fixos que crescem com +1…+10 (ex. 10 espadas); **armaduras Light, Medium e Heavy**; filtro de procura                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-22 | `content/named.ts`, `ItemDef.armorClass`                                                                                                         |
| D120 | **Mercado de jogadores**: o jogador deixa o item com um preço e fica à venda até alguém comprar; **máx. 20 itens por jogador**; só no mercado da cidade onde foi posto (cidades/aldeias)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-22 | `market.service.ts`, `MARKET_RULES`                                                                                                              |
| D121 | **O conteúdo principal ocupa o espaço; a mochila (20) é uma coluna compacta**; o que acontece numa sala do Rift abre **num popup à frente de tudo**; páginas coerentes e óbvias                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-11-22 | `city.css`, `sheet.css`, `RunPage.tsx`                                                                                                           |
| D122 | **Livros por nível**: chegar ao nível N pede N livros (1, 2 … 10, M1 = 11 … M10 = 20, P = 21); **a leitura pode falhar**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-22 | `booksToReach`, `readChance`                                                                                                                     |
| D123 | **Famílias de inimigos** (para os bónus "Strong against X"): Beast (Hollow Hound, Thornback, Rift Leech), Hollow (Rift Husk, The Hollow Colossus), Void (Void Shaman, Phase Stalker, Shard Spitter), Construct (Rift Bulwark, Rift Warden), Brood (Brood Mother, Volatile Mite), Humanoid (Rift Zealot, jogadores)                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-22 | `docs/EQUIPMENT_SPECIALS.md` (ainda não em código)                                                                                               |
| D124 | **Bónus do equipamento:** 5 bónus aleatórios da pool do slot (sem limite por grupo, sem bónus fixo por tipo de arma; por tipo de equipamento talvez); **até 2 slots de runa** por item (abrem-se depois ou o item já cai com 1); bónus novos do PoE e estados novos entram todos para depois cortar/afinar; arma de 1 mão nas duas mãos dá mais dano; materiais de crafting vêm de caça e profissões, alguns são drop de monstros                                                                                                                                                                                                                                                                               | 2026-11-22 | `docs/EQUIPMENT_SPECIALS.md` (ainda não em código)                                                                                               |
| D125 | **Bónus do equipamento (implementação):** sem defesas por família de arma (só defesa física e mágica); o valor de cada bónus vem do tier do Rift (Rift mais difícil = melhor equipamento); sem bónus de economia; o limite é por bónus e por item (somam-se entre itens diferentes); armas de duas mãos com bónus de ataque ×1,5; materiais de crafting: por agora só os de recolha                                                                                                                                                                                                                                                                                                                             | 2026-11-22 | `content/affixes.ts`, `combat/engine.ts`, `docs/EQUIPMENT_SPECIALS.md`                                                                           |
| D126 | **Aspeto "Darkest Dungeon"** (substitui D113): negro quente, texto cor de osso, vermelho-sangue = vida/perigo/ação principal, âmbar de tocha = o que se pode usar/selecionado, molduras de ferro com rebites; títulos em Grenze Gotisch, texto em Alegreya / Alegreya SC (sem maiúsculas espaçadas)                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-22 | `styles/tokens.css`, `styles/theme.css`, `main.tsx`, ADR-050                                                                                     |
| D127 | **Personagens góticos** (substitui o "chibi" de D32): proporções adultas, contorno a tinta, sombras duras, cores dessaturadas, vistos a ¾ virados para o inimigo — **placeholders**, a arte final é do dono; o HUD também é placeholder (o dono vai fazê-lo)                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-22 | `CharacterAvatar.tsx`, `EnemyAvatar.tsx`, `combat.css` (`.combat-hud`)                                                                           |
| D128 | **Combate ao estilo Darkest Dungeon:** campo de batalha a toda a largura (corredor com tochas), figuras grandes, HUD em baixo: herói (retrato, HP, Mana, Focus) · habilidades + leitura da escolhida · unidade apontada + End turn; log recolhível                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-22 | `CombatPage.tsx`, `CombatStage.tsx`, `combat-layout.ts`, `combat-scene.ts`                                                                       |
| D129 | **Dungeon por portas** (substitui o mapa visível de D43): escolhe-se Esquerda / Meio / Direita sem saber o que há atrás; a sala só se revela ao entrar (o servidor não envia o tipo). O mapa ramificado continua a existir por baixo                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-22 | `toMapDto`, `availableRooms`, `RiftDoors.tsx`, ADR-051                                                                                           |
| D130 | **Liberdade para reorganizar páginas e menus** para ficar tudo coerente e fácil para quem começa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-22 | navegação, `PageHeader`, guia "próximo passo"                                                                                                    |
| D131 | **Temas de Rift** (pedido #71): cada entrada de Rift no mapa abre num tema com inimigos, salas e boss próprios; os temas mais duros só abrem a partir de certos tiers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-23 | `content/themes.ts`, `siteRift`, ADR-053                                                                                                         |
| D132 | **Campeões com afixos:** qualquer inimigo normal pode aparecer como Campeão com afixos visíveis; mais frequentes e com mais afixos nos tiers altos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-23 | `content/champions.ts`                                                                                                                           |
| D133 | **Inimigos que castigam táticas, mini-bosses nas elites e bosses com fases**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-23 | `content/enemies.ts`, `checkPhases`                                                                                                              |
| D134 | **Dificuldade:** tier 1 ao nível do que havia, tiers acima a subir a pique; **D18 mantém-se** (a dificuldade não sobe com o número de jogadores)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-23 | `RIFT_TIER_RULES`, `CHAMPION_RULES`                                                                                                              |
| D135 | **Mochila com 40 espaços** (era 20)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-11-23 | `INVENTORY_RULES.bagSlots`                                                                                                                       |
| D136 | **Herói base a partir da arte do dono** (recortada e articulada) em vez dos SVG; mais tarde **a armadura equipada muda o aspeto** e só **cabelo e cara** se escolhem na criação; monstros com kits de arte do dono (virados para a esquerda)                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-23 | `CharacterAvatar.tsx`, `avatar/base/*.webp`, ADR-054                                                                                             |
| D137 | **Ícones dos itens com a arte do dono:** armas e escudos pintados; **todos os itens** numa moldura de ferro com rebites sobre um fundo escuro **com a cor da raridade**; o item sai um pouco da moldura                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-23 | `ItemIcon.tsx`, `sheet/icons/*.webp`, `theme.css`                                                                                                |
| D138 | **Combate — redesenho (pedido #89):** aprovados os pilares **posições e movimento** (Darkest Dungeon), **tipos de dano e fraquezas** (Pokémon) e **estados com regras próprias** (Slay the Spire); **ficam 2 poderes por arma**; feitios de inimigos e salas com condições ficam para depois; meta da simulação no tier 1: **solo 45–60 % por arma, grupo ~70 %**; **começar pelo equilíbrio** (fase C1)                                                                                                                                                                                                                                                                                                        | 2026-11-28 | `docs/COMBAT_REDESIGN.md`                                                                                                                        |
| D139 | **As Rifts não escalam com o tamanho do grupo.** A dificuldade vem só do **tier**: os tiers altos são extremamente difíceis, praticamente impossíveis a solo; **um jogador sozinho só consegue o tier 2, e muito suado**; os grupos grandes ganham mais facilmente. Metas da simulação (provisório, A148): solo **tier 1 = 45–60 %** por arma, **tier 2 = 10–25 %**, **tier 3+ ≈ 0–5 %**; grupos sobem de tier                                                                                                                                                                                                                                                                                                  | 2026-11-28 | `docs/COMBAT_REDESIGN.md`, `scripts/simulate-balance.ts`                                                                                         |
| D140 | **Cada Rift tem uma temática e os monstros dropam itens dessa temática**, que servem para melhorar armas e para outras profissões (crafting). Ir a uma Rift de um tema passa a ser uma escolha pelo que se precisa. Detalhes (que material por tema, chances) por aprovar — proposta em `docs/MONSTERS_AND_WEAPONS.md` §3                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-28 | `content/themes.ts`, `content/rifts.ts` (loot), `content/items/materials/*`, `economy.ts` (`WEAPON_FAMILIES`, `UPGRADE_STEPS`), `professions.ts` |
| D141 | **A150 (escalada dos monstros) e A151 (loot de grupo Need/Greed/Pass) aprovados** pelo dono ("pode ser"). Avançar com C2 (posições e movimento), drops temáticos (D140) e C4 (estados com regras próprias) com valores provisórios                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-28 | `COMBAT_RULES.enemyEscalation`, `LOOT_ROLL_RULES`                                                                                                |
| D142 | **Armas de Precision dão menos dano geral**: como a Precision dá Focus (mais ataques por ronda), as armas que escalam com Precision fazem menos dano por ataque (resposta à nota do C1, pedido #98). O afinador não as pode voltar a subir acima do orçamento                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-11-28 | `PRECISION_WEAPON_RULES`, `precisionDamageFactor` (`balance.ts`), `normalize-abilities.ts`, `tune.ts`                                            |
| D143 | **Proposta de monstros e armas aprovada** (`docs/MONSTERS_AND_WEAPONS.md`, perguntas 1–5: "parece tudo bem"): 2 ataques bem diferentes por arma ("pão" + "jogada") com a tabela das 21 armas, regra visível por tema, escalada com sabores por tema, identidades dos 36 monstros                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-28 | `docs/MONSTERS_AND_WEAPONS.md` (por implementar)                                                                                                 |
| D144 | **Em grupo, todos os drops são divididos** (Need/Greed/Pass, com tempo para dar claim) — boss, salas de Loot/Secret, eventos e monstros; **o ouro não se divide: é o mesmo para todos**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-11-28 | `finish()` (`rifts.service.ts`), `lootRollSeconds` (`rift/loot-roll.ts`)                                                                         |
| D145 | Cenário do combate/Rift **fica para já**. O dono **não gosta do display das intenções dos inimigos nem da UI geral do combate** → prioridade do C7                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-11-28 | `UnitChips.tsx` (`IntentChips`), `CombatPage.tsx`, `combat.css`                                                                                  |
| D146 | Penalização das armas de Precision **baixada para −10 % / −5 %** (era −20 % / −10 %)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-11-28 | `PRECISION_WEAPON_RULES` (`balance.ts`)                                                                                                          |
| D147 | **Visão do jogo (dono):** um mundo RPG vivo "tipo anime isekai onde dá para fazer tudo"; tem de entreter a longo prazo, com **muito grind** e muita coisa para fazer: **comprar terrenos, montar casa, conviver com a guild, missões**, **história**; os **hexes entre cidades são zona de guerra** com uma mecânica interessante. Detalhes por propor ao dono (regra 4)                                                                                                                                                                                                                                                                                                                                        | 2026-11-28 | `ROADMAP.md` (fases 5–8), proposta a escrever                                                                                                    |
| D148 | **Deploy para o `main`** quando o dono pedir (pedido #102: "dá deploy para a main também"); **curar nas cidades pagando**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-28 | `main`, `city.service.ts` (`heal`)                                                                                                               |
| D149 | **Armas de Precision com dano coerente** (pedido #104: "bufa o dano"): mantêm −10 %/−5 % por Focus no orçamento, mas o afinador pode subi-las até ganharem como as outras (sai o teto de poder 1 do D142)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-28 | `scripts/balance/tune.ts`, `balance.ts`                                                                                                          |
| D150 | Pedido #104: fazer o **C7**, **poderes únicos novos com níveis** (à escolha), e **avançar com a visão do jogo** (proposta em `docs/WORLD_VISION.md` para aprovar)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-28 | `docs/WORLD_VISION.md`                                                                                                                           |
| D151 | **Os Jobs têm de ser importantes** (pedido #105): tudo o que se faz nas profissões também há **NPCs espalhados pelo mundo** que o fazem — pedem os recursos e o dinheiro e **demoram tempo**; os NPCs **têm nível**, mas **é impossível um NPC ser tão bom quanto um jogador** com as profissões upadas; tem de haver **mercadores ambulantes** e muitas coisas mais. Proposta em `docs/NPC_TRADES.md` (por aprovar os detalhes)                                                                                                                                                                                                                                                                                | 2026-11-28 | `docs/NPC_TRADES.md`                                                                                                                             |
| D152 | Respostas à proposta dos NPCs (pedido #106): regras "NPC pior do que jogador" **aprovadas**; encomendas **levantam-se no sítio** (interpretação de "sim"; correio pago no passo 4); NPCs **sobem com o uso, mas nunca ficam melhores do que os jogadores**; caravanas **também podem ser atacadas por jogadores** de nações inimigas; **ordem da §7 aprovada**. O **machado duplo pode ser mau contra vários monstros** e fica assim                                                                                                                                                                                                                                                                            | 2026-11-29 | `docs/NPC_TRADES.md`, `npc-artisans.ts`                                                                                                          |
| D153 | Pedido #109: avançar com NPCs de recolha, mercador errante, pontos de interesse e contratos diários; **a história fica para depois — textos provisórios (placeholders)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-29 | `npc-locals.ts`, `docs/WORLD_VISION.md`                                                                                                          |
| D154 | Pedido #124: avançar com o passo seguinte da economia viva — **caravanas, correio pago, quadro de encomendas, selo do artesão e o começo da ligação à guerra (preços por região)**; escoltas e raids às caravanas esperam pelas regras da guerra                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-29 | `caravans.ts`, `trade-services.ts`, `modules/trade/`                                                                                             |
| D155 | Pedido #128: **casas e terrenos** — lote num **bairro de cada capital**; construção **por fases com materiais das profissões** + ouro; mobília **da loja (básica) e das profissões/Rifts (a boa)**; decorar **estilo Habbo**; **decoração primeiro**, salas com bónus depois                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-29 | `housing.ts`, `furniture.ts`, `modules/housing/`, `features/housing/`                                                                            |
| D156 | Pedido #129: **há casas à venda logo** (uma casa acabada comprada aos construtores, só com ouro) e **os jogadores podem vender as suas casas**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 2026-11-29 | `housing.ts`, `modules/housing/`                                                                                                                 |
| D157 | Pedidos #131–#133: **nada de barras de deslizar** (tudo a caber no ecrã como num jogo); eventos das Rifts **importantes** (ganhos e riscos claros, tenta o melhor do grupo, sem lista de escolha)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-11-30 | `events.ts`, `run.ts`, várias páginas                                                                                                            |
| D158 | Pedido #138: **rank de aventureiro E → S** (guilda das animes); o rank dá **missões melhores, acesso a Rifts de tier alto e insígnia**; sobe-se com **pontos + exame**; os contratos diários **viram missões da guilda**. Pedido #139: skills interessantes — **burst que escala com a arma, preparar e rebentar, posturas/auras e reações**                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-30 | `adventurer.ts`, `world-life.ts`                                                                                                                 |
| D159 | Pedido #141: as missões são **de aventureiro**, não de guilda (o "guilda" foi só um exemplo). Pedido #142: **atividades só em tempo real** (sem AP); enquanto trabalha não pode fazer mais nada (nem sair do hex, nem entrar em Rifts); pode **cancelar** quando quiser e fica com a parte proporcional ao tempo gasto                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-30 | `professions.service.ts`, `busy.ts`                                                                                                              |
| D160 | Pedido #140: **dungeons fixas no mundo** (grutas, criptas, ruínas, minas, torres) = **Rifts permanentes** (mapa ramificado até um boss, solo ou lobby; nunca fecham); **loot 1× por dia** por personagem (pode repetir sem loot); **~2 por região** (uma fácil perto da capital, uma difícil longe), tiers 1–5                                                                                                                                                                                                                                                                                                                                                                                                  | 2026-11-30 | `content/dungeons.ts`, `world-map.ts`                                                                                                            |
| D161 | Pedidos #143–#148: sem estação **Travel** no Here (viaja-se pelo World); **Guild** na barra de baixo em vez de Allies; os **Allies (amigos)** passam para o **canto superior direito**; a **guild só tem armazém depois de comprar terreno**; página da guild e **People** reorganizados; **sem rumores**                                                                                                                                                                                                                                                                                                                                                                                                       | 2026-11-30 | `HomePage.tsx`, `GameShell.tsx`, `AlliesMenu.tsx`, `guilds.service.ts`                                                                           |
| D162 | Pedido #149: a **qualidade dos materiais conta** — o item feito herda a qualidade (números + efeitos bónus), materiais melhores dão mais sucesso, os comerciantes pagam mais, receitas avançadas e upgrades altos pedem qualidade mínima (melhor também serve, mas não compensa); a interface mostra bem o que se usa; no crafting e no ferreiro usam-se também os materiais do **armazém da cidade**; **cada capital tem o seu armazém**, que se pode **aumentar a pagar** (+20 lugares, preço a dobrar, máx. 400)                                                                                                                                                                                             | 2026-11-30 | `quality.ts`, `economy.ts` (`STORAGE_RULES`)                                                                                                     |
| D163 | Pedido #150: **armaduras também se melhoram até +10**. Pedido #151: **sempre que se fala de um item, mostrar o ícone**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-11-30 | `upgradeQuote`, `ItemText.tsx`                                                                                                                   |
| D164 | Pedido #156: metas a solo — **tier 1 aceitável com mau equipamento; tier 2 fácil com bom equipamento; tier 3 muito difícil mesmo com bom equipamento** (tiers 4–5 para grupos). Os números do pedido #155 (A190) já cumprem: T1 +0 39–60 %, T2 +5…+10 70–84 %, T3 +7…+10 10–22 %                                                                                                                                                                                                                                                                                                                                                                                                                                | 2026-11-30 | `RIFT_TIER_RULES.hpByTier/powerByTier`                                                                                                           |
| D165 | Pedido #158: **para fabricar é preciso uma estação**: na capital usa-se a da cidade **a pagar por tentativa**; com a estação **em casa** (nessa capital) é **grátis**; no campo não se fabrica (a recolha continua no campo). As estações para casa **fabricam-se ou compram-se**. As melhorias do ferreiro ficam como estão (já se pagam)                                                                                                                                                                                                                                                                                                                                                                      | 2026-11-30 | `STATION_RULES`, `PROFESSION_STATIONS`                                                                                                           |
| D166 | Pedido #161: **todas as capitais têm todas as estações** (forja, bancada…), por isso fabricar numa capital funciona sempre (a pagar). Pedido #162: o People abre **num ecrã próprio**; escolhe-se a pessoa e abrem-se **todas as interações** com ela (comprar, vender, explorar; rumores e quests entram depois como novos separadores)                                                                                                                                                                                                                                                                                                                                                                        | 2026-11-30 | `PeoplePage` (`Locals.tsx`)                                                                                                                      |
| D167 | Pedido #163: **amizade com os NPCs** — quanto mais negócio, mais gostam de nós, **vendem mais e mais barato**; mostrado na interação. A página People é a **página-tipo** (retrato grande em PNG sem moldura, estilo Darkest Dungeon; tooltips nos itens; separadores do tema; Back geral; animações)                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-11-30 | `npc-friendship.ts`, `Locals.tsx`, `BackButton.tsx`                                                                                              |
| D168 | Pedido #166: **a loja geral é uma pessoa** — o lojista de cada capital, no People, com as mesmas ferramentas dos outros NPCs (retrato, separadores Buy/Sell, tooltips, amizade); o People ganha **pesquisa e filtro compacto**; o **mercado tem página própria** (`/market`)                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-11-30 | `SHOPKEEPERS`, `Locals.tsx`, `MarketPage`                                                                                                        |
| D169 | Pedido #179: **os NPCs estão na base de dados** e editam-se no Admin (nome, sítio, o que vendem, saudação, retrato por upload); recolectores do mapa continuam gerados e anónimos, e os postos à mão num hexágono substituem-nos; as caravanas também (nome, rota, stock fixo opcional)                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-12-05 | Admin → NPCs; tabela `npcs`                                                                                                                      |
| D170 | Pedido #183: **cada Rift abre um reino** com tema óbvio — monstros, regra, escalada e drops seus (Hollow, Crystal, Cult, Drowned, Heart); **qualquer reino em qualquer tier** (o tier dá a dificuldade); os jogadores escolhem o Rift pelos itens que precisam. Distribuição dos monstros aprovada (Leech → Drowned; Thornback, Brood Mother, Volatile Mite, Shard Spitter → Crystal; Void Shaman, Rift Zealot → Cult; Phase Stalker → Heart; Husk, Hound, Bulwark → Hollow)                                                                                                                                                                                                                                    | 2026-12-05 | `content/realms/<reino>/`                                                                                                                        |
| D171 | Pedido #184: o combate é desinteressante e obriga a **spammar**; quer **builds diferentes como no WoW**, cada skill **para uma ocasião**, **jogo entre os membros da equipa**. Escolhas: **papéis que nascem da build** (sem classes, caminho C); contra o spam **recarga + condições ("brilha quando") + preparar e aproveitar**, talentos para a fase 2; **aprender = Codex + treinadores** (livros raros por reino à vista no Codex, treinadores nas capitais para um conjunto inicial). Ordem: desenho (regras + catálogo) → motor → catálogo → aprender → menu de skills → ecrã de combate C7 (maquetas antes). **Tudo no jogo com ícones mais evidentes e centrados, como um jogo e não um browser game** | 2026-12-16 | `docs/SKILLS_REDESIGN.md`                                                                                                                        |
| D172 | Pedido #184 (revisão): **sem builds diretas** — sem papéis nem bónus de papel, apesar de haver skills "meio específicas"; **algumas skills sem recarga**; **equilibrar todas as skills** pela simulação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2026-12-16 | `docs/SKILLS_REDESIGN.md` §3.1, §3.5, §6, §7                                                                                                     |

## Decisões em aberto / valores provisórios (confirmar com o dono)

| #    | Assunto                                                          | Valor provisório                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Onde mudar                                                                                                                                                |
| ---- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1   | Máximo de personagens por conta                                  | **2 (decidido, D73)**; desbloquear mais espaços: forma e preço por decidir                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `.env` → `MAX_CHARACTERS_PER_ACCOUNT`                                                                                                                     |
| A2   | Nome do mundo                                                    | "The Living Realms" (slug `main`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `packages/db/src/seed.ts`, `WORLD_SLUG`                                                                                                                   |
| A3   | Regras de nome do personagem                                     | 3–20 letras; espaços, apóstrofos e hífens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `packages/game-core/src/character.ts`                                                                                                                     |
| A4   | Aparência                                                        | cor (8) + emblema (8), provisória                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | ver CHANGE_MAP → "Aparência"                                                                                                                              |
| A5   | Custo de AP por hexágono (o "X")                                 | **ver A79** (o sistema de AP existe desde o pedido #43)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `AP_RULES`                                                                                                                                                |
| A6   | Ritmo do relógio do mundo                                        | 1 tick a cada 5 s                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `.env` → `WORLD_TICK_MS`                                                                                                                                  |
| A7   | Hexágono onde nascem os personagens                              | **decidido em D75**: na capital do país escolhido                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `capitalOf`                                                                                                                                               |
| A8   | Língua da documentação técnica                                   | inglês                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | —                                                                                                                                                         |
| A9   | Alojamento                                                       | Railway (aprovado, a funcionar)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `infra/railway/*.json`                                                                                                                                    |
| A10  | Fórmulas das estatísticas                                        | HP = 20 + 2×CON; Mana = 10 + 2×INT; Defesa = armadura + mod CON; Iniciativa = mod DEX; Esquiva/Crítico = 5% + 2%×mod DEX (máx. 75%); poderes = mod do atributo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `packages/game-core/src/stats.ts` (`STAT_RULES`)                                                                                                          |
| A11  | Conteúdo inicial (armas, armaduras, habilidades, custos, danos)  | Espada de treino, arco de caça, cajado de aprendiz; túnica; escudo, gorro, perneiras, 2 acessórios para drops futuros                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `packages/game-core/src/content/*`                                                                                                                        |
| A12  | Kit inicial                                                      | arma escolhida + túnica acolchoada                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `STARTER_WEAPONS`, `STARTER_ARMOR`                                                                                                                        |
| A13  | Personagens antigos                                              | atributos 10 em tudo + espada de treino + túnica                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | migração `0002_…`                                                                                                                                         |
| A14  | "Atinge a fila da frente"                                        | = a primeira fila **ocupada** (se a da frente estiver vazia, a de trás fica exposta)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `content/abilities.ts` (M2)                                                                                                                               |
| A15  | Pontos não gastos no point-buy                                   | permitidos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `validatePointBuy`                                                                                                                                        |
| A16  | Limite de Focus acumulado                                        | por definir (M2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | —                                                                                                                                                         |
| A17  | Inimigos do Rift de teste                                        | placeholders neutros: Rift Husk, Shard Spitter, Hollow Hound, Rift Warden (boss)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `content/enemies.ts`                                                                                                                                      |
| A18  | Equilíbrio do Rift de teste (simulação, 300 combates)            | solo: espada 31%, arco 20%, cajado 46% de vitórias; grupo de 2–3: ~100%                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `content/abilities.ts`, `content/enemies.ts`                                                                                                              |
| A19  | Abandonar um Rift                                                | conta como derrota (o equipamento perde qualidade), para não se fugir à penalização                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `rifts.service.ts`                                                                                                                                        |
| A20  | Posição inicial no combate                                       | espada na fila da frente; arco e cajado na fila de trás                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `rifts.service.ts`                                                                                                                                        |
| A21  | Opções do corpo base                                             | tipo de corpo, tom de pele, penteado, cor do cabelo, cor dos olhos, cor da roupa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `CharacterAvatar`                                                                                                                                         |
| A22  | Arte                                                             | desenhada em código (SVG em camadas) como base provisória; arte profissional substitui as camadas mais tarde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | ADR-021                                                                                                                                                   |
| A23  | Meta de dificuldade a solo                                       | média: ~40–50% de vitórias; grupos de 2–3 ~100% (simulação: espada+escudo 52%, machado 32%, adagas 68%, arco 56%, cajado 60%, tomo+talismã 26%; média 49%)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | conteúdo em `game-core/src/content`                                                                                                                       |
| A24  | Armas iniciais                                                   | espada, machado, adaga, arco, cajado, tomo; mão secundária opcional: escudo, talismã ou adaga                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `STARTER_WEAPONS`, `STARTER_OFFHANDS`                                                                                                                     |
| A25  | Amigos                                                           | por personagem (adiciona-se pelo nome do personagem); pedido → aceitar/recusar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `modules/social`                                                                                                                                          |
| A26  | Lobby público                                                    | entra quem quiser até 6; o líder pode expulsar; também há lobbies privados (só por convite)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `lobbies.service.ts`                                                                                                                                      |
| A27  | Jogador desligado a meio do combate                              | o turno passa aos 60 s (sem controlo automático)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `COMBAT_RULES.turnSeconds`                                                                                                                                |
| A28  | Sair de um Rift em grupo                                         | só quem sai sofre a penalização (−25% qualidade); o grupo continua; se for o último, é derrota                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `rifts.service.ts`                                                                                                                                        |
| A29  | Atualização em tempo real no lobby/combate                       | o browser pergunta ao servidor a cada ~1,5 s (simples e robusto a esta escala; push por WebSocket fica para mais tarde)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `features/rifts/api.ts`                                                                                                                                   |
| A30  | Alcance por coluna                                               | corpo-a-corpo = primeira coluna ocupada (front → mid → back); distância/magia = qualquer coluna; Volley = coluna de trás inteira; Cleave/Rift Slam = primeira coluna ocupada inteira                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `content/abilities.ts`                                                                                                                                    |
| A31  | Posições iniciais                                                | corpo-a-corpo na front; arco, cajado e tomo na back                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `startingSlot`                                                                                                                                            |
| A32  | Habilidades de apoio (curar/proteger um aliado)                  | continuam a escolher a pessoa; só os ataques são por coluna                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `content/abilities.ts`                                                                                                                                    |
| A33  | Proteção de coluna                                               | escudo: "Shield Wall" (Block para a coluna inteira); inimigo-tanque "Rift Bulwark"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `content/*`                                                                                                                                               |
| A34  | Ritmo das animações de combate                                   | 650 ms por ação (420 ms com "reduzir movimento"); a fase dos inimigos joga-se ataque a ataque e os controlos esperam pelo fim                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `apps/web/src/features/rifts/combat-scene.ts` (`stepMs`)                                                                                                  |
| A35  | Ecrã inicial (Hub)                                               | losangos: Rifts, Mundo, Herói; menus laterais: Amigos, Lobbies, Crónica / Herói, Inventário, Online, Trocar personagem; barra de baixo: Personagem, Rifts, Home, Mundo, Amigos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `apps/web/src/features/game/HomePage.tsx`, `GameShell.tsx`                                                                                                |
| A36  | Atalhos das habilidades                                          | teclas 1–9 pela ordem da barra; Esc cancela a escolha de alvo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `apps/web/src/features/rifts/AbilityBar.tsx`                                                                                                              |
| A37  | Custo do ataque básico                                           | **decidido em D54** (por arma)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `WEAPON_RULES.basicAttackFocusCost`                                                                                                                       |
| A38  | Fórmula do Focus por ronda                                       | 3 + 1 por cada 2 de Precision acima de 5, máx. 6 (5→3, 7→4, 9→5, 11→6); limite acumulado 8 (A16)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `FOCUS_RULES`, `COMBAT_RULES.focusMax`                                                                                                                    |
| A39  | Iniciativa                                                       | d10 + Agility; empate = moeda ao ar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `COMBAT_RULES.initiativeDie`                                                                                                                              |
| A40  | Block (ação)                                                     | 5 por uso, fixo (sem escala)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `BASIC_ACTIONS.block.amount`                                                                                                                              |
| A41  | Números das armas                                                | danos base: espada 6–8, machado 5–10, adaga 8–10, lança 4–6 (atinge as 2 colunas mais próximas), maça 7–9, arco 4–6, cajado 6–8 (mágico, qualquer coluna), varinha 4–6, tomo 4–6; escala 60% primário / 40% secundário; upgrade +10% por nível (máx. +10). Machado passou a uma mão (especificação). Lança, maça e varinha só têm o ataque básico                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `content/weapons.ts`                                                                                                                                      |
| A42  | Mapa do Rift                                                     | 7 filas + boss, 5 colunas, 4 caminhos (≈ 23 salas, 8 por caminho); 1.ª fila = Combat; fila antes do boss = Campsite; Elite a partir da fila 3; 1–2 salas secretas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `DEFAULT_MAP_TEMPLATE`                                                                                                                                    |
| A43  | Itens de Loot/Secret/eventos                                     | **substituído por D55**: só são entregues se o grupo vencer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `run.ts` (`grants`), `rifts.service.ts`                                                                                                                   |
| A44  | Campsite                                                         | automático: +30% HP, +40% Mana, remove todos os debuffs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `EXPLORATION_RULES.campsite`                                                                                                                              |
| A45  | Testes de atributos                                              | d10 + atributo base ≥ dificuldade (fácil 11–12, média 13, difícil 14); procura passiva de sala secreta: melhor Precision base do grupo vs 14 ao entrar na sala vizinha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `EXPLORATION_RULES`, `content/events.ts`                                                                                                                  |
| A46  | Eventos e estados de exploração                                  | 8 eventos (porta selada, ídolo, ponte, névoa tóxica, corredor armadilhado, glifos, aventureiro caído, nascente); debuffs Shaken/Cursed/Poisoned/Exhausted, vantagens Inspired/Warded                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `content/events.ts`, `CONDITIONS`                                                                                                                         |
| A47  | Elites                                                           | os mesmos inimigos com ×1,6 HP, ×1,3 poder, +2 Precision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `ELITE_RULES`                                                                                                                                             |
| A48  | Tempo para votar sem votos                                       | sem votos: o 1.º caminho / a abordagem sem teste                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `resolveDecision`                                                                                                                                         |
| A49  | Recompensas do boss                                              | 40 de reputação + 2 drops (antes 25 + 1, a dungeon é mais longa)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `content/rifts.ts`                                                                                                                                        |
| A50  | Equilíbrio (simulação de corridas completas, 100 por build)      | média a solo 53%: espada+escudo 40%, machado+escudo 54%, lança 55%, maça 54%, adagas 32%, arco 70%, cajado 46%, varinha 60%, tomo+talismã 63%; grupos de 2–3: 100%                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `pnpm sim`                                                                                                                                                |
| A51  | Dungeon Threat                                                   | versão simples implementada (D56, A54)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | —                                                                                                                                                         |
| A52  | Custos de ataque básico (além dos definidos)                     | espada 2, lança 2, arco 2, cajado 2, varinha 1, tomo 1 (machado 3, maça 3, adaga 1 = dono); danos base: espada 13–16, machado 18–28, adaga 8–10, lança 8–11, maça 22–26, arco 8–10, cajado 11–14, varinha 4–6, tomo 4–6                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `content/weapons.ts`                                                                                                                                      |
| A53  | Quem sai a meio de um Rift                                       | também perde o loot encontrado (conta como derrota para essa pessoa)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `finish()`                                                                                                                                                |
| A54  | Threat (simples)                                                 | +1 por teste falhado num evento, +1 por votação que acaba sem decisão; −1 ao limpar uma Elite; máx. 10. Níveis do boss: 2 (+15% HP), 4 (+30% HP, +15% dano), 6 (+45% HP, +30% dano, +1 Focus). Visível no topo do mapa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `THREAT_RULES`                                                                                                                                            |
| A55  | PvP de teste                                                     | Arena por lobby (até 6 contra 6; equipa A = slots 0–5, B = 6–11); mesmas regras de combate; planos da outra equipa escondidos; sem recompensas e sem perda de qualidade; sair = a tua equipa perde se ficar vazia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `PVP_ARENA_ID`, `lobbies.service.ts`                                                                                                                      |
| A56  | Profissões e atividades                                          | 15: Fishing, Mining, Woodcutting, Herbalism, Hunting, Farming, Blacksmithing, Runesmithing, Carpentry, Leatherworking, Tailoring, Jewelcrafting, Alchemy, Cooking, Medicine; níveis 0–10; XP para subir = 40 + 30×nível; +5% de sucesso por nível (máx. 95%); +10% por nível de chance de 1 item extra; reparar = 15 + 4×nível de qualidade; melhorar arma (+1, até +5) fica −15% mais difícil por cada +                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `content/professions.ts`, `PROFESSION_RULES`                                                                                                              |
| A57  | Custo de tempo das profissões                                    | sem AP ainda: cada atividade deixa a profissão ocupada 20–40 s                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `cooldownSeconds`                                                                                                                                         |
| A58  | Materiais e consumíveis                                          | empilham (`items.quantity`); consumíveis (comida, poções, ligaduras) ainda não se usam — futuro: recuperação no Rift; runas: só a pedra em branco                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `MATERIALS`                                                                                                                                               |
| A59  | Equilíbrio (100 corridas por build)                              | média a solo 54%: espada+escudo 41%, machado+escudo 49%, lança 61%, maça 53%, adagas 32%, arco 74%, cajado 50%, varinha 60%, tomo+talismã 63%                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `pnpm sim`                                                                                                                                                |
| A60  | Equilíbrio depois do PvE estilo Slay the Spire (60 corridas)     | média a solo **80%** (era 54%): adagas e tomo+talismã 100%, varinha 98%, arco 95%, lança 80%, cajado 78%, maça 60%, machado+escudo 57%, espada+escudo 50% — o grupo age sempre primeiro; **por afinar** (inimigos mais fortes ou mais dano)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `pnpm sim`, `content/enemies.ts`                                                                                                                          |
| A61  | Alcance na linha de 4                                            | corpo a corpo = inimigo mais próximo; lança, Cleave, Rift Slam = os 2 mais próximos; distância/magia = qualquer posição; Shield Wall/Bulwark = Block para os 2 da frente; corpo a corpo começa à frente, distância/magia atrás                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `content/abilities.ts`, `startingSlot`                                                                                                                    |
| A62  | Corridas e lobbies abertos durante a mudança de formação         | fechados sem penalização (migração 0010)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `0010_one_line_formation.sql`                                                                                                                             |
| A63  | Equilíbrio com a linha de 4 (40 corridas por build)              | média a solo 47% (volta ao alvo de 40–50%; o corpo a corpo só alcança o mais próximo)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `pnpm sim`                                                                                                                                                |
| A64  | Mapa (placeholder): nomes, cores, tamanho e forma                | "Kingdom of the West/East/North", "The Riftlands"; capitais "West/East/North Capital"; azul/vermelho/verde/roxo; continente oval ~44 × 32 hexágonos (1 114 hexágonos: ~290 por país, ~300 Riftlands); capitais em (−14, 2), (12, 2), (5, −10)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `content/world-map.ts`, `REGION_COLORS` (`map-scene.ts`)                                                                                                  |
| A65  | Onde nascem os personagens                                       | **decidido em D75** (capital do país de origem); Emberhold (A75) deixou de existir                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `characters.service.ts`                                                                                                                                   |
| A66  | Sistema de AP                                                    | **decidido em D76** (máx. 120, +10 por hora real); custo por hexágono em A79                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `AP_RULES`                                                                                                                                                |
| A67  | Catálogo de efeitos bónus (pedido #37)                           | atributos +1–3; Health +5–20, Mana +4–12, Armor/Magic Resist +2–8, Initiative +1–3, Dodge +1–5%, Focus por ronda +1; Damage +3–10%, Critical chance +2–6%, Critical damage +10–25%, Damage vs bosses +5–15%; Bleed/Burn on hit 5–15%, Stun on hit 2–5%, Life steal 3–8%, Thorns 2–6. Sangrar/queimar on hit: 3 por ronda, 2 rondas; atordoar 1 ronda. Cada efeito só pode rolar em certos tipos de item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `AFFIXES`, `AFFIX_RULES`                                                                                                                                  |
| A68  | Quantos efeitos traz um drop                                     | 0: 50%, 1: 28%, 2: 13%, 3: 6%, 4: 2,5%, 5: 0,5% (drops do boss e itens encontrados no Rift; itens fabricados e o kit inicial vêm sem efeitos)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `AFFIX_RULES.dropAffixWeights`, `rollDropAffixes`                                                                                                         |
| A69  | Requisitos das armas                                             | atributo principal da arma ≥ 5 (por agora sempre cumprido); **não mudam com o upgrade** (D66). Armaduras e acessórios: sem requisitos (campo `requirements` pronto para itens que peçam mais)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `REQUIREMENT_RULES`, `ItemDef.requirements`                                                                                                               |
| A70  | Efeitos que já existem nos itens                                 | o campo `items.specials` passa a guardar os efeitos bónus de qualquer equipamento; ids desconhecidos são ignorados                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `normalizeAffixes`                                                                                                                                        |
| A71  | Peças antigas nos espaços novos                                  | Leather Leggings passam a Leather Boots (botas); acessórios → anéis; Charm of Focus → pendente (se estava equipado, volta ao inventário); a receita de Leatherworking faz botas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `content/items.ts`, migração 0011                                                                                                                         |
| A72  | Habilidades por arma                                             | **Não alterado:** as armas dão 1–4 habilidades (espada 3, adaga 4, lança 1…), não 2. Falta decidir se se corta para 2 por arma e quais                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `content/items.ts` (`abilities`)                                                                                                                          |
| A73  | Livros de skills                                                 | Ainda não existem livros nem skills de livro: a biblioteca aparece vazia. As skills já aprendidas (se houver) ficaram preparadas nos primeiros 8 espaços                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `content/abilities.ts`, `character_skills`                                                                                                                |
| A74  | Loadout dentro do Rift                                           | Não se pode mudar as skills preparadas durante um Rift (como o equipamento)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `sheet.service.ts` (`assertNotInRift`)                                                                                                                    |
| A75  | Cidade inicial (hex 0,0)                                         | **substituído (pedido #43)**: começa-se na capital do país; (0,0) é agora Riftlands                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `content/locations.ts`                                                                                                                                    |
| A76  | Hexes sem nome                                                   | "Open wilds": Rifts, Workshop e Leave; imagem genérica de campo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `content/locations.ts`, `LocationScene.tsx`                                                                                                               |
| A77  | Imagens dos locais                                               | desenhos SVG provisórios feitos em código (cidade, campo); trocar por ilustrações reais                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `apps/web/src/features/game/LocationScene.tsx`                                                                                                            |
| A78  | Chat do hex                                                      | 200 caracteres por mensagem; últimas 50 mensagens guardadas 24 h (Redis); 5 seguidas e depois 1 por segundo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `CHAT_MAX_LENGTH`, `CHAT_HISTORY` (`protocol.ts`), `gateway.ts`, `connection.ts`                                                                          |
| A79  | Custo de viajar                                                  | **1 AP por hexágono** (pedido #50)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `AP_RULES.moveCostPerHex`                                                                                                                                 |
| A80  | Entradas de Rift                                                 | 14 nas Riftlands, a ≥ 4 hexágonos umas das outras; o centro tem sempre uma (tier 5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `RIFT_SITE_COUNT`, `placeRifts`                                                                                                                           |
| A81  | Dificuldade por tier                                             | por tier acima de 1: +25 % de vida e +15 % de dano dos inimigos, +1 de Threat inicial, +50 % de reputação; nomes Fringe/Shallow/Deep/Abyssal/Heart Rift                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `RIFT_TIER_RULES`                                                                                                                                         |
| A82  | Onde se fazem profissões                                         | recolha: pesca = rio; mineração = montanha; lenhador = floresta; ervas e caça = floresta ou planície; agricultura = planície. Ofícios (ferreiro, etc.) em qualquer lado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `GATHERING_TERRAIN`                                                                                                                                       |
| A83  | Terreno (geração)                                                | montanhas, florestas e planícies por ruído; 1 rio por região, da montanha mais alta até ao mar; arte provisória                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `world-map.ts`                                                                                                                                            |
| A84  | Personagens antigos                                              | passam a ser do Reino do Oeste e vão para a capital do Oeste (migração 0013)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `0013_nations_ap_world_boss.sql`                                                                                                                          |
| A85  | World boss, época 1                                              | "The Hollow Colossus" (tema "The Hollow"); **5 000 000 de vida**; armadura/resistência 30, dano ×3; muda de hexágono a cada 3 horas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `WORLD_BOSS_SEASONS`, `hollow_colossus`                                                                                                                   |
| A86  | Tentativas no world boss                                         | 1 luta por personagem por dia (UTC); luta até a party cair; solo ou em lobby (todos no hexágono do boss)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `WORLD_BOSS_RULES`                                                                                                                                        |
| A87  | Recompensas do world boss                                        | **decidido em D87**; valores em A93                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `WORLD_BOSS_SEASONS`                                                                                                                                      |
| A88  | Kit inicial e pontos                                             | sem escudo/offhand na criação; os 12 pontos ficam todos por gastar na ficha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `STARTER_KITS`                                                                                                                                            |
| A89  | Fireball (nível 1)                                               | 1 Focus + 4 Mana; 5–7 de dano mágico e Burn 2 por 2 rondas; qualquer posição                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `abilities.ts` (`fireball`)                                                                                                                               |
| A90  | Agilidade sem Dodge                                              | a Agilidade passa a dar só Iniciativa (e testes); o efeito bónus "Dodge" deixou de existir                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `stats.ts`, `affixes.ts`                                                                                                                                  |
| A91  | Equilíbrio sem Dodge                                             | **resolvido no pedido #44** (ver A92)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `pnpm sim`                                                                                                                                                |
| A92  | Equilíbrio após o pedido #44 (150–200 corridas por build)        | média a solo **51 %** (alvo 40–50 %): espada+escudo 39 %, machado+escudo 25 %, lança 51 %, maça 40 %, adagas 80 %, arco 66 %, cajado 30 %, varinha 61 %, tomo+talismã 73 %. Mudanças: sala do boss = Warden à frente + Spitter (o corpo a corpo alcança o boss), Warden 130 de vida, armadura 10, dano ×1.2; Husk 30 de vida e dano ×1.15; Spitter 20 de vida e dano ×1.15; Hound dano ×1.1; elites ×1.75 vida e ×1.4 dano. Adagas e tomo continuam fortes, machado e cajado fracos (seria ajuste das armas)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `enemies.ts`, `rifts.ts`                                                                                                                                  |
| A93  | Recompensa e fim da época 1                                      | fim a 2027-03-01 (ou quando o boss morre); cada membro da party com mais dano recebe 1 000 de reputação e o pendente "Heart of the Hollow" (+2 a todos os atributos)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `WORLD_BOSS_SEASONS`, `hollow_heart`                                                                                                                      |
| A94  | Dodge e Agilidade                                                | +1 de Dodge por cada 2 de Agilidade na ação Dodge (5 + 2 com Agilidade 5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `BASIC_ACTIONS.block`                                                                                                                                     |
| A95  | Inimigos novos (números)                                         | Rift Leech (dreno), Thornback (Espinhos 3), Void Shaman (Força +3 e cura aos aliados), Brood Mother (invoca Volatile Mites), Volatile Mite (rastilho: explode 8 a todos 2 rondas depois), Phase Stalker (Intangível em rondas alternadas), Rift Zealot (Ritual: +2 de Força por ronda)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `enemies.ts`, `abilities.ts`                                                                                                                              |
| A96  | Ícones                                                           | desenhados em código (SVG); número em baixo à direita = valor, em cima = rondas restantes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `EffectIcon.tsx`                                                                                                                                          |
| A97  | Armas novas (números e poderes)                                  | Espadão 2M 12–16 a 2 inimigos (Executioner ×2 vs Marked); Machado grande 2M 26–34 (Rampage: Bleed 4); Machado de mão 1M, qualquer mão, 14–17 (Throw Axe a qualquer inimigo); Martelo 1M 21–25 (Concuss: atordoa); Martelo grande 2M 24–30 (Earthshaker: 2 inimigos + Weakened); Morning Star 1M 10–13 + Bleed (Flail Spin); Lança 2M 14–17, alcança os 2 mais próximos (Charge: Marked); Besta 2M 12–15 à distância (Piercing Bolt ×2 vs Dodge). Encontram-se nos Rifts (boss e salas de saque). Simulação: entre 43 % e 63 % a solo, média geral 53 %                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `weapons.ts`, `rifts.ts`                                                                                                                                  |
| A98  | Atributos de cada arma (pedido #46)                              | Só um: Força = machado grande; Agilidade = adaga; Precisão = besta; Resistência = maça; Intelecto = varinha; Vontade = cetro. Pares: For+Agi espada; For+Pre lança curta (spear); For+Res machado; For+Int espadão; For+Von morning star; Agi+Pre arco; Agi+Res machado de mão; Agi+Int chakram; Agi+Von foice; Pre+Res lança de cavaleiro; Pre+Int tomo; Pre+Von funda; Res+Int martelo grande; Res+Von martelo; Int+Von cajado. Os poderes que deixaram as armas (Rend, Volley, Puncture, Shadowstep, Arcane Bolt, Mend) continuam a existir como skills                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `weapons.ts`, `items.ts`                                                                                                                                  |
| A99  | Equilíbrio das 21 armas (150 corridas)                           | média a solo 55 %; de 37 % (morning star+escudo) a 77 % (duas adagas); adagas, lança de cavaleiro e besta ainda fortes (~70–77 %)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `pnpm sim`                                                                                                                                                |
| A100 | Skills (números e requisitos)                                    | 34 skills (6 livres, 28 com requisitos de 6 a 9 em atributos de BASE; 5 pedem dois atributos); ver lista em `content/skills.ts`. Aprendem-se lendo livros ("Book: …") que caem no boss (peso 0,5 cada) e nas salas secretas (peso 1 cada); ler = duplo clique na mochila; fica logo preparada se houver espaço                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `skills.ts`, `rifts.ts`                                                                                                                                   |
| A101 | Estado e efeito novos                                            | Regeneration (cura no início de cada ronda); Purify/First Aid removem estados maus (Bleed, Burn, Marked, Weakened, Stunned)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `engine.ts`                                                                                                                                               |
| A102 | Reputação por vitória no mesmo Rift                              | 1.ª vez 100 %, 2.ª 50 %, 3.ª 25 %, a partir da 4.ª 0 % (conta por entrada de Rift, ex. `rift_3_8`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `REPUTATION_RULES.riftClearFactors`                                                                                                                       |
| A103 | Bónus de reputação do equipamento                                | +3 % por cada efeito bónus (raridade) e +2 % por nível de upgrade de cada peça equipada; máximo +100 %                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `REPUTATION_RULES`                                                                                                                                        |
| A104 | Ouro dos Rifts                                                   | vitória 25–40, sala de saque 5–12, sala secreta 12–25 (cada um ×1 + 0,5 por tier acima de 1)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `RIFT_GOLD_RULES`                                                                                                                                         |
| A105 | Raridade por tier (pesos 0…5 efeitos)                            | tier 1: 85/13/1,7/0,25/0,05/0; tier 3: 55/30/11/3/0,8/0,2; tier 5: 25/30/25/13/5/2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `AFFIX_RULES.dropAffixWeightsByTier`                                                                                                                      |
| A106 | Mochila e armazém                                                | 20 espaços (uma pilha = 1); o armazém é do personagem e usa-se em qualquer capital; saque que não cabe vai para o armazém                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `INVENTORY_RULES`, `giveItem`                                                                                                                             |
| A107 | Loja geral                                                       | poções 15, ligadura 5, Blessing Scroll 150, armas básicas 35–40, armaduras básicas 25–35; compra só equipamento usado (base 8–12 + 15 por efeito + 10 por upgrade, × qualidade); nunca materiais                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `SHOP_STOCK`, `npcSellPrice`                                                                                                                              |
| A108 | Ferreiro                                                         | +1 50 g 90 %, +2 100 g 80 %, +3 200 g 70 %, +4 350 g 60 % + 1 material, +5 500 g 50 % + 2, +6 750 g 40 % + 3, +7 1000 g 30 % + 4, +8 1500 g 20 % + 5, +9 2000 g 15 % + 6, +10 3000 g 10 % + 8; só armas; famílias: lâminas, machados, contundentes, hastes, à distância, arcanas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `UPGRADE_STEPS`                                                                                                                                           |
| A109 | AP                                                               | viajar 1 AP por hexágono (era 2); entrar num Rift 2 AP (a solo e em lobby, por cada membro)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `AP_RULES`                                                                                                                                                |
| A110 | Níveis de skill                                                  | máx. 5; +10 % por nível acima do 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `SKILL_RULES`                                                                                                                                             |
| A111 | Profissões antigas fora da lista                                 | Farming passou para Herbalism (grão e linho) e Medicine para Tailoring (ligaduras); níveis 0–2 → Novice, 3–5 → Apprentice, 6–8 → Journeyman, 9–10 → Expert                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `RENAMED_PROFESSIONS`, migração 0016                                                                                                                      |
| A112 | Mastery                                                          | pontos para subir: 100, 250, 600, 1400, 3000; queda por complexidade 100 % / 50 % / 15 % / 0; +10 % de sucesso por rank acima do pedido; +15 % de item extra por rank                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `MASTERY_RULES`                                                                                                                                           |
| A113 | Ferramentas iniciais                                             | todas as personagens recebem cana, machado, picareta e faca (novas ao criar; existentes na migração); loja vende-as a 20 g; Herbalism não pede ferramenta; ferramentas não gastam durabilidade (ainda)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `STARTER_TOOLS`, `SHOP_STOCK`                                                                                                                             |
| A114 | Ferramentas finas                                                | tier 2: +5 % de sucesso; pedem Apprentice para usar; feitas por Crafters (Apprentice)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `TOOLS`, `TOOL_RULES`                                                                                                                                     |
| A115 | Atributos BASE (§21)                                             | +1 % por ponto ponderado acima de 5, máx. 8 %; pesos por profissão (ex. Mining: Might 0,5 + Endurance 0,5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `PROFESSION_ATTRIBUTE_RULES`, `ProfessionDef.attributes`                                                                                                  |
| A116 | Receitas e Scribing                                              | receitas desbloqueiam só por rank nesta fase; Scribing faz pergaminho, tinta e pergaminhos em branco (copiar livros fica para a fase 6); acima de Expert faltam receitas mais complexas (fases 2–3)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `content/professions.ts`                                                                                                                                  |
| A117 | AP das profissões                                                | recolher 2 AP por tentativa; criar sem AP, 20 s de espera por defeito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `AP_RULES.gatherCost`, `cooldownSeconds`                                                                                                                  |
| A118 | Nós de recursos                                                  | um por hexágono e profissão de recolha; 12 / 20 / 30 cargas (pobre / normal / rico; 25 % pobres, 20 % ricos); 5 cargas por hora; só o sucesso gasta uma carga; partilhados por todos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `RESOURCE_NODE_RULES`                                                                                                                                     |
| A119 | Qualidade dos materiais                                          | Poor, Common, Fine, Superior, Exceptional; rolagem 0–99 + 8 por rank ± 12 pela riqueza; limites 20/70/92/110; gasta-se primeiro o pior; materiais antigos ficam Common                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `GRADE_RULES`, `rollGrade`                                                                                                                                |
| A120 | Níveis de skill                                                  | 1–10: +10 % por nível (10 = ×1,9); M1–M10: +8 % por nível (M10 = ×2,7); P: +30 % (×3); estados (não Stun) +1 ronda em M1 e +1 em P; Mark/Weaken 25 % no nível 1, máx. +100 % / −75 %; números com uma casa decimal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `SKILL_RULES`, `COMBAT_RULES`                                                                                                                             |
| A121 | Rifts diários                                                    | mudam à meia-noite UTC; 30 por dia: 12 × T1, 8 × T2, 5 × T3, 3 × T4, 2 × T5; T1–T2 também nas nações; T4 a partir de 40 % de profundidade e T5 de 65 %; 3 hexágonos de distância entre Rifts e das capitais; uma corrida já começada continua depois da meia-noite                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `RIFT_LAYOUT_RULES`                                                                                                                                       |
| A122 | Trabalhos                                                        | até 50 tentativas; em AP: recolher 2 AP e criar 1 AP por tentativa; em tempo real: recolher 10 min por tentativa, criar o tempo da receita (20 s); um trabalho de cada vez e enquanto corre não se pratica mais nada; materiais e cargas do nó tirados no início (as cargas das tentativas falhadas voltam)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `JOB_RULES`                                                                                                                                               |
| A123 | Guildas                                                          | fundar 500 ouro; terreno 2000 ouro do banco (hexágono onde o líder está; não capital, não rio, a ≥ 3 das capitais; um por guilda); armazém 40 espaços, usado em capitais ou no terreno; qualquer membro guarda e tira; reputação = a reputação dos membros num Rift vencido com ≥ 2 membros; 12 ícones e 10 cores; líder sai → passa ao membro mais antigo; último sai → guilda acaba                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `GUILD_RULES`                                                                                                                                             |
| A124 | Tamanho dos Rifts                                                | 10, 13, 15, 18, 20 salas por percurso (tier 1–5, boss incluído); fogueiras por percurso: 3, 3, 2, 2, 1 (a de antes do boss conta); pesos de fogueira muito baixos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `RIFT_SIZE_RULES`                                                                                                                                         |
| A125 | Grelhas                                                          | mochila 5 × 4; armazém 80 (10 colunas); dividir = Shift ao largar (escolhe-se a quantidade); ordenar: tipo (armas, mãos secundárias, armaduras, acessórios, ferramentas, consumíveis, materiais), depois mais efeitos, mais upgrade, nome, qualidade                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `compareItemsForSort`                                                                                                                                     |
| A126 | Itens com nome                                                   | 47 itens (10 espadas, 1 por cada outra arma, 2 mãos secundárias, 9 armaduras, 6 acessórios); efeitos fixos × multiplicador do upgrade (arredondado para baixo); caem raramente no boss (peso 0,12 cada) e um pouco mais nas salas secretas (0,3); Dragon Heavy Armor: Armor +5, Agility −3, 25 % de pegar fogo a quem bate corpo a corpo; armaduras: Light (pouca armadura, mais resistência mágica), Medium, Heavy (muita armadura, −1 Agility no peito, pede Endurance)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `NAMED_ITEMS`, `ITEMS`                                                                                                                                    |
| A127 | Mercado                                                          | só nas capitais (ainda não há aldeias); sem taxa; o vendedor recebe o ouro mesmo offline; tirar de volta só na cidade onde está à venda; uma pilha vende-se inteira                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `MARKET_RULES`                                                                                                                                            |
| A128 | Falha da leitura                                                 | 96 % para o nível 2, −4 por nível, mínimo 20 % (10 = 64 %, M1 = 60 %, P = 20 %); falhar gasta os livros                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `SKILL_RULES.readChance*`                                                                                                                                 |
| A129 | Bónus do equipamento (pedido #67)                                | valores T1–T5 de `AFFIXES` (`tiers`); 10 % de chance de um tier acima; duas armas de 1 mão: +40 % de dano do ataque básico; Chill = −1 Focus por ronda, Blind = 25 % de falhar, Impale = 30 % do golpe, 3 rondas; "Casting speed" = chance de devolver 1 Focus (não há cooldowns); "Onslaught" = Strength ao matar (no PvE não há iniciativa); "+níveis de skill" só para todas as skills; Focus por ronda só a partir de T4                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `AFFIX_RULES`, `DUAL_WIELD_RULES`, `AFFIXES`                                                                                                              |
| A130 | Deitar itens fora (pedido #68)                                   | o item desaparece de vez (não fica no chão do hexágono); só da mochila (equipados: tirar primeiro; armazém: não); uma pilha cai inteira, ou escolhe-se a quantidade na confirmação; funciona em qualquer lado, também dentro de um Rift                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `dropItem` (`sheet.service.ts`), `DropDialog`                                                                                                             |
| A131 | Portas por sala (pedido #69)                                     | no máximo **3** (esquerda, meio, direita); se uma sala tiver mais saídas, ficam as duas de fora e a do meio; uma passagem secreta encontrada aparece por cima; a porta do boss e as secretas encontradas são as únicas com nome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `MAX_DOORS`, `availableRooms`, `toMapDto`                                                                                                                 |
| A132 | Revelação da sala de combate (pedido #69)                        | faixa "Ambush!" / "A terrible foe!" (elite) / "The lair of the beast" (boss) durante ~2 s no início da luta; salas sem luta revelam-se pela janela da sala (título)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `RoomReveal` (`CombatPage.tsx`)                                                                                                                           |
| A133 | Navegação (pedido #69)                                           | 5 entradas: Character · World · Here (o hexágono onde estás; cidade, Rifts e world boss contam como "Here") · Crafts (profissões) · Allies (Amigos + Guilda em separadores)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `GameShell.tsx` (`BottomNav`), `AlliesTabs.tsx`                                                                                                           |
| A134 | Guia "próximo passo" (pedido #69)                                | aparece no hexágono até à primeira reputação: gastar pontos de atributo → encontrar um Rift → entrar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `NextStep` (`HomePage.tsx`)                                                                                                                               |
| A135 | Campeões (pedido #71)                                            | chance por inimigo normal 10/20/30/40/50 % (tiers 1–5); 1/1/2/2/3 afixos; elites sempre Campeões a partir do tier 2; bosses e mini-bosses nunca; 10 afixos: Vampiric (40 % roubo de vida), Armored (+25 armadura/resistência), Enraged (Strength 3), Thorned (4), Regenerating (8 %/ronda), Swift (+1 Focus), Giant (+60 % vida), Mirrored (35 % refletir corpo a corpo), Venomous (Bleed 60 %), Unyielding (50 % ignorar estados)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `CHAMPION_RULES`, `CHAMPION_AFFIXES`                                                                                                                      |
| A136 | Temas e inimigos (pedido #71)                                    | 5 temas: Hollow Breach e Crystal Nest (tier 1+), Crimson Cult (2+), Drowned Depths (3+), Rift Heart (4+); 23 inimigos novos com 4 mini-bosses e 4 bosses novos (o Warden ganhou fases); números provisórios afinados com `SIM=themes pnpm sim`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `RIFT_THEMES`, `ENEMIES`                                                                                                                                  |
| A137 | Escala por tier (pedido #71)                                     | +45 % vida e +25 % dano por tier acima do 1 (era +25 % / +15 %)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `RIFT_TIER_RULES`                                                                                                                                         |
| A138 | Herói base (pedido #72)                                          | todos os jogadores usam o mesmo herói até haver arte de caras/cabelos e de armaduras; o editor de aparência saiu da criação (os dados ficam guardados); espada da arte para espadas, as outras armas ainda são desenhos SVG na mão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `CharacterAvatar.tsx`, `CharacterCreatePage.tsx`                                                                                                          |
| A139 | Ícones por peso de armadura (pedido #75)                         | capacetes: leve 5/4, média 2/3, pesada 1/6/7; botas: leve 1/3, média 2/4/5, pesada 6/7 (números = ordem na folha)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `BY_WEIGHT` (`ItemIcon.tsx`)                                                                                                                              |
| A140 | Brilho e faíscas das armas (pedido #76)                          | a partir de +3; faíscas ~3/s (+3) a ~22/s (+10); cor +3–5 dourado, +6–8 azul-aço, +9–10 vermelho                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `UPGRADE_GLOW`, `upgradeColor` (`combat-scene.ts`)                                                                                                        |
| A141 | Raridade dos materiais pelo grau (pedido #78)                    | Poor → Common, Common → Uncommon, Fine → Rare, Superior → Epic, Exceptional → Legendary                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `GRADE_RARITY` (`gathering.ts`)                                                                                                                           |
| A142 | Cor do fundo dos skills pelo nível (pedido #80)                  | 1–3 Common, 4–6 Uncommon, 7–10 Rare, M1–M5 Epic, M6–M10 Legendary, P Mythic                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `SKILL_LEVEL_RARITY` (`skills.ts`)                                                                                                                        |
| A143 | Tabelas de drops da recolha (pedido #81)                         | uma tentativa: primeiro o sucesso (chance de antes, +10 %/rank, ferramenta, atributos), depois UM drop por peso. Mining: Iron Ore 1–2 (peso 90), Rough Gem 1 (peso 10 +5/rank, desde Apprentice, só em depósito). Herbalism: Herb 40, Grain 35, Flax 25. Hunting: Hide + Meat. Fishing: Raw Fish. Woodcutting: Log. "Search for gems" e as 3 recolhas de Herbalism juntaram-se numa ação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `PROFESSIONS` (`drops`), `dropChances`                                                                                                                    |
| A144 | Hotzones diárias (pedido #82)                                    | depósitos fixos em 20 % dos hexes de cada profissão; cada dia (UTC) uma região em alta por profissão, cada região tem o seu dia em cada ciclo de 4: +10 % sucesso, +1 riqueza no grau, drops de depósito ×3; filão do dia (um hex de depósito nessa região): +10 % sucesso e drops de depósito ×2 a mais; rumor dá um hex a ≤ 3 do filão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `HOTZONE_RULES` (`gathering.ts`)                                                                                                                          |
| A145 | Vida entre Rifts (pedido #85)                                    | regenera 10 % da vida máxima por hora real (cheia em 10 h); morrer deixa a 0 e é preciso ≥ 1 para entrar numa Rift; Healing Draught +40 %, Hearty Stew +25 %, Grilled Fish +15 %, Bandage +10 % (usados na mochila, fora de Rifts); world boss e PvP também usam e guardam a vida (pedido #86)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `HEALTH_RULES` (`health.ts`), `heal` nos itens consumíveis                                                                                                |
| A146 | Som (pedido #87)                                                 | ligado por defeito com botão de som no header (os browsers só tocam depois do 1.º clique); música 50 %, efeitos 80 %; sons e música sintetizados (provisórios até haver ficheiros reais)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `DEFAULT_AUDIO` (`lib/audio/engine.ts`), receitas em `sfx.ts`/`ambience.ts`                                                                               |
| A147 | Fogueiras nas Rifts (pedido #90)                                 | nunca garantidas (já não há fogueira fixa antes do boss); no máximo 1 por caminho em todos os tiers; pesos `safe 0,55 / explore 0,18 / mixed 0,22` (× 10 ÷ comprimento) → ~1 em 3 mapas tem uma, ~13 % dos caminhos passam por ela; cura 30 % HP / 40 % Mana (sem mudança)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `CAMPSITE_WEIGHTS`, `RIFT_SIZE_RULES` (`content/rifts.ts`)                                                                                                |
| A148 | Metas e dificuldade por tier (pedidos #94, D139)                 | inimigos no tier 1: vida ×0,65 e força ×0,56 (`baseHp`/`basePower`; era 0,75 antes da escalada do pedido #95); por tier: +15 % vida e +8 % força (`hpPerTier`/`powerPerTier`); resultado a solo (sim, com escalada): tier 1 ≈ 53 % (todas as armas 42–63 %), tier 2 ≈ 11 %, tier 3 ≈ 0 %; grupos de 3 ganham o tier 3 e 65–77 % do tier 5                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `RIFT_TIER_RULES` (`content/rifts.ts`)                                                                                                                    |
| A149 | Orçamento dos poderes (pedido #94)                               | 1 Focus = 8 de valor, 1 Mana = 1,6; dano × alvos (1 / coluna 1,3 / todos perto 1,8 / todos 2,3) × alcance (1 / 2 colunas 1,3 / qualquer 1,2); bloqueio 1,6 e cura 2 por ponto; estados com valor próprio; tolerância ±25 %; fator por poder 0,4–1,6 dado pela simulação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `BUDGET_RULES` (`balance.ts`), `ABILITY_POWER`/`POWER_LIMITS` (`content/ability-power.ts`)                                                                |
| A150 | Escalada dos monstros (pedido #95) ✅ D141                       | cada ronda anterior em que o inimigo já usou o mesmo ataque soma **+20 % de dano** a esse ataque, até **5 vezes (+100 %)**; conta uma vez por ronda; só dano (não cura/bloqueio/estados); vale para todos os inimigos, bosses incluídos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `COMBAT_RULES.enemyEscalation` (`combat/state.ts`)                                                                                                        |
| A151 | Loot de grupo (pedido #95) ✅ D141                               | só com **2+ jogadores** ainda no grupo; só os **drops do boss** vão a sorteio (o grupo recebe os mesmos itens que antes, todos num monte: 2 por jogador); itens achados pelo caminho continuam de quem os achou; **60 s** para escolher, sem resposta = Pass; Need ganha a Greed, maior dado 1–100 ganha, empate volta a rolar; Need sem restrições (qualquer um pode); item que todos passam **perde-se**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `LOOT_ROLL_RULES` (`rift/loot-roll.ts`)                                                                                                                   |
| A152 | Posições dos poderes (pedido #97, C2)                            | a posição conta só os heróis de pé (sozinho estás sempre à frente); corpo a corpo de alcance 1 só das 2 primeiras posições, com alcance (lança, montante…) das 3 primeiras; à distância e magia de qualquer lado mas **−35 % de dano da posição da frente**; apoio/estados de qualquer lado; só para heróis (os inimigos ainda não têm restrição); bosses não se mexem                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `positionRule`, `POSITION_RULES` (`content/abilities.ts`), `positionCheck`/`rankOf` (`engine.ts`)                                                         |
| A153 | Void Essence nas melhorias (pedido #97, D140)                    | +8: 1, +9: 2, +10: 3 (além do material da família)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `VOID_ESSENCE_STEPS` (`content/economy.ts`)                                                                                                               |
| A154 | Drops temáticos (pedido #97, D140)                               | cada tema: materiais de família (Hollow: Axe Iron + Sinew String; Crystal: Heavy Core; Cult: Blade Shard; Drowned: Polearm Haft; Heart: Arcane Focus) + 1 material novo (Bone Dust, Rift Crystal, Blood Ink, Abyssal Pearl, Void Essence). Monstro que morre: 10 % normal, 35 % elite, garantido mini-boss/boss, para cada jogador; material do tema peso 2, de família peso 1; nada de invocados. Salas de Loot/boss: família do tema ×2, as outras ×0,25 (continuam possíveis a solo), material do tema peso 2. Ficam só com vitória                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `THEME_DROP_RULES`, `monsterDropTable` (`content/rifts.ts`), `RiftTheme.materials` (`themes.ts`), `rollMonsterDrops` (`rift/run.ts`)                      |
| A155 | Receitas dos materiais novos (pedido #97)                        | Joalharia: Rift Crystal + Iron Ingot → Ring of Vigor (rank 1); Abyssal Pearl + Leather → Charm of Focus (rank 2). Alquimia: Herb + Bone Dust → 2 Healing Draughts (rank 1). Escrita: Parchment + Blood Ink → 3 Blank Scrolls (rank 2). Void Essence: melhorias +8…+10 (A153)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `content/professions.ts`                                                                                                                                  |
| A156 | Estados com regras próprias (pedido #97, C4)                     | Bleed acumula e dobra quando a unidade muda de posição; Burn tira o Dodge e passa metade a um vizinho (se ≥ 2); Poison acumula e corta as curas a metade; Chill acumula, a 3 congela (perde a ronda), golpe físico parte o gelo (×2); Shock: o próximo golpe salta para um vizinho (metade); Mark: próximo golpe é crítico garantido e gasta-se; Vulnerable +50 % (ou o valor); Stun → 1 ronda Steadfast (sem novo Stun); Guard: um aliado leva os golpes por outro; Riposte devolve dano a cada golpe corpo a corpo. Conteúdo: Venom Strike → Poison, Frost Nova → Chill, Lightning Bolt → Shock, Hex → Vulnerable, Guardian → Guard num aliado, Brace → Riposte, Cursed → Vulnerable 25 %, Poisoned → Poison                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `COMBAT_RULES` (`freezeAtChill`, `shatterMultiplier`, `poisonHealFactor`, `vulnerablePct`, `shockJumpFactor`), `engine.ts`, `STATUS_DESCRIPTIONS`         |
| A157 | Poderes com movimento (pedido #97, C2)                           | Skewer (lança): atinge da 2.ª à última posição e puxa 1 para a frente; Charge (lança de cavalaria): o herói avança 1 e empurra o alvo 1 para trás; Stagger (maça): empurra 1; Rushing Charge (skill): avança 1; Evasive Roll (skill): recua 1; inimigos: Shield Bash (Rift Bulwark) empurra 1, Undertow (Tide Lurker) puxa 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `content/abilities.ts`, `skills/*/skill.ts`                                                                                                               |
| A158 | Quanto menos dano fazem as armas de Precision (pedido #98, D142) | Precision como atributo principal (arco, besta, lança de cavalaria, funda): **−10 %** de valor por Focus; como segundo atributo (lança, tomo): **−5 %** (D146; antes −20 % / −10 %); só poderes das armas (não skills); o fator de afinação destas fica ≤ 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `PRECISION_WEAPON_RULES` (`balance.ts`)                                                                                                                   |
| A159 | Tipos de dano e fraquezas (pedido #99, C3)                       | físico = corte / perfuração / impacto; magia = fogo / gelo / raio / sagrado / sombra; fraqueza ×1,5, resistência ×0,5 (só contra inimigos). Armas: espadas, machados, foices = corte; adagas, lanças, arcos, bestas = perfuração; maças, martelos, maças-estrela, fundas = impacto; cajado = fogo; varinha = raio; cetro = sagrado; tomo = sombra; chakram = gelo (pedido #102; o tipo está em `weapons/<tipo>/weapon.ts`, os poderes herdam). Famílias: Hollow fraco a impacto/sagrado, resiste perfuração/sombra; Beast fraco a perfuração/fogo, resiste gelo; Construct fraco a impacto/raio, resiste corte/fogo, imune a Bleed/Poison (cada tipo de dano só é mau num dos temas do tier 1); Brood fraco a fogo/gelo, resiste impacto; Humanoid fraco a corte, resiste fogo; Void fraco a sagrado/raio, resiste impacto, imune a Blind                                                                                                                                                                                                                                                                                                                                                         | `content/elements.ts` (`ELEMENT_RULES`, `ABILITY_ELEMENTS`, `FAMILY_ELEMENTS`)                                                                            |
| A160 | Tempo para dar claim no loot de grupo (pedido #99, D144)         | 60 s + 5 s por item acima de 6, no máximo 180 s                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `LOOT_ROLL_RULES.perExtraItem/maxSeconds`, `lootRollSeconds`                                                                                              |
| A161 | Armaduras com resistência (pedido #100)                          | 3 armaduras de corpo por classe (leve, média, pesada) que resistem a corte / perfuração / impacto: **−25 %** do dano desse tipo e **1 de armadura a menos** que a da classe sem resistência (Cloth Robe, Padded Tunic, Plate Cuirass); caem como o resto das armaduras (peso 1 nas tabelas do boss); os ataques dos inimigos têm tipo de dano                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `ARMOR_RESIST_RULES` (`content/elements.ts`), `ItemDef.resists` e as 9 armaduras (`content/items.ts`), `armorLoot` (`content/rifts.ts`)                   |
| A162 | Armaduras por classe e slot (pedido #102)                        | Leve: corpo 3 arm./6 res. mágica, cabeça e pés 2/2; Média: corpo 6/2, cabeça e pés 4/1; Pesada: corpo 11/1 (Agilidade −1, Endurance 7), cabeça e pés 7/0 (Endurance 6); a versão que resiste a um tipo tem 1 de armadura a menos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `ARMOR_STATS`, `armorOf`, `HEAVY_BODY`/`HEAVY_PIECE` (`content/items.ts`)                                                                                 |
| A163 | Curandeiro nas capitais (pedido #102)                            | cura toda a vida por **0,6 ouro por cada 1 % de vida em falta** (mínimo 2): mais caro por HP do que a Healing Draught do alquimista (40 % por 15 ouro), para as poções valerem a pena                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `HEALER_RULES`, `healerPrice` (`game-core/src/health.ts`)                                                                                                 |
| A164 | Poderes únicos e bónus de nível (pedido #104)                    | 9 skills novas: Hookshot, Shatterpoint, Wildfire, Glacial Spike, Riposte Stance, Oathkeeper, Plague Cloud, Shadow Bolt, Shield Rush; cada uma com **2 bónus de nível** (M1 e P) que acrescentam um efeito (ex.: Hookshot M1 Bleed 2, P Mark); números pelo orçamento (`normalize-abilities.ts`); os bónus não entram no orçamento (são a recompensa de subir a skill)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `skills/<id>/skill.ts` (`perks`), `effectsAtLevel` (`skills.ts`)                                                                                          |
| A165 | C7 — ecrã de combate (pedido #104)                               | intenções em cartões (dano por golpe grande, ×golpes, cor por tipo de ação, alvo só com 2+ heróis de pé; no telemóvel ícone por cima do número); "⚔ Incoming lo–hi · Dodge N" junto à vida (antes da armadura); no telemóvel o campo tem no máximo 100vw de altura e os bonecos são maiores (`width/540`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `UnitChips.tsx`, `CombatPage.tsx` (`incoming`), `combat.css` (bloco C7), `combat-layout.ts`                                                               |
| A166 | Artesãos NPC (pedido #106)                                       | um por profissão de crafting em cada capital, começam Apprentice ou Journeyman, **teto Expert**; chance = a de um jogador do mesmo rank **−10 %** (sem atributos nem ferramentas), **sem rendimento extra**; preço 5 + 5 × complexidade² ouro (+ os materiais); tempo 10 × complexidade² minutos; 3 encomendas ao mesmo tempo **por jogador** com cada NPC (pedido #107: sem fila partilhada); aprendem metade da mestria de um jogador por encomenda; sem reparações; levanta-se na capital onde se encomendou                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `NPC_CRAFT_RULES`, `NPC_ARTISANS` (`game-core/src/npc-artisans.ts`)                                                                                       |
| A167 | NPCs de recolha (pedido #109)                                    | em todas as capitais (lenhador, mineiro, pescador, agricultor) e em ~1 em 8 hexes de terreno (o do terreno); vendem só recursos básicos: tora 4, erva 5, minério 5, gema bruta 14, peixe 3, linho 4, grão 3, carne 4, couro cru 5 ouro; **stock pessoal** de 10 por oferta que repõe 2 por hora (sem disputa entre jogadores)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `NPC_SUPPLY_RULES`, `suppliersAt` (`game-core/src/npc-locals.ts`)                                                                                         |
| A168 | Mercador errante (pedido #109)                                   | muda de hex a cada **3 h** (hex de terra, nunca capital nem Rift); 4 ofertas do momento: livros de skill 120, materiais temáticos 45, materiais de família 60 ouro; **1 de cada por jogador** e visita; nome provisório "Zarek the Wanderer"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `WANDERING_MERCHANT_RULES`, `wanderingMerchant` (`npc-locals.ts`)                                                                                         |
| A169 | Pontos de interesse (pedido #110)                                | em ~1 em 10 hexes de terreno (nunca capital nem Rift), pelo terreno: santuário (reza: +25 % vida), acampamento (descanso: +15 %), ruínas (procura: melhor de Agilidade/Precisão BASE + d10 vs 13 → 15–40 ouro; falha −10 % vida), aldeia (ajudar: +10 ouro, +1 reputação); **1 vez por dia** por jogador; nomes e textos `[story]` provisórios                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `POI_RULES`, `poiAt`, `searchRuins` (`game-core/src/world-life.ts`)                                                                                       |
| A170 | Contratos diários (pedido #110)                                  | 3 por dia por jogador no quadro de cada capital: entregar 4–8 recursos básicos (6 ouro cada), entregar 1–3 produtos das profissões (18 cada), matar 4–8 monstros de uma família nas Rifts (8 cada; contam as mortes do grupo para cada um, ao acabar a Rift); +3/+5 reputação; renovam-se à meia-noite UTC                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `CONTRACT_RULES`, `dailyContracts` (`world-life.ts`), `RunState.kills` (`rift/run.ts`)                                                                    |
| A171 | Bandeiras das nações (pedido #123)                               | PLACEHOLDER: West carmesim com sol dourado, East azul com lua prateada, North verde com estrela branca                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `NationFlag.tsx` (`FLAGS`)                                                                                                                                |
| A172 | Caravanas (pedido #124)                                          | 3 caravanas, uma por estrada entre capitais (caminho mais curto por terra); 15 min por hex, 60 min a descansar em cada capital; por viagem e jogador: compra-se até 5 de cada oferta (2 produtos 22 ouro, 1 material temático 40, 1 material de família 55, 1 livro 110) e vende-se até 10 de cada pedido (2 produtos 15, 1 temático 25, 1 de família 35); nomes placeholder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `CARAVAN_RULES`, `CARAVANS` (`caravans.ts`)                                                                                                               |
| A173 | Correio (pedido #124)                                            | Só nas capitais; até 4 itens + ouro por carta; taxa 5 + 1 ouro por hex até à capital da nação de quem recebe; demora 2 min por hex (mínimo 5); levanta-se em qualquer capital; até 30 cartas à espera por pessoa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `MAIL_RULES` (`trade-services.ts`)                                                                                                                        |
| A174 | Quadro de encomendas (pedido #124)                               | Pede-se qualquer coisa que as profissões de crafting façam; a recompensa fica retida até alguém entregar (ou cancelares); até 5 pedidos abertos, até 20 unidades; o preço do NPC aparece como guia (sem teto obrigatório); o que se entrega chega logo por correio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `BOARD_RULES`, `boardCatalogue` (`trade-services.ts`)                                                                                                     |
| A175 | Preços por região (pedido #124)                                  | NPCs (artesãos, recolhedores, caravanas a vender, mercador errante) cobram −10 % na terra da tua nação, +10 % numa nação estrangeira, preço normal nas Riftlands                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `REGIONAL_PRICE_RULES` (`trade-services.ts`)                                                                                                              |
| A176 | Casas (pedido #128)                                              | Lote 150 ouro; fases: fundações (10 troncos + 40 ouro), paredes (16 tábuas + 80), telhado (10 tábuas + 4 lingotes de ferro + 2 linho + 120); sala 6×6, depois 8×8 (20 tábuas + 6 lingotes + 250) e 10×10 (30 tábuas + 10 lingotes + 2 gemas lapidadas + 500); até 40 peças por sala; uma casa por personagem; mexer na casa só na capital dela; visitas: estar na capital da casa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `HOUSE_RULES`, `BUILD_STAGES`, `ROOM_SIZES` (`housing.ts`)                                                                                                |
| A177 | Mobília (pedido #128)                                            | 24 peças (nomes, tamanhos e cores placeholder, desenho gerado); loja: banco 12, mesa 20, cama de palha 25, caixote 10, vaso 15, castiçal 18, tapete 22; profissões: cadeira/mesa/cama/estante/arca de carvalho (Carpentry), tapete e estandarte (Tailoring), poltrona (Leatherworking), braseiro e suporte de armadura (Blacksmithing), candeeiro de cristal (Jewelcrafting); troféu do tema de cada Rift: 20 % por herói quando o boss cai                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `furniture.ts`, `FURNITURE_SHOP`, `TROPHY_RULES`, receitas em `professions.ts`                                                                            |
| A178 | Casas à venda (pedido #129)                                      | Casa acabada (sala 6×6) aos construtores: 1200 ouro; um jogador põe a casa à venda pelo preço que quiser (até 1 000 000) e **a mobília lá dentro vai com a casa**; só compra quem não tem casa e está nessa capital                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `HOUSE_RULES.readyHousePrice`, `housing.service.ts` (`sell`, `buyHouse`)                                                                                  |
| A179 | Ouro dos eventos (pedido #132)                                   | Um sucesso num teste de evento dá a cada herói dificuldade × 3 ouro (× multiplicador de ouro do tier), guardado se vencerem a Rift                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `EVENT_RULES` (`events.ts`)                                                                                                                               |
| A180 | Prémio dos skills (pedido #137)                                  | Os skills aprendidos valem 1,45× o orçamento por Focus/Mana (os ataques das armas ficam entre 0,75× e 1,6×, média ~1,17×); números reescritos com `normalize-abilities.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `SKILL_POWER` (`ability-power.ts`)                                                                                                                        |
| A181 | Rank de aventureiro (pedido #138)                                | Pontos para abrir o exame: E→D 100, D→C 300, C→B 700, B→A 1500, A→S 3000; exame = vencer uma Rift do tier rank+1 (E→D tier 1 … A→S tier 5); tier máximo por rank: E 1, D 2, C 3, B 4, A/S 5; 4 missões por dia (entregar recolha, entregar produto, caçar, vencer uma Rift do tier ≥ rank), +60 % de tamanho e recompensa por rank; pontos: entregar 10, caçar 15, Rift 25 (× rank)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `ADVENTURER_RULES` (`adventurer.ts`), `CONTRACT_RULES` (`world-life.ts`)                                                                                  |
| A182 | Skills novos (pedido #139)                                       | Burst: Flurry 3×55 % da arma (3 Focus), Whirlwind 90 % nos dois mais próximos (3), Headshot 140 % e, contra Marked, +2 Focus de volta (3), Quick Jab 50 % + Bleed 2 (1); Rebentar: Hemorrhage 60 % + 3 por ponto de Bleed e 1 Focus de volta (2), Combust 8–10 mágico + 2 por ponto de Burn e 1 Focus (2 + 3 Mana); Posturas (o combate todo): Berserk +3 Strength + Rage 1 (2), Riposte 3 (2), Iron Skin Thorns 4 (2), Battle Cry +3 Strength ao grupo (3); Reações: Last Stand 40 % uma vez abaixo de 30 % (2), Sniper’s Focus Opportunist 1 (1). Orçamento: golpe de arma de referência 14, postura = 4 rondas, payoff conta 50 %                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `content/skills/*`, `BUDGET_RULES` (`balance.ts`)                                                                                                         |
| A183 | Dungeons fixas (pedido #140)                                     | 8 dungeons: West — Mossback Cave (gruta, T1, hollow, 4–6 hexes da capital) e The Sunken Crypt (cripta, T3, drowned, ≥ 9); East — Glimmer Mine (mina, T1, crystal) e The Ashen Chapel (ruínas, T2, cult); North — Howling Barrow (cripta, T2, hollow) e Shardspire (torre, T3, crystal); Riftlands — The Weeping Pit (gruta, T4, drowned) e Heartstone Ruins (ruínas, T5, heart, junto ao coração). Repetir no mesmo dia: sem itens, ouro nem troféu; a reputação conta só as vitórias do dia (100 %, 50 %…). Rifts diárias nunca abrem a ≤ 2 hexes de uma dungeon; dungeons a ≥ 4 hexes umas das outras                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `DUNGEONS`, `DUNGEON_RULES` (`content/dungeons.ts`)                                                                                                       |
| A184 | Armazém da guild (pedido #146)                                   | Só existe com terreno; depois de comprado usa-se **no terreno ou em qualquer capital** (como antes). Alternativa: só no terreno                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `storageHere`/`assertStorage` (`guilds.service.ts`)                                                                                                       |
| A185 | Armazém por cidade (pedido #149)                                 | Base 200 por capital; +20 lugares por compra, 500 ouro a dobrar (500, 1000, 2000…), máximo 400. O que estava no armazém único passou para a capital da nação do herói; loot que não cabe na mochila vai para a capital onde se está, ou senão para a da nação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `STORAGE_RULES`, `storageExpansion` (`economy.ts`), `overflowCity` (`bag.ts`)                                                                             |
| A186 | Qualidade no crafting (pedido #149)                              | O item feito tem a qualidade do **pior** material usado; equipamento: números −5 % (Poor) … +15 % (Exceptional) e efeitos bónus Fine 1, Superior 2, Exceptional 3; materiais feitos guardam a qualidade (minério → lingote → espada); +4 pontos de sucesso por grau acima do mínimo da receita; mínimo por rank da receita: Novice qualquer, Apprentice Common, Journeyman+ Fine; caravanas pagam ×0,7 / ×1 / ×1,4 / ×2 / ×3; materiais das Rifts: 0–99 + 15 por tier acima de 1 (Poor < 20, Common < 70, Fine < 92, Superior < 110). Por omissão usa-se a qualidade mais barata que chega                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `QUALITY_RULES` (`quality.ts`)                                                                                                                            |
| A187 | Qualidade nos upgrades (pedido #149)                             | +1…+3 qualquer, +4/+5 Fine, +6/+7 Superior, +8…+10 Exceptional; gasta-se o pior que serve (mochila, depois armazém desta cidade). A Void Essence e o Blessing Scroll não pedem qualidade                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `upgradeMinGrade` (`quality.ts`)                                                                                                                          |
| A188 | Melhorias de armadura (pedido #150)                              | Mesmo ouro, probabilidades, Void Essence e escada de qualidade das armas; a partir de +4 pede o material da classe: leve **Leather**, média **Linen**, pesada **Iron Ingot**; cada nível +10 % à armadura e à resistência mágica (como as armas); só armaduras (escudos e acessórios não)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `ARMOR_UPGRADE_MATERIALS`, `upgradeMaterial` (`economy.ts`), `armorMultiplier` (`stats.ts`)                                                               |
| A189 | Ganho por nível de armadura (pedido #154)                        | Cada nível dá 10 % do valor da peça, **nunca menos de +1** (armadura e resistência mágica, se a peça a tiver). Ex.: capacete leve 2 → 3, 4 … 12 em +10; peitoral pesado 11 → 21. As Rifts não foram reequilibradas (a simulação usa equipamento +0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `ARMOR_UPGRADE_RULES`, `armorValue` (`stats.ts`)                                                                                                          |
| A190 | Equipamento esperado por tier e força dos tiers (pedido #155)    | Esperado: tier 1–2 +0; tier 3 +3 com 1 efeito; tier 4 +5 com 2; tier 5 +7 com 2 (conjunto médio). Inimigos (× sobre `baseHp`/`basePower`): vida 1 · 1,15 · 1,8 · 3,5 · 3,9; força 1 · 1,08 · 1,4 · 2,3 · 2,45 (tiers 1–2 iguais a antes). Com o esperado: solo T1 55 %, T2 21 %, T3 4 %; duo T3 80 %, T4 5 %; trio T3 100 %, T4 93 %, T5 73 %                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `RIFT_TIER_RULES.hpByTier/powerByTier` (`content/rifts.ts`), `EXPECTED_GEAR` (`scripts/simulate-balance.ts`)                                              |
| A191 | Estações de crafting (pedido #158)                               | Uma por profissão: Workbench (Crafting), Forge (Blacksmithing), Rune Altar (Runecrafting), Carpenter's Bench (Carpentry), Tanning Rack (Leatherworking), Loom (Tailoring), Jeweler's Bench (Jewelcrafting), Alchemy Table (Alchemy), Cooking Hearth (Cooking), Writing Desk (Scribing); taxa da cidade por tentativa e rank da receita: 3 / 5 / 8 / 12 / 18 / 25 ouro; cada estação fabrica-se na sua profissão (Apprentice, 60 %) ou compra-se ao vendedor de mobília por 600 ouro; cancelar devolve a taxa das tentativas não feitas; a reparação também paga                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `STATION_RULES`, `PROFESSION_STATIONS`, `STATION_RECIPES` (`content/professions.ts`), estações em `content/furniture.ts`, `FURNITURE_SHOP` (`housing.ts`) |
| A192 | Amizade com NPCs (pedido #163)                                   | +1 ponto por item comprado ou vendido; +3 por compra ao mercador ambulante. Níveis: Stranger 0, Acquaintance 10 (−5 %, +2 de stock), Friend 30 (−10 %, +4), Close friend 70 (−15 %, +6), Trusted 150 (−20 %, +10). Vale para os recolectores, as caravanas (por caravana; também querem comprar mais) e o mercador                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `FRIENDSHIP_LEVELS`, `FRIENDSHIP_RULES` (`npc-friendship.ts`)                                                                                             |
| A193 | Lojistas (pedido #166)                                           | West Capital: Hilde Varn; East Capital: Osric Pell; North Capital: Brannoc the Stout (nomes provisórios); mesmo stock e preços da loja; com amizade (−5 … −20 %); +1 de amizade por item comprado ou vendido                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Admin → NPCs (pedido #179)                                                                                                                                |
| A194 | Reset dos atributos (pedido #169)                                | 1 reset total grátis só para os personagens que já existiam (confirmado pelo dono; os novos nascem com o reset gasto): tudo volta a 5 e todos os pontos voltam a ser distribuídos na ficha (podem ser gastos aos poucos). "Suggested for <kit>" na criação: primeiro os atributos que as habilidades do kit usam (até 10, depois 4), o resto em Endurance — só um atalho                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `ATTRIBUTE_RULES.freeResets` (`attributes.ts`), `suggestedAttributes` (`CharacterCreatePage.tsx`)                                                         |
| A195 | Nomes dos NPCs (pedido #179)                                     | Nomes únicos e provisórios: lojistas Hilde Varn / Osric Pell / Brannoc the Stout; artesãos West Aldo…Jora, East Kael…Tamsin, North Ulf…Dagny ("<nome> the <ofício>"); recolectores das capitais West Wenna, Nessa, Tobin, Old Tam; East Rook, Ilse, Bram, Greta; North Mira, Lisbet, Hal, Oskar; mercador Zarek the Wanderer; caravanas como antes. Os recolectores gerados no mapa ficam com o nome do ofício (Woodcutter…)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Admin → NPCs (ou `DEFAULT_NPCS` em `content/npcs.ts`, só para uma base de dados vazia)                                                                    |
| A196 | Reinos, regras e armas (pedido #183)                             | Regras: Decay (Hollow) −1 de Dodge dos heróis a cada 2 rondas; Refraction (Crystal) cada golpe dá +1 de armadura ao alvo, até 6; Sacrifice (Cult) cada inimigo que cai dá +1 Strength aos outros; Tide (Drowned) a cada 5 rondas uma onda de 5 × força média dos inimigos e +1 Chill; Instability (Heart) a cada 3 rondas os heróis trocam de lugar. Escaladas: Hollow dano (+20 %/repetição), Crystal +3 Dodge, Cult +1 Strength, Drowned +1 Chill nos alvos, Heart +1 alvo (e o Rift Heart acelera +10 % por fase). Identidades: Husk horda +1 por Husk vivo; Hound ataca o herói mais ferido; Abomination devora Husks (cura 20 %, +2 Strength); Shard Spitter explode 5 na coluna da frente ao morrer; Fanatic mártir +2 Strength; Siren silenciada quando lhe batem. Força dos reinos (vida/força): Hollow 0,85, Crystal 1,1, Cult 0,75, Drowned 0,45/0,5, Heart 0,6/0,65 — simulação tier 1 a solo: 42 / 48 / 33 / 35 / 43 %. Armas: Espada **Riposte** (2 Focus: Dodge 4–5 e Riposte 8 durante 1 ronda; substitui Cleave), Besta **Reload & Pin** (2 Focus: 4–6, +1 Focus, Pinned 2 rondas = não muda de posição e perde/não ganha Intangible; substitui Piercing Bolt); poderes 1,1 e 1,2 | `content/realms/*/realm.ts` e `monsters.ts`, `COMBAT_RULES.escalationFlavours` (`combat/state.ts`), `ABILITY_POWER` (`content/ability-power.ts`)          |
| A197 | Skills e combate 2 (pedido #184)                                 | **8 lugares** de skills mantêm-se; recarga 0–5 rondas; **60 skills, 12 por grupo** (catálogo do `docs/SKILLS_REDESIGN.md` §4); COMBO +50 % e +1 Focus; golpe pesado ≥ 25 % da vida do alvo; treinadores 200 ouro × nº de skills de treinador já aprendidas, sem reputação mínima                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| A198 | Força dos heróis com skills (pedido #184)                        | Com 8 skills, solo tier 1 sobe de ~53 % para ~70–85 % e um trio ganha o tier 5 em ~83–88 % (17 % sem skills). Os tiers continuam afinados **sem skills**. Decidir quanto mais forte deve ser um herói com skills e se os tiers 3–5 contam com elas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| A199 | Congelar não pode prender um herói (pedido #185)                 | Provisório. Uma ronda Frozen dá "Steadfast" (`stun_immune`), como o Stun. Enquanto dura, o Chill acumula só até 2 (um abaixo de congelar). Antes, três Chill por ronda (Drowned Thrall) congelavam o herói em todas as rondas até morrer. Confirmar se esta é a regra pretendida |

---

## Histórico

### #1 — 2026-11-17 — Fase 1: fundação e arquitetura

**Pedido:** analisar o ambiente e propor a stack, a arquitetura, os riscos e o
plano; implementar só a fundação técnica (registo, login, criação de
personagens, interface inicial, testes de infraestrutura), sem mecânicas de jogo.
**Resultado:** monorepo completo (ver `ROADMAP.md` → Fase 1). 43 testes
unitários e de integração e 4 testes e2e a passar.
**Ficheiros:** projeto inteiro; documentação em `README.md`, `ARCHITECTURE.md`,
`DATABASE.md`, `DECISIONS.md`, `ROADMAP.md`.

### #2 — 2026-11-17 — Respostas às perguntas de design

**Pedido:** respostas D1–D6 (ver tabela acima).

### #3 — 2026-11-17 — Memória do projeto e mapa de impacto

**Pedido:** registar tudo o que é pedido num ficheiro, para consulta futura, e
manter um ficheiro com o que está associado a cada item, para que uma alteração
atualize rapidamente tudo o que está ligado.
**Resultado:** `CLAUDE.md` (lido automaticamente em cada sessão, com as regras
de trabalho), `docs/REQUESTS.md` (este ficheiro), `docs/CHANGE_MAP.md` (mapa de
impacto por conceito).

### #4 — 2026-11-17 — Guardar o código no GitHub

**Pedido:** onde colocar o código; o dono criou o repositório
`mistergellow/the-living-realms`.
**Resultado:** primeiro commit ("Phase 1: technical foundation") enviado para o
ramo `main` do GitHub. A partir daqui, cada sessão nova começa por clonar este
repositório. O `CLAUDE.md` é lido automaticamente e aponta para este registo e
para o mapa de impacto.

### #5 — 2026-11-17 — Abrir o projeto no Visual Studio Code

**Pedido:** como começar com o editor aberto no computador.
**Resultado:** guia passo a passo (clonar no VS Code, instalar requisitos,
arrancar). Sem alterações ao código.

### #6 — 2026-11-17 — Instalação do Docker Desktop falhou (Windows)

**Pedido:** o que é o Docker e para que serve; a instalação falhou porque a
funcionalidade "Virtual Machine Platform" do Windows não está ativa.
**Resultado:** explicação e solução (`wsl --install` numa PowerShell de
administrador, reiniciar, voltar a instalar). Alternativa sem Docker:
PostgreSQL e Redis na cloud, mudando só `DATABASE_URL` e `REDIS_URL` no `.env`.
Sem alterações ao código.

### #7 — 2026-11-17 — Publicar online em vez de usar o Docker localmente

**Pedido:** em vez do Docker, pôr o jogo já num serviço como a Cloudflare.
**Resultado:** análise apresentada. A Cloudflare (Workers/Pages) não corre o
servidor Node.js com WebSockets nem o worker sem reescrever o backend.
Recomendação: Railway (frontend + API + worker + PostgreSQL + Redis, deploy
automático a partir do GitHub), com a Cloudflare opcional mais tarde à frente
(domínio/DNS/proteção). **Aprovado no pedido #8.**

### #8 — 2026-11-17 — Railway aprovado; o dono já tem conta

**Pedido:** avançar com o Railway.
**Resultado:** configuração por serviço em `infra/railway/server.json` e
`infra/railway/worker.json`; a imagem define `WEB_DIST_DIR`; o cliente Redis
aceita IPv6 (`family: 0`). Guia de cliques em `docs/DEPLOY_RAILWAY.md`. A
imagem de produção foi simulada sem Docker (migrações numa BD vazia, servidor,
worker, registo e personagem) e funciona. ADR-018; ARCHITECTURE → Deployment;
CHANGE_MAP → "Deploy / produção".
**Pendente:** o dono segue o guia; primeiro deploy real por confirmar.

### #9 — 2026-11-17 — Railway não mostra o repositório

**Pedido:** ao criar o serviço a partir do GitHub, o Railway diz "No
repositories found".
**Resultado:** a GitHub App do Railway ainda não tinha acesso ao repositório.
Passos dados ao dono: Configure GitHub App → dar acesso a
`the-living-realms` → Save → Refresh. Sem alterações ao código.

### #10 — 2026-11-17 — Servidor a crashar no Railway ("relation worlds does not exist")

**Pedido:** o serviço `server` crashava em ciclo.
**Causa:** o Railway não aplicou o ficheiro de configuração indicado no painel.
Detetou o projeto sozinho (Railpack), correu `pnpm start` sem o Dockerfile e
sem o passo de migrações, por isso as tabelas não existiam. A ligação à base de
dados funcionava.
**Correção:** a configuração do servidor passou a ser o `railway.json` na raiz
do repositório, que o Railway lê sempre automaticamente (antes era
`infra/railway/server.json`). O worker continua com
`/infra/railway/worker.json`, que tem de ser indicado no painel. Guia, ARCHITECTURE
e CHANGE_MAP atualizados.
**Lição:** confirmar sempre nos logs a mensagem de arranque esperada (ver
`docs/DEPLOY_RAILWAY.md` → Verificar).

### #11 — 2026-11-17 — Server e worker com erro no Railway

**Pedido:** captura do painel: `server` "Crashed", `worker` com "1 Change" por
aplicar.
**Diagnóstico:** o worker tem alterações guardadas mas ainda não aplicadas (é
preciso clicar em Deploy / Apply changes). Para o server, pedidos ao dono os logs
do deploy mais recente (Build Logs e Deploy Logs) e o commit desse deploy.

### #12 — 2026-11-17 — Continua "relation worlds does not exist"

**Pedido:** logs do novo deploy (já com `/app/server.js`, ou seja, com o
Dockerfile).
**Causa:** o Railway não executou o `preDeployCommand` (migrações), por isso as
tabelas continuavam por criar.
**Correção:** o servidor e o worker passam a aplicar as migrações sozinhos ao
arrancar (`migrateWithLock`, com advisory lock do PostgreSQL;
`MIGRATE_ON_START=true` por defeito). O `preDeployCommand` foi removido do
`railway.json`. Testado: base de dados vazia, servidor e worker a arrancar em
simultâneo, ambos arrancam sem erros. ADR-019.

### #13 — 2026-11-17 — Deploy no Railway a funcionar; avançar para a Fase 2

**Pedido:** o jogo está online (o dono vê o mapa); passar à próxima fase.
**Resultado:** Fase 1 fechada (deploy confirmado). Apresentados o plano da
Fase 2 (mapa e movimento) e as decisões de design necessárias.
**Substituído pelo pedido #14** (mudança de prioridade). As perguntas sobre o mapa ficam guardadas para a Fase 4.

### #14 — 2026-11-17 — Nova prioridade: sistema de personagem e combate (Rifts)

**Pedido:** começar pelo sistema de personagem e testar o combate, por ser o
mais importante do jogo. Conceito: **Rifts** são portais que levam a **raids**.
Pode-se entrar **em lobby (grupo) ou sozinho**; **a dificuldade não muda** com o
número de jogadores.
**Resultado:** ROADMAP reordenado: Fase 2 = sistema de personagem; Fase 3 =
combate e Rifts; Fase 4 = mapa e movimento; Fase 5 = social e reputação.
Perguntas de design enviadas ao dono.
**A aguardar:** respostas às perguntas sobre personagem, combate e Rifts.

### #15 — 2026-11-17 — Respostas de design: personagem, combate e Rifts

**Pedido:** respostas às perguntas do pedido #14 (registadas como D8–D20).
**Resultado:** plano das Fases 2 e 3 apresentado em marcos (M1–M4), com as
últimas perguntas em aberto.
**A aguardar:** respostas às perguntas finais e aprovação do plano.

### #16 — 2026-11-17 — Respostas finais; início do M1 (sistema de personagem)

**Pedido:** respostas às últimas perguntas (decisões D21–D31) e luz verde.
**Resultado (M1 concluído):**

- Atributos D&D com point-buy (27 pontos, 8–15), validados no cliente e no servidor.
- Estatísticas derivadas calculadas (fórmulas provisórias A10).
- Itens com qualidade (0 = partido), 7 espaços de equipamento, regras de duas mãos, bónus de atributos.
- As armas dão as habilidades; tabela de skills aprendidas; reputação por personagem.
- Criação com escolha de arma inicial; ficha de personagem (`/characters/:id`) com equipar/desequipar.
- Migrações `0001_character_system` e `0002_starter_kit_for_existing_characters` (testada sobre uma BD com personagens antigos).
- Testes: 17 unitários no game-core, 37 de integração no servidor (9 novos), 5 e2e.
- Docs: CHANGE_MAP (atributos, estatísticas, itens, habilidades, reputação), DATABASE, ARCHITECTURE, ADR-020, ROADMAP.
  **Próximo:** M2 (motor de combate + Rift a solo).

### #17 — 2026-11-17 — "Faz o combate, siga" + referência visual

**Pedido:** avançar com o combate (M2). Durante o trabalho: imagem de referência
de um ecrã de herói (personagem ilustrado ao centro, equipamento à volta,
estatísticas por baixo); personagens com visual e animações parecidos; para já,
editar o corpo base; mais tarde, equipamento visível no personagem.
**Decisões:** D32; valores provisórios A16–A22.
**Resultado (M2 concluído):**

- Motor de combate determinístico no `game-core` (filas 2×3, iniciativa, Focus com acumulação até 6, alvos por fila, troca de posição, IA dos inimigos, salas → boss, reviver com 1 HP, 60 s por turno).
- Rift de teste "Shattered Breach" (3 salas, boss Rift Warden); inimigos e números provisórios (A17/A18).
- Corridas guardadas a cada ação (`rift_runs`, `rift_run_participants`); vitória dá reputação + 1 drop; derrota/abandono tira 25% de qualidade ao equipamento.
- Equipar/desequipar/apagar bloqueados dentro de um Rift (`IN_RIFT`).
- Ecrã de Rifts (lista; "Enter solo"; lobby desativado até ao M3) e ecrã de combate em vista lateral com animações.
- Personagens desenhados em SVG por camadas com corpo base editável (aparência v2); personagens antigos convertidos automaticamente; ficha em formato "herói" com equipamento à volta.
- Testes: 29 unitários no game-core, 46 de integração no servidor, 6 e2e (incluindo um combate no browser).
- Docs: CHANGE_MAP (aparência/arte, combate, inimigos, Rifts), DATABASE, ARCHITECTURE §7, ADR-021, ADR-022, ROADMAP.
  **Próximo:** M3 (lobby até 6 jogadores, convites, lista pública, combate em tempo real entre jogadores).

### #18 — 2026-11-17 — Equilíbrio fraco; substituir os atributos de D&D?

**Pedido:** o equilíbrio está um pouco mau e o dono não gosta muito dos
atributos de D&D; pede uma recomendação "do género, mas melhor".
**Resultado:** apresentado o diagnóstico e três alternativas, com
recomendação (4 atributos lineares + crescimento pelo equipamento + fórmulas de
dano/armadura em percentagem). Sem alterações ao código.
**A aguardar:** escolha do dono e o que sentiu de errado no equilíbrio.

### #19 — 2026-11-17 — Opção C, mas com mais variedade; dúvida sobre armadura em %

**Pedido:** o dono prefere a opção C (atributos + crescimento pelo equipamento),
mas quer mais variedade de builds, e não tem a certeza de que a redução em
percentagem seja a melhor opção.
**Resultado:** proposta apresentada: 6 atributos sem "atributos inúteis", armas
que escalam com 2 atributos, armadura com retornos decrescentes
(armadura/(armadura+K)), Block ativo ao estilo Slay the Spire, estados
(sangrar, queimar, marcar, atordoar…) e, mais tarde, afixos no equipamento e
traços. Sem alterações ao código.
**A aguardar:** aprovação da proposta e respostas sobre o equilíbrio (#18).

### #20 — 2026-11-17 — Avançar com a proposta (Combate 2.0)

**Pedido:** aprovada a proposta do #19. Durante o trabalho: "o combate é quase
suposto ser um Slay the Spire sem cartas + Darkest Dungeon".
**Decisões:** D33–D36; valores provisórios A23–A24 (sem resposta às perguntas
de equilíbrio, usada a dificuldade média).
**Resultado (Combate 2.0):**

- 6 atributos lineares (base 5, 12 pontos, máx. 10); pontos por gastar podem ser distribuídos depois na ficha; personagens existentes convertidos (tudo a 5 + 12 pontos).
- 6 armas iniciais (espada, machado, adaga, arco, cajado, tomo), cada uma a escalar com 2 atributos; mão secundária opcional (escudo, talismã, adaga) cujas habilidades se juntam às da arma.
- Armadura e resistência com retornos decrescentes (rating ÷ (rating + 50)); dano em intervalo; Block que expira no próprio turno; estados Bleed, Burn, Mark, Weaken, Stun com sinergias (ex.: Backstab ×1,6 contra alvos a sangrar).
- Intenções dos inimigos visíveis antes do turno dos jogadores (agrupadas, ex.: "4–6 ×3 → alvo").
- Equilíbrio por simulação: média a solo 49%, todas as armas entre 26% e 68% (A23).
- Bug encontrado pelos testes e corrigido: habilidades só para o próprio (ex.: Raise Shield) passavam a pedir um alvo.
- Testes: 37 unitários no game-core, 48 de integração no servidor, 6 e2e.
- Docs: CHANGE_MAP (atributos, estatísticas, itens, estados/Block/intenções), DATABASE, ARCHITECTURE §7, ADR-023, ADR-024, ROADMAP.
  **Próximo:** M3 (lobby até 6 jogadores) — perguntas pendentes no pedido #17.

### #21 — 2026-11-18 — "O que fazer agora?"

**Pedido:** orientação sobre o próximo passo.
**Resultado:** recomendado: (1) testar a versão online com uma lista de
verificação e dar feedback sobre a sensação do combate e o equilíbrio;
(2) responder às 3 perguntas do lobby para avançar com o M3. Alternativas
apresentadas: mais conteúdo (Rifts/inimigos), direção de arte, mapa (Fase 4).

### #22 — 2026-11-18 — Amigos e lobby de Rifts (M3)

**Pedido:** "faz já a cena de adicionar amigo e fazer o Rift dar para fazer lobby".
**Decisões:** D37; valores provisórios A25–A29 (perguntas do lobby sem resposta
explícita).
**Resultado (M3 concluído):**

- Amigos: pedir pelo nome do personagem, aceitar/recusar/cancelar/remover, estado online, contador de pedidos no ecrã do mundo (`/friends`).
- Lobbies até 6: público ou privado, convidar amigos, convites na página de Rifts, escolher/trocar posição na formação, "pronto", expulsar, a liderança passa se o líder sair, o líder inicia o Rift para todos.
- Combate em grupo: iniciativa entre todos os jogadores, "Waiting for X…", sair a meio só penaliza quem sai e o grupo continua.
- Problema encontrado pelo teste com 2 browsers e corrigido: durante o próprio turno o ecrã não se atualizava (não se via um colega sair).
- Testes: 39 unitários no game-core, 58 de integração no servidor, 7 e2e (incluindo 2 jogadores em simultâneo).
- Docs: CHANGE_MAP (amigos, lobbies, combate em grupo), DATABASE, ARCHITECTURE §7, ADR-025, ADR-026, ROADMAP.

### #23 — 2026-11-18 — Posicionamento errado: é 3 × 2

**Pedido:** "os posicionamentos estão mal: é 3 × 2 — duas linhas, três
colunas: back, mid e frontline".
**Decisões:** D38; valores provisórios A30–A31.
**Resultado:**

- Motor: posições 0–1 front, 2–3 mid, 4–5 back; alcance "primeira coluna ocupada" / "qualquer posição" / colunas específicas; habilidades de coluna atingem as 2 linhas.
- Inimigos reposicionados (sala 2 com o Shard Spitter na coluna mid); jogadores começam na front (corpo-a-corpo) ou na back (distância/magia).
- Ecrãs de combate e de lobby com 3 colunas × 2 linhas; intenções iguais agrupadas para não se sobreporem; registo de combate com as últimas 40 linhas; quem sai aparece com "(left)".
- Equilíbrio inalterado na simulação (média a solo ~49%).
- Testes: 40 unitários no game-core, 58 de integração, 7 e2e (corridos 2× seguidas).
- Docs: CHANGE_MAP ("Formação / posições"), ARCHITECTURE §7, ADR-027, ROADMAP, CLAUDE.md.

### #24 — 2026-11-18 — Ataques por coluna; inimigos jogam com a formação

**Pedido:** (1) sim, a mid está a salvo; (2) há habilidades que atingem tudo;
"no ataque não escolhemos alvos, escolhemos linhas — um ataque contra o da
frente atinge sempre os dois da frente"; os inimigos devem jogar com isso
(ocupar as 3 colunas e/ou, na mesma coluna, 1 bloqueia e outro ataca),
conforme a dificuldade do Rift.
**Decisões:** D39–D42; valores provisórios A32–A33.
**Resultado:**

- Motor: todos os ataques escolhem uma coluna e atingem as 2 unidades dessa coluna; o apoio a aliados continua a escolher a pessoa; Volley passa a atingir todos os inimigos.
- IA: os inimigos escolhem a coluna com mais valor; um tanque valoriza Block quando partilha a coluna; intenções mostram a coluna ("→ front column (A, B)").
- Conteúdo: novo inimigo **Rift Bulwark** (bloqueia a coluna); salas redesenhadas com formação (bloqueador + atacante na front, inimigos espalhados por front/mid/back); escudo com **Shield Wall** (Block para uma coluna de aliados).
- Ecrã: ao escolher um ataque, passar o rato acende a coluna inteira; se só houver uma coluna ao alcance, o ataque sai logo.
- Equilíbrio refeito (corpo-a-corpo mais forte, distância/magia mais fraca): média a solo 46%, todas as armas entre 31% e 63%.
- Simulador guardado no projeto: `pnpm sim` (`scripts/simulate-balance.ts`).
- Testes: 42 unitários no game-core, 58 de integração, 7 e2e.
- Docs: CHANGE_MAP, ARCHITECTURE §7, ADR-028, ROADMAP, CLAUDE.md.

### #25 — 2026-11-18 — "Dá full commit para eu experimentar"

**Pedido:** garantir que tudo está commitado para testar.
**Resultado:** confirmado: sem alterações pendentes; `main` no GitHub = commit
`7d8fa39` (ataques por coluna) com CI verde. O Railway publica a partir do `main`.

### #26 — 2026-11-18 — Servidor a crashar no Railway ("Can't find meta/\_journal.json")

**Pedido:** logs do Railway com o servidor a reiniciar em ciclo.
**Causa:** o mesmo do #10. O Railway não usou o Dockerfile: construiu o
projeto sozinho e correu `pnpm start` (`node apps/server/dist/main.js`). Nesse
modo, o código procurava as migrações em `apps/server/migrations`, que não
existe.
**Correção (rede de segurança no código):** `findMigrationsDir`
(`packages/db/src/client.ts`) procura as migrações nos sítios possíveis (variável
`MIGRATIONS_DIR` da imagem Docker, ao lado do código, `packages/db/migrations`
do repositório) e, se não as encontrar, diz onde procurou. Em produção, o
servidor também encontra sozinho o site (`apps/web/dist`) quando não há
`WEB_DIST_DIR` (`findWebDist` em `apps/server/src/app.ts`). Testado a imitar o
Railway: base de dados vazia, `pnpm start` e `pnpm start:worker` arrancam,
aplicam as migrações e servem o jogo.
**Para o dono:** confirmar no Railway que o serviço `server` usa o Dockerfile
(Settings → Build → Builder = Dockerfile; Railway Config File vazio ou
`/railway.json`). Ver `docs/DEPLOY_RAILWAY.md`.

### #27 — 2026-11-18 — Usar Phaser? → PixiJS para o combate e o mapa

**Pedido:** o ChatGPT tinha sugerido fazer parte do jogo em Phaser; o jogo
"parece quase browser". Depois de explicada a situação (tudo era React +
DOM/SVG; o ADR-002 já previa PixiJS para o combate), o dono aprovou a
recomendação: **PixiJS para o combate e para o mapa do mundo**, React para os
menus e painéis.
**Decisões técnicas:** ADR-029 (PixiJS em vez de Phaser; arte SVG
rasterizada em texturas; botões DOM por cima do canvas). Valor provisório A34.
**Resultado:**

- Infraestrutura Pixi partilhada em `apps/web/src/features/render/` (arranque
  preguiçoso — o Pixi só é descarregado no mapa e no combate —, SVG → textura,
  hook React, compatível com a CSP sem `unsafe-eval`).
- Combate (`rifts/combat-scene.ts`): cenário animado (céu, montanhas, o Rift a
  pulsar, partículas), personagens em camadas (corpo, arma, cabeça) a respirar
  e a piscar os olhos, investidas corpo a corpo, setas/estilhaços/orbes,
  faíscas, tremor de ecrã nos críticos, números a flutuar, quedas e reviver,
  barras de vida animadas. A fase dos inimigos joga-se ataque a ataque; o
  registo de texto, os controlos e os ecrãs de resultado esperam pela animação.
  Cliques e teclado continuam em botões reais por cima do canvas
  (`CombatStage.tsx`); sem WebGL, mostra a arte SVG antiga.
- Mapa (`world/map-scene.ts`): hexágonos desenhados em canvas, arrastar para
  mover, roda/pinça/botões/teclas para zoom, centrar em mim, token animado do
  jogador, névoa; a legenda mostra o hexágono por baixo do rato.
- `game-core`: `pixelToHex` / `hexRound` (clicar num hexágono).
- Testes: unitários do layout, da timeline e da câmara; e2e atualizado (o turno
  dos inimigos agora demora a jogar-se; fecho de páginas abertas entre testes).
- Docs: CHANGE_MAP (renderer canvas, aparência, mapa, combate), ADR-029,
  ADR-002/021 (notas), ARCHITECTURE §7–§9, ROADMAP.
- Integrado com o Combate 2.0 (#20): Block, estados, dano por estado e
  atordoado têm animação própria; as intenções dos inimigos e os chips de
  Block/estados ficam em HTML por cima do canvas; armas novas e mão
  secundária (escudo, talismã, adaga) como camadas animadas.

### #28 — 2026-11-18 — "Faz o update total"

**Pedido:** o jogo online ainda mostrava o mapa antigo (o PR do Pixi não
estava no `main`); pôr tudo atualizado.
**Resultado:** o ramo do Pixi recebeu o `main` mais recente (lobbies e amigos,
formação 3 × 2 do D38, ataques por coluna do D41) e a correção do Railway
(#26). O combate em Pixi segue a nova formação: frente, meio e trás a partir
do centro, com a linha de cima recuada para se poder clicar nas duas unidades
de cada coluna. Nos ataques por coluna, o rato sobre uma unidade destaca a
coluna inteira. O ADR do Pixi passou a ADR-029 e o pedido a #27.

### #29 — 2026-11-18 — "Faz merge a tudo; quero as versões melhores online"

**Pedido:** juntar tudo e pôr online: o Pixi (#27/#28) e a aparência de jogo da
outra sessão ("Aparência gamificada e responsiva", que tinha ficado parada no
ramo `claude/gracious-mendel-l2buie`, antes do Combate 2.0 e dos lobbies).
**Resultado:**

- Tema de jogo aplicado por cima da versão atual: fontes Cinzel/Alegreya Sans
  (instaladas no projeto), painéis ornamentados, cenário com brasas, escala
  fluida da UI em `rem` (`tokens.css`), ecrãs que ocupam a janela inteira sem
  scroll da página (`Screen`, `topbar`, `screen-body`).
- Ecrãs refeitos com o layout do tema e a lógica atual: criação (3 colunas,
  com mão secundária e as estatísticas novas), ficha (pontos por gastar),
  Rifts (lobbies, convites), mundo em HUD sobre o mapa Pixi (com Amigos),
  lobby e amigos.
- Combate: a cena Pixi mantém-se; o tema dá a barra de cima e os botões.
  No telemóvel, as intenções mostram só ícone e valor.
- Teste e2e novo do tema: "screens fit every screen size" (telemóvel → 4K).
- Docs: CHANGE_MAP ("Tema visual"), ADR-030.

### #30 — 2026-11-18 — Aspeto de jogo mobile (Hub) e habilidades estilo MMO

**Pedido:** imagem de referência de um jogo mobile (cenário ilustrado, menus de
ícones com nome, botões grandes em losango, barra de navegação em baixo); fazer
o jogo "mais com este aspeto". Personagens continuam placeholders. Habilidades
"mais clássicas": um ícone (placeholder) com o nome; ao passar o rato, diz o que
é — estilo MMO.
**Decisão do dono:** Hub novo como ecrã inicial; o mapa abre a partir do Hub.
**Resultado:**

- `GameShell` (layout partilhado pelo Hub, Mundo, Rifts e Amigos): barra de
  topo (retrato, nome, ligação, reputação, jogadores online, mundo/tick, sair)
  e barra de navegação em baixo (Personagem, Rifts, Home, Mundo, Amigos). A
  ligação ao mundo passou para aqui: continuas online ao andar entre ecrãs.
- Hub (`/home`): cenário ilustrado, cartão de atividade (retomar combate, o teu
  lobby, convites ou ir aos Rifts), menus laterais, losangos (Rifts, Mundo,
  Herói) e faixa com a última entrada da Crónica. Depois de escolher/criar o
  personagem entra-se no Hub.
- Cenário pintado original desenhado em código (`shared/ui/Landscape.tsx`,
  placeholder para substituir por ilustração) em todos os ecrãs, escurecido nos
  menus.
- Paleta inspirada na referência: vidro escuro com bordas claras finas e laranja
  nas ações principais.
- Barra de habilidades estilo MMO (`AbilityBar.tsx`, `AbilityIcon.tsx`): ícone
  placeholder colorido por tipo, nome por baixo, custo (Focus/Mana), tecla
  1–9 e tooltip com custo, alvo, efeitos, descrição e escala.
- Testes e2e atualizados (Hub; teste de tamanhos inclui o Hub).
- Docs: CHANGE_MAP, ADR-031, ARCHITECTURE §9, ROADMAP. Valores provisórios A35–A36.

### #31 — 2026-11-21 — The Rift (dungeons), combate por rondas e armas

**Pedido:** três especificações: (1) **The Rift** — dungeons com mapa
ramificado estilo Slay the Spire (≥ 10 salas, branches que convergem, salas
opcionais e secretas, boss), salas Combat/Elite/Campsite/Random Event/Loot/
Secret/Boss, eventos com testes de atributos usando **só os BASE STATS**,
gestão de HP/Mana/debuffs, recompensas sobretudo no boss, Dungeon Threat como
proposta; (2) **combate** — "Flow" passa a chamar-se Focus (gerado pela
Precision, mínimo 3), rondas com fase de planeamento e resolução alternada por
iniciativa de equipa, Block (1 Focus, acumula, reset por ronda), mudar de
posição (1 Focus), apresentação tática; (3) **armas** — catálogo com números
iguais por tipo e nível, ataque básico por tipo, upgrades, 5 especiais e 2
runas trancadas. Durante o trabalho: imagem de referência do ecrã de combate
("não te foques ainda no UI, mas sim na posição das coisas").
**Perguntas feitas e respostas:** Focus acumula com limite (D48); ordem das
ações dentro da equipa = ordem planeada (D49); decisões de grupo por votação
(D51); o grupo escolhe quem testa (D52).
**Decisões:** D43–D53; valores provisórios A37–A51.
**Resultado:**

- Análise: o motor de combate, atributos, equipamento e corridas foram
  reaproveitados; o Rift embrulha o motor (`game-core/src/rift`) em vez de o
  substituir; o estado da corrida continua em `rift_runs.state` (v2).
- Rift: gerador procedural validado em centenas de seeds; votos com
  desempate do líder; eventos/condições/tipos de sala em dados; salas
  secretas escondidas do cliente até serem descobertas (procura passiva ou
  evento); campsites parciais; loot imediato; boss com as recompensas
  principais.
- Regra dos Base Stats: tipo `BaseAttributes` (só se cria a partir dos
  atributos base) usado por todos os testes; o ecrã mostra "Might 12 (base)".
- Combate: planear → pronto → resolução alternada; iniciativa por equipa;
  Focus por Precision (inimigos também); Block universal; ações de quem caiu
  não acontecem; intenções dos inimigos continuam visíveis.
- Armas: catálogo (`content/weapons.ts`), lança/maça/varinha novas (iniciais),
  machado a uma mão, colunas `upgrade_level`/`specials`/`rune_slots`.
- Atributos renomeados (Endurance, Intellect, Will) com migração das colunas.
- Ecrãs: mapa do Rift (SVG) com grupo, legenda e painel de eventos/salas;
  combate reorganizado como na imagem (plano à esquerda, ronda/iniciativa em
  cima, intenções à direita, painel do personagem em baixo à esquerda, barra
  de habilidades + Ready em baixo à direita).
- Dungeon Threat avaliado (ADR-035), não implementado: precisa de decisões.
- Corridas ativas no formato antigo foram fechadas sem penalização (migração 0008).
- Testes: 68 unitários no game-core, 59 de integração no servidor, 8 e2e;
  `pnpm sim` refeito para corridas completas.
- Docs: CHANGE_MAP, DECISIONS (ADR-032–035), ARCHITECTURE §7, DATABASE,
  ROADMAP, CLAUDE.md.

### #32 — 2026-11-21 — Pôr o The Rift online

**Pedido:** fazer commit/merge para experimentar no site.
**Resultado:** PR #4 com CI verde, merge no `main` (`ce467b7`); deploy no
Railway concluído com sucesso. A migração 0008 é aplicada no arranque.

### #33 — 2026-11-21 — Custos por arma, loot, Threat, PvP e profissões

**Pedido:** (1) o custo do ataque básico depende da arma: pesadas 3, adagas 1;
(2) se a equipa morrer toda, não leva loot do Rift; (3) Threat simples para
testar; (4) modo PvP de teste; (5) profissões (Runesmith, Blacksmith,
Pescador, … "tudo o que achas relevante, tipo Project Zomboid"), com níveis
que melhoram o sucesso e os resultados; equilíbrio depois.
**Decisões:** D54–D58; valores provisórios A52–A59 (A37, A43 e A51 atualizados).
**Resultado:**

- Armas: `basicAttackCost` por tipo; danos ajustados ao custo; a ficha mostra
  tipo, dano, custo do ataque básico, especiais e runas de cada arma.
- Loot: o que se encontra no Rift fica guardado na corrida e só é entregue na
  vitória (com as recompensas do boss); quem sai ou um grupo derrotado perde-o.
- Threat: valor e nível visíveis no mapa e no combate do boss; reforça o boss.
- PvP: "PvP Arena (test)" na página dos Rifts → lobby com equipas A e B →
  um combate com as regras normais (planeamento simultâneo, iniciativa por
  equipa, resolução alternada); o plano da outra equipa fica escondido.
- Profissões: 15 profissões em 3 categorias, ecrã `/professions` (atalho no
  Hub), materiais que empilham, Ferreiro repara e melhora armas (+1), outras
  fabricam equipamento, comida, poções, ligaduras e pedras rúnicas.
- Migração 0009 (`character_professions`, `items.quantity`).
- Testes: 77 unitários no game-core, 65 de integração no servidor, 19 web, 9 e2e.
- Docs: CHANGE_MAP, DECISIONS (ADR-035 atualizado, ADR-036, ADR-037),
  DATABASE, ROADMAP, ARCHITECTURE.

### #34 — 2026-11-21 — PvE como no Slay the Spire

**Pedido:** no PvE, as ações acontecem em tempo real e depois o inimigo faz as
dele (mais fácil e fluido); o PvP mantém-se. Dar commit e pull para ver.
**Decisões:** D59.
**Resultado:**

- Motor: no PvE cada ação resolve-se no momento; "End turn" quando todos
  terminam → fase dos inimigos (intenções por ordem de iniciativa). Sem
  rolagem de iniciativa no PvE (o grupo começa sempre). O Block do grupo
  desaparece no início da ronda; o Block dos inimigos dura até à fase deles
  (como no Slay the Spire). O PvP continua com planeamento escondido e
  resolução alternada por iniciativa de equipa.
- Ecrã: no PvE o painel da esquerda mostra o registo, o botão é "End turn" e
  as tuas ações animam logo; no PvP mantém-se o plano e o "Ready".
- Testes: 76 unitários, 65 de integração, 19 web, 9 e2e.
- Docs: CHANGE_MAP, DECISIONS (ADR-038), ARCHITECTURE.

### #35 — 2026-11-21 — Merge + formação em linha de 4

**Pedido:** fazer merge (PR #5 → online). "O PvE também está em linha? Parece
que ainda está em 2 × 3." "Até o join de players está antigo. Devia ser 4
slots e tudo em linha" (com captura do lobby antigo).
**Decisões:** D60; valores provisórios A61–A62.
**Resultado:**

- PR #5 com merge no `main` (`8d9b2cf`) e deploy no Railway concluído.
- Formação: 4 posições numa linha por lado (combate, lobby, PvP 4 v 4);
  posições `front`, `second`, `third`, `back`; ataques de "coluna" atingem uma
  posição; Cleave/Rift Slam/Shield Wall/Bulwark afetam as 2 da frente.
- Encontros dos Rifts reposicionados em linha; ecrã de combate com toda a
  gente numa linha; intenções mais curtas ("→ front").
- Migração 0010: fecha corridas ativas e lobbies abertos da formação antiga.
- Testes: 75 unitários, 65 de integração, 18 web, 9 e2e.

### #36 — 2026-11-21 — Mapa: continente com 3 países e a zona neutra dos Rifts

**Pedido:** "Vai ser um continente. Dividido em 4 zonas. Um país à esquerda,
outro à direita e outro em cima. A área no meio dos países é a área neutra,
infetada por rift. Para já, preciso de pôr os hex da cor do país que são e ter
1 hex por capital do país (tudo placeholder). Depois vamos fazer o sistema de
AP" (tempo das atividades; mover gasta AP; ganha-se X AP por hora real).
**Decisões:** D61; valores provisórios A64–A66; ADR-040.
**Resultado:**

- `packages/game-core/src/content/world-map.ts`: o continente gerado de forma
  determinística (sem BD): `REGIONS` (3 países + Riftlands, capital de cada
  país), `worldMapHexes`, `mapHexAt`, `regionAt`. Costa com ruído, sem ilhotas;
  as Riftlands ficam no meio, tocam nos 3 países e abrem para a costa sul.
- Mapa (PixiJS): desenha o continente inteiro com a cor de cada região,
  fronteiras e costa, um castelo em cada capital e os nomes das regiões quando
  se afasta o zoom (zoom mínimo 0.45 → 0.2); o mar não se seleciona.
- Painel do hexágono: mostra a região (e a capital), ex. "The Riftlands · Hex (0, 0)".
- Spawn continua em (0, 0), agora no centro das Riftlands (A65).
- e2e do Rift em grupo: traz a página A para a frente e espera até 20 s pela linha "left the Rift" (o registo espera pela animação da fase inimiga, que quase pára numa página em segundo plano; falhava no CI); o teste passa a ter 90 s (eram 30 s).
- Testes: 81 unitários (+6 do mapa), 65 de integração, 18 web, 9 e2e (o e2e
  verifica a região do hexágono inicial e tira captura do continente).
- Docs: CHANGE_MAP, DECISIONS (ADR-040), ROADMAP, ARCHITECTURE.

### #37 — 2026-11-21 — Cartão do item, efeitos bónus, raridade, requisitos e runas

**Pedido:** os equipamentos devem parecer-se com a imagem enviada (cartão da
"Dawn Sword"): efeito base, nome, tipo de item e os requisitos base para usar.
A cor indica quantos efeitos bónus tem (verde = 1). A secção "Stat" passa a ser
a dos efeitos bónus, até 5. Onde diz "Warrior Set" deve dizer
"Rune slot 0/2" se o item tiver slots de runa; se não tiver, nem aparece. Os
efeitos bónus são variados.
**Perguntas ao dono (respondidas):** escala de cores (cinza → verde → azul →
roxo → laranja → vermelho), requisitos = atributos base, tipos de efeitos
(atributos, stats derivados, ofensivos em %, efeitos de combate), em todo o
equipamento.
**Decisões:** D62–D65; valores provisórios A67–A70.
**Resultado:**

- game-core: `content/affixes.ts` (catálogo de 24 efeitos, raridade,
  `rollAffixes`, `gearTotals`); `computeStats` soma os efeitos do equipamento
  (atributos, HP, mana, armadura, resistência, iniciativa, esquiva, crítico,
  Focus); requisitos (`itemRequirements`, `checkRequirements`) e `planEquip`
  recusa equipar sem os atributos base.
- Combate: `CombatantView.gear` (+% dano, +% contra bosses, roubo de vida,
  espinhos, sangrar/queimar/atordoar ao acertar), passado pelo `combatProfile`
  → `RunMember.gear` → `PartyMemberInput.gear`.
- Servidor: `ItemDto` ganha `rarity`, `affixes`, `requirements` (com `met`
  para o personagem) e `runeSlots`; drops e itens encontrados no Rift rolam
  efeitos (A68). Sem migração (usa `items.specials` e `items.rune_slots`).
- Interface: `ItemCard.tsx` — cabeçalho com a cor da raridade, "+N" do
  upgrade, tipo, efeito base grande (dano ou armadura), requisitos (vermelho se
  não cumpridos), "Bonus effects [n/5]", "Rune slots [usados/total]"; inventário
  em grelha de cartões; clicar num item equipado abre o cartão.
- Testes: 84 unitários (9 novos), 67 de integração (2 novos), e2e da ficha com
  o cartão.
- Docs: CHANGE_MAP ("Cartão do item e efeitos bónus"), DECISIONS (ADR-041).

### #38 — 2026-11-21 — Upgrades só mudam os stats base; efeitos são uma pool

**Pedido:** "O efeito de +0 até +10 não muda nada sem ser os stats base da
arma. O resto é uma pool: por exemplo, roubo de vida pode ser de 3% a 8% e,
quando o bónus aparece, é uma % entre esses valores (valores aleatórios, não
pensados). Assim como todos."
**Decisões:** D66, D67; A69 atualizado.
**Resultado:**

- Requisitos já não sobem com o upgrade (`itemRequirements(def)` sem nível);
  o upgrade continua a mudar só o dano base e os valores das habilidades da arma.
- Pool de efeitos: já funcionava assim (`rollAffixes` sorteia o valor entre
  `min` e `max` de cada efeito); fica registado como decisão.
- Testes atualizados (game-core e servidor).

### #39 — 2026-11-21 — Perfil do personagem: tabs, inventário e skills

**Pedido:** "A página de perfil está horrível." Inventário separado das skills;
Block e Swap Position não são skills (são garantidos), tal como as habilidades
das armas; as Abilities são as dos livros. Equipar: mão, cabeça, corpo, off
hand, botas, anel 1, anel 2, pendente. Inventário com drag and drop e tooltips
decentes. Skills numa tab à parte (vão ser imensas); preparar 8 (8 + 2 da arma

- Block e Swap). Outra tab com as profissões.
  **Decisões:** D68, D69, D70; valores provisórios A71–A74.
  **Resultado:**

* Espaços novos `feet`, `ring1`, `ring2`, `pendant` (saem `legs`,
  `accessory1/2`); Leather Leggings → Leather Boots; Charm of Focus → pendente.
* Skills preparadas: coluna `character_skills.loadout_slot` (0–7, única por
  personagem), `PUT /api/characters/:id/loadout`, `planLoadout`; o combate só
  usa as preparadas (+ arma + Block/Swap). Migração 0011 (slots e loadout).
* Ficha: tabs Equipment / Abilities / Professions (`?tab=`). Equipment: boneco
  com 8 espaços, mochila em grelha com filtros, drag and drop por ponteiro
  (rato e toque), duplo clique para equipar/desequipar, tooltips completas
  (dano, custo, escala, habilidades que dá, qualidade), atributos + stats.
  Abilities: 8 espaços preparados (arrastar ou clicar), biblioteca com pesquisa
  e filtros, "Always available" (arma + ações básicas). Professions: o mesmo
  painel da página de profissões.
* Testes: 77 unitários, 67 de integração, 18 web, 9 e2e.
* Docs: CHANGE_MAP, DECISIONS (ADR-042), ROADMAP.

### #40 — 2026-11-21 — Entrar com o último personagem, ecrã do hex, chat e 2 espaços

**Pedido:** (1) ao entrar no jogo, entrar sempre com o último personagem
jogado, sem ter de escolher; (2) ao abrir o jogo aparece-se no hex onde se
ficou (pode não ser uma cidade), com uma imagem do local e as coisas que se
podem fazer lá (falar com NPCs, sair, loja, …); (3) chat do hex com os
jogadores que lá estão; (4) a troca de personagem estava em muitos botões —
deve ser secundária, num canto; (5) 2 espaços de personagem, o resto
desbloqueia-se depois (dinheiro real ou outra coisa).
**Decisões:** D71–D73; valores provisórios A75–A78 (A1 passa a decidido).
**Resultado:**

- Rota `/` (`PlayEntry`): escolhe o personagem ativo do separador ou o último
  jogado e vai direto para `/home`; sem personagens → criação. O login e o
  `GuestOnly` vão para `/`; as páginas do jogo sem personagem também.
- `/home` é agora o ecrã do hex: imagem do local, nome, descrição e ações
  (`content/locations.ts`): Emberhold em (0, 0); os outros hexes são "Open
  wilds". Falar com NPCs e Market aparecem como "soon" (fases futuras).
- Chat do hex: `chat.send` → `chat.message` só para quem está no mesmo hex
  (em qualquer instância), histórico recente ao entrar (Redis).
- Troca de personagem: só um botão pequeno no topo (⇄), ao lado de "Log out";
  saiu do hub; "Back" na ficha volta ao jogo.
- 2 espaços por conta (`MAX_CHARACTERS_PER_ACCOUNT=2`); o ecrã de personagens
  mostra um espaço bloqueado "More slots soon". **No Railway, a variável
  `MAX_CHARACTERS_PER_ACCOUNT` tem de passar a 2 se estiver definida.** Contas
  com mais de 2 personagens mantêm-nos, mas não podem criar mais.
- Testes: 78 unitários, 67 de integração, 19 web, 9 e2e.
- Docs: CHANGE_MAP, DECISIONS (ADR-043), ARCHITECTURE, ROADMAP, DATABASE.

### #41 — 2026-11-21 — Controlo de "admin" para testar

**Pedido:** "Cria uma forma de admin control. O user conseguir criar armas /
adicionar poderes etc. para testar. Eu sou o único admin."
**Decisões (técnicas, ADR-044):**

- Admin = contas cujo email está na variável `ADMIN_EMAILS` do servidor (não
  há forma de alguém se tornar admin pelo jogo). **No Railway, o dono tem de
  acrescentar `ADMIN_EMAILS=<o seu email>` ao serviço `server`.**
- Armas e habilidades criadas pelo admin ficam na base de dados
  (`custom_content`) e entram num registo do game-core; funcionam no combate,
  na ficha, na barra de habilidades e na arte (pelo tipo de arma) sem deploy.
- Uma arma personalizada escolhe um tipo do catálogo, que lhe dá o ataque
  básico (sempre o primeiro), as mãos e a arte — respeita o ADR-034.
- Definições editam-se mas não se apagam (itens e corridas podem usá-las).
- Mudanças feitas durante um Rift contam a partir da próxima corrida.

**Resultado:**

- Página `/admin` (link "Admin" no ecrã de personagens, só para o admin) com 3
  separadores:
  - **Characters:** qualquer personagem de qualquer conta — dar itens (com
    upgrade +0–+10 e qualidade), mudar qualidade/upgrade, remover itens,
    ensinar/esquecer habilidades (incluindo as de inimigos e as personalizadas),
    mudar atributos base, pontos por gastar e reputação.
  - **Items & weapons:** criar/editar armas (tipo, uma/duas mãos, mão
    secundária), mãos secundárias (escudo/talismã), armaduras e acessórios, com
    habilidades concedidas, bónus de atributos, armadura e resistência mágica.
  - **Abilities:** criar/editar habilidades (skill ou de arma): custos de
    Focus/Mana, alvo (inimigos/aliados/próprio, alcance, área), até 6 efeitos
    (dano, cura, Block, estado, bónus contra estado) e escala por atributo, com
    pré-visualização do texto.
- Todas as ações do admin ficam em `world_events` (`admin.*`).
- Testes: 6 unitários (game-core), 5 de integração (servidor), 2 e2e.
- Docs: CHANGE_MAP ("Admin e conteúdo personalizado"), DECISIONS ADR-044,
  DATABASE, ARCHITECTURE §9, ROADMAP, DEPLOY_RAILWAY, `.env.example`.

### #42 — 2026-11-21 — Juntar ao main o trabalho das outras sessões

**Pedido:** "Dá commit a tudo e puxa tudo para o main. E a funcionar no
Railway." / "Não deste commit às alterações do inventário e isso que pedi?" —
o trabalho de outras sessões estava em ramos que nunca chegaram ao `main`.
Escolhidos pelo dono: inventário, cartões de itens, hex + chat + 2 espaços,
ferramentas de admin (o ramo de reorganização dos docs, de manhã, ficou de fora).
**Resultado:**

- Juntados os ramos: cartões de itens (#37, #38), perfil com tabs e inventário
  (#39), entrar no hex + chat + 2 espaços (#40), admin (#41; era o #32 no ramo).
  Pedidos, decisões (D62–D73), valores provisórios (A67–A78) e ADRs
  (041–044) renumerados para não colidir.
- Cartão do item + inventário novo: o cartão passou a ser a caixa que aparece
  ao passar o rato num item (raridade com cor, requisitos, efeitos bónus,
  runas); a mochila e os espaços mostram o contorno da raridade.
- Admin com os espaços novos: armaduras head/body/feet; acessórios = anel
  (ring1/ring2) ou pendente; alcances com as 4 posições; skill ensinada pelo
  admin fica logo preparada no 1.º espaço livre; habilidades dadas por uma
  arma do admin aparecem em "From your weapons".
- Migração do admin renumerada: `0012_admin_custom_content.sql` (era 0009).
- Testes: 101 unitários, 76 de integração, 19 web, 11 e2e.

### #43 — 2026-11-21 — País de origem, AP, terreno, Rifts no mapa, world boss

**Pedido:** criação de personagem mais curta com país de origem (começa na
capital); kits: espada, arco, adaga ou Fireball de nível 1. Sistema de AP para
andar (máx. 120, +10 por hora real; o custo por hexágono não interessa para
já). Perder um Rift: −1 a 3 % de durabilidade. Sem mecânica de Dodge; o
"Block" passa a chamar-se Dodge. Admin com o email do dono; máx. 2
personagens. Rifts em hexágonos específicos, mais difíceis e com mais Threat
para o centro da zona neutra. World boss que vagueia na zona neutra, muito
difícil (meses), com leaderboard das parties por dano, temático por época.
"Menos browser": sem o menu do botão direito. Hexágonos de floresta, rio,
minas… onde se fazem as profissões.
**Perguntas feitas:** nome Block/Dodge (→ Block passa a Dodge), arma do
Fireball (→ varinha), formato da luta com o boss (→ até a party cair, 1 por
dia), movimento (→ clicar em qualquer hexágono, paga AP × distância).
**Decisões:** D74–D84; valores provisórios A79–A90; ADR-045, ADR-046.
**Resultado:**

- Criação: nome, país (3 cartões com a cor do país), kit (4) e aparência;
  personagem nasce na capital; Fireball aprendida e preparada no kit dela.
- AP: `currentAp` calculado a partir do valor guardado e da hora;
  `POST /api/characters/:id/move`; o mapa tem "Travel here · N AP"; a barra de
  cima mostra o AP; os outros jogadores veem a viagem (`player.moved`).
- Mapa: terreno com desenho (árvores, picos, água), 14 entradas de Rift com o
  tier (T1–T5), o world boss; o ecrã do hexágono diz o que se pode fazer lá.
- Rifts: só se entra (solo ou lobby) estando no hexágono; o tier aumenta a
  vida e o dano dos inimigos, a Threat inicial e a reputação.
- Profissões de recolha só no terreno certo (a página diz onde).
- World boss: tabelas `world_bosses` / `world_boss_attempts` (migração 0013),
  `/api/world-boss`, página com vida, leaderboard e lutar (sozinho ou lobby).
- Combate: sem esquiva aleatória; Block → Dodge nos textos; perder um Rift
  tira 1–3 % de durabilidade.
- Admin: o email do dono é sempre admin (hash no código, não aparece no
  repositório público). Sem menu do botão direito nem seleção de texto fora dos campos.
- Equilíbrio: sem Dodge a média a solo desceu para 35 % e o corpo a corpo ficou muito fraco (A91, por decidir).
- Testes: 111 unitários, 83 de integração, 20 web, 11 e2e.

### #44 — 2026-11-21 — Equilíbrio, Agilidade no Dodge, recompensa da época, inimigos novos e ícones

**Pedido:** "1. Equilibra os inimigos. 2. Agilidade pode dar também mais dodge
value na ação de dodge. 3. Sim, vai ter recompensa no fim da época para a party
que deu mais dano. 4. Mantém assim." Criar mais inimigos com mecânicas únicas
nos Rifts; os efeitos com ícones como o Slay the Spire, também nos poderes.
"Há algumas armas que escalam com agilidade, como as daggers, acho."
**Decisões:** D85–D88; valores provisórios A92–A96.
**Resultado:**

- 7 inimigos novos com mecânicas próprias (dreno, espinhos, buffs e curas,
  invocação, rastilho/explosão, intangível, ritual) em 5 salas novas e 2 elites;
  a mecânica de cada um aparece na lista de inimigos do combate.
- Estados novos no motor: Força, Espinhos, Intangível, Ritual, Rastilho;
  efeitos de dreno e invocação.
- Ícones (estilo Slay the Spire) nos estados das unidades, nas intenções dos
  inimigos, no Dodge, nos poderes da barra e na ficha (aba Abilities).
- Agilidade: +1 de Dodge por cada 2 pontos na ação Dodge.
- Equilíbrio: média a solo 51 % (era 35 %), corpo a corpo de volta ao jogo (A92).
- World boss: fim da época (data ou morte do boss) dá a recompensa à party com
  mais dano, uma vez (migração 0014).
- Armas com Agilidade: adagas (principal Agilidade + Precisão), espada
  (Força + Agilidade) e arco (Precisão + Agilidade) — já era assim.
- Testes: 116 unitários, 84 de integração, 20 web, 11 e2e.

### #45 — 2026-11-21 — Mais tipos de arma

**Pedido:** "Adiciona também mais weapon types. Temos muitas: lance, dagger, bow,
crossbow, sword, moonstar, greatsword, greataxe, handaxe, hammer, greathammer, e
mais. Pensa tu."
**Decisões:** D89; valores provisórios A97.
**Resultado:**

- 8 tipos novos no catálogo, cada um com ataque básico e um poder próprio, e uma
  arma de cada (Iron Greatsword, Bearded Greataxe, Hand Axe, War Hammer, Great
  Maul, Morning Star, Knight's Lance, Light Crossbow), que caem nos Rifts.
- Mecânica nova: dano extra contra quem tem Dodge (besta).
- Desenhos (provisórios) no personagem para as armas novas e para lança, maça e
  varinha, que ainda não tinham; ícones das habilidades.
- Simulador com as armas novas; afinadas para 43–63 % a solo.
- Testes: 118 unitários, 84 de integração, 20 web, 11 e2e.

### #46 — 2026-11-21 — Uma arma por atributo e por par de atributos

**Pedido:** "Tem que haver uma arma para cada atributo e uma arma de combinação
entre 2 atributos para todos os atributos. E cada arma tem 2 poderes."
**Pergunta feita:** o ataque básico conta? (→ "2 no total": básico + 1 poder).
**Decisões:** D90; valores provisórios A98–A99.
**Resultado:**

- 21 tipos de arma: 6 de um atributo e 15 de dois, cada combinação uma só vez
  (o teste garante-o). Armas existentes redistribuídas; 4 novas: Cetro
  (Vontade), Chakram (Agi+Int), Foice (Agi+Von), Funda (Pre+Von).
- Cada arma tem só o ataque básico + 1 poder; lança curta, maça e varinha
  ganharam um poder (Skewer, Stagger, Focused Bolt).
- Itens novos (Oak Scepter, Rune Chakram, Reaper Scythe, Leather Sling) nos
  saques dos Rifts; desenhos e ícones provisórios.
- Simulador com 21 builds; danos afinados (A99).
- Testes: 120 unitários, 84 de integração, 20 web, 11 e2e.

### #47 — 2026-11-21 — Muitas skills, livres e com requisitos

**Pedido:** "Cria uma data de poderes/skills. Uns com requisitos de atributo e
outros livres (com coerência). Dar buffs, debuffs, poderes, dano, cura, etc.
Status change. Espada rotativa. Investida. Funciona como spells."
**Decisões:** D91; valores provisórios A100–A101.
**Resultado:**

- 34 skills em `content/skills.ts` (livres; Força; Agilidade; Precisão;
  Resistência; Intelecto; Vontade; dois atributos).
- Livros de skill (um por skill) nos saques dos Rifts; ler o livro (duplo
  clique) ensina a skill se os atributos de base chegarem, prepara-a e gasta o
  livro (`POST /api/characters/:id/items/:itemId/use`).
- Estado novo Regeneration e efeito de purificar; o tooltip do livro mostra os
  ícones dos efeitos e os requisitos.
- Testes: 122 unitários, 86 de integração, 20 web, 11 e2e.

### #48 — 2026-11-21 — Como dar coisas ao meu personagem (admin)

**Pedido:** "Como spawno coisas para o meu personagem, visto que sou admin?"
**Resultado:**

- Explicado o painel `/admin` (botão "Admin" no ecrã de escolha de personagem
  → separador Characters → "Give item" / "Teach ability").
- O painel passou a listar também os livros de skill, consumíveis e materiais
  ("Give item") e as 34 skills ("Teach ability"); antes só tinha equipamento e
  habilidades de armas/inimigos.

### #49 — 2026-11-21 — Sistema de reputação

**Pedido:** "Derrotar um Rift dá X reputação, derrotar a segunda vez dá menos, e
depois ainda menos. E depois não dá nada. O equipamento (enquanto equipado),
quanto melhor for, mais reputação dá. Depois também vai haver outras formas
relacionadas com profissões."
**Decisões:** D92–D93; valores provisórios A102–A103.
**Resultado:**

- `packages/game-core/src/reputation.ts`: fatores por vitória (100/50/25/0 %) e
  bónus do equipamento; o servidor conta as vitórias anteriores no mesmo Rift.
- O fim do Rift mostra "time #2: 50 %, gear +12 %"; a ficha mostra o bónus.
- Reputação das profissões: fica para depois (ROADMAP).
- Testes: 124 unitários, 86 de integração, 20 web, 11 e2e.

### #50 — 2026-11-22 — AP, drops, ouro, cidade (loja, armazém, ferreiro), skills, slots, ecrãs

**Pedido:** viagens a gastar muito AP; popup com os drops e drops proporcionais
ao tier; entrar num Rift gasta AP (2); pesquisa no inventário; armazém e lojas
gerais nas cidades; ferreiro estilo Metin2 com Pergaminho da Bênção e materiais
por família de +4 a +10; dinheiro nos Rifts; sem separador "Rifts"; ecrãs do
mesmo tamanho. Depois: subir o nível de uma skill lendo o livro de novo;
inventário com limite de 20; tooltips nos atributos; slots de cinto e cara.
**Decisões:** D94–D101; valores provisórios A104–A110.
**Resultado:**

- AP: 1 por hexágono; 2 para entrar num Rift (erro `NOT_ENOUGH_AP`).
- Drops: raridade pelo tier; ouro nos Rifts; popup com cartões coloridos por
  raridade nas salas de saque e no fim do Rift.
- Cidade (`/city/shop|storage|blacksmith`, só em capitais): loja geral,
  armazém, ferreiro. A melhoria de armas saiu da profissão de ferreiro (passou
  para o ferreiro da cidade), para não haver dois sistemas iguais.
- Mochila: 20 espaços, pesquisa por nome; o saque que não cabe vai para o armazém.
- Skills sobem até nível 5 com livros repetidos; nível visível na aba Abilities.
- Slots novos: cinto e cara (Leather Belt, Bone Mask nos saques e na loja).
- Tooltips nos atributos (gerados das regras reais).
- Todos os ecrãs usam a largura toda.
- Migração 0015 (ouro, armazém, nível das skills).
- Testes: 124 unitários, 90 de integração, 20 web, 11 e2e.

### #51 — 2026-11-22 — Profissões e economia: análise de arquitetura e Fase 1

**Pedido:** especificação longa "Professions & Economy" (secções 1–21): não
duplicar sistemas; analisar a arquitetura primeiro e propor modelos, endpoints,
serviços, interface e um plano por fases; depois implementar a Fase 1 por
inteiro e testar (15 profissões, Mastery independente, desbloqueio de receitas,
interface das profissões, ferramentas e requisitos; §21 atributos BASE).
**Decisões:** D102–D106; valores provisórios A111–A116; ADR-047.
**Resultado:**

- Análise e plano em `docs/PROFESSIONS_ARCHITECTURE.md` (o que existe e se
  reaproveita, conflitos, modelo de dados, endpoints, serviços, interface,
  fases 1–6).
- 15 profissões; Farming e Medicine foram fundidas (A111); Crafter faz as
  ferramentas; Scribing faz pergaminho, tinta e pergaminhos em branco.
- Mastery em 6 ranks com queda por complexidade; receitas bloqueadas até ao rank.
- Ferramentas como itens (básicas e finas), precisas para recolher; filtro
  "Tools" na mochila e tooltip com tipo, tier e rank.
- Bónus dos atributos BASE por profissão (só no servidor, com limite).
- Ecrã com secções Gathering Mastery / Crafting Mastery: rank, progresso,
  ferramenta, atributos, estatísticas, recursos, receitas, histórico,
  encomendas (fase 4). Perfil de outros jogadores em
  `/professions/inspect/:nome` (caixa "Inspect" e link nos amigos).
- Migração 0016 (ranks, estatísticas, ids antigos, ferramentas para todos).
- Testes: 133 unitários (game-core), 93 de integração, 20 web, 11 e2e.

### #52 — 2026-11-22 — Profissões: Fase 2 (nós, regeneração, AP, qualidade) e armazém

**Pedido:** "fazer atividades de profissão requer AP ou tempo real"; avançar
para a Fase 2; pesquisa, filtro e arrastar-e-largar no armazém.
**Decisões:** D107–D108; valores provisórios A117–A119; ADR-048.
**Resultado:**

- Recolher gasta 2 AP por tentativa (sem espera); criar continua com tempo
  real e sem AP.
- Nós de recursos em cada hexágono de recolha (pobre/normal/rico), partilhados
  por todos os jogadores; esgotam-se e regeneram com o tempo (como o AP, sem
  tarefas no worker). Ecrã mostra quanto resta e quando volta.
- Qualidade dos materiais recolhidos (Poor … Exceptional) pela riqueza do nó e
  pela Mastery; pilhas separadas por qualidade; ponto colorido no ícone e
  linha "Quality" na tooltip.
- Armazém: pesquisa por nome, filtros (All, Gear, Materials, Consumables,
  Tools) e arrastar itens entre a mochila e o armazém.
- Migração 0017 (`resource_nodes`, `items.grade`).
- Testes: 140 unitários (game-core), 95 de integração, 20 web, 12 e2e.
- Também pedido (próximo, #53): skills com níveis 1–10, M1–M10, P (D109);
  "o jogo visualmente está meio estranho" — falta saber o quê em concreto.

### #53 — 2026-11-22 — Skills com níveis 1–10, M1–M10, P

**Pedido:** "as skills têm que ser repensadas" — o Expose Weakness em nível 2
não acrescentava nada; fracas em nível baixo e a melhorar; níveis 1…10,
M1…M10, P. (Também pedido nesta altura e na fila: tooltip de comparação no
ferreiro; Rifts a mudar todos os dias, mais Rifts e pirâmide de ameaça;
guildas; trabalhos de profissão por tempo ou AP. "O jogo visualmente está meio
estranho": perguntado o quê em concreto.)
**Decisões:** D109; valores provisórios A120.
**Resultado:**

- 21 níveis com nomes 1–10, M1–M10, P; cada livro repetido sobe um nível.
- Todos os números das skills crescem a cada nível (testado para as 35 skills
  e os 20 passos): dano, cura, Dodge e valores dos estados; a partir de M1 e
  em P os estados duram mais uma ronda (o Stun não).
- Mark e Weaken passaram a ter força (25 % no nível 1, até 75 % em P): o
  Expose Weakness melhora a cada nível.
- A ficha mostra os números do nível (com uma casa decimal) e "Lv M3", etc.
- Testes: 145 unitários (game-core), 95 de integração.

### #54 — 2026-11-22 — Ferreiro: tooltip com a diferença do upgrade

**Pedido:** no ferreiro, ao fazer um upgrade, mostrar a diferença entre a arma
atual e o que o upgrade vai fazer.
**Resultado:** ao passar o rato sobre a arma no ferreiro aparece "Arma → +N":
dano base atual → depois (ganho a verde), bónus das habilidades da arma
(+0 % → +10 %), a probabilidade e o aviso de quebra, e o cartão completo da
arma depois do upgrade. Servidor: `CityDto.upgrades[id].compare` e `preview`.
Testes: `city.test.ts`, e2e "city storage".

### #55 — 2026-11-22 — Rifts diários, mais Rifts e pirâmide de ameaça

**Pedido:** os Rifts mudam todos os dias de posição e de ameaça ("reset");
mais Rifts, alguns já dentro dos territórios; mais de ameaça baixa (pirâmide).
**Decisões:** D110; valores provisórios A121.
**Resultado:** a disposição dos Rifts deriva do dia (UTC) — nada guardado, o
servidor e o browser calculam o mesmo. 30 Rifts por dia em pirâmide; T1–T2
podem abrir nas nações; os mais altos ficam no fundo das Riftlands. O id do
Rift inclui posição, tier e dia: uma corrida ou lobby de ontem continua a
funcionar, mas já não se pode entrar num Rift fechado ("Rifts move every
day"). Ids antigos continuam válidos. Testes: `world-systems.test.ts`.

### #56 — 2026-11-22 — Trabalhos de profissão por tempo real ou por AP

**Pedido:** em vez de andar aos cliques, escolher quanto tempo real gastar
num trabalho (os itens chegam no fim) ou quanto AP gastar (dá logo tudo).
**Decisões:** D111; valores provisórios A122.
**Resultado:** cada receita tem "Attempts", "Now · N AP" e "Wait · tempo".
Em AP resolve tudo de uma vez (a recolha pára se o sítio esgotar e só cobra
as tentativas feitas). Em tempo real fica uma faixa "Working … left"; quando
acaba, o ecrã volta a ler e mostra o resultado ("Job done", botão OK). A
Mastery sobe entre tentativas. Tabela `profession_jobs` (migração 0018),
resolvida quando é lida (sem tarefas no worker). Testes: 3 de integração novos
e passo no e2e de profissões.

### #57 — 2026-11-22 — Guildas

**Pedido:** sistema de guildas com no máximo 16 membros; reputação da guilda
ganha por fazer coisas em guilda (raids, Rifts…); escolher ícone e cor;
armazém da guilda; o líder convida e expulsa membros; comprar um terreno de
guilda, etc.
**Decisões:** D112; valores provisórios A123.
**Resultado:** separador "Guild" no menu de baixo. Sem guilda: convites
(Join/Decline) e fundar (nome, 12 ícones, 10 cores, 500 ouro). Com guilda:
emblema redondo na cor da guilda, reputação, membros (convidar por nome,
expulsar, passar a liderança, sair), banco de ouro, terreno (o líder compra o
hexágono onde está), armazém partilhado com pesquisa. A reputação cresce
quando ≥ 2 membros vencem um Rift juntos. Tabelas `guilds`, `guild_members`,
`guild_invites`, `guild_items` (migração 0019). Testes: `guilds.test.ts`
(5) e e2e "guild". Ainda por fazer: edifícios no terreno (oficinas privadas,
fase 5 das profissões), marcas das guildas no mapa, chat da guilda.

### #58 — 2026-11-22 — Jogo mais coerente e bonito (referência visual)

**Pedido:** "tornar o jogo mais visualmente coerente e mais bonito", com uma
imagem de referência (interface RPG premium) e uma folha de ícones de efeitos
(redondos, com gradiente). Depois do commit, se faltarem tokens, agendar para
continuar sozinho.
**Decisões:** D113.
**Resultado:** tema novo `apps/web/src/styles/theme.css` (carregado por último)
e tokens dourados (`--gold-1…4`, molduras, accent): painéis quase opacos com
moldura dourada fina e cantos ornamentados; títulos dourados; botões escuros
com moldura dourada e principais em dourado antigo; campos de texto escuros;
barra de cima, ações do hub (medalhão redondo) e menu de baixo com o mesmo
estilo; ícones de skills e de efeitos redondos com gradiente da cor e símbolo
branco (como a referência); emblemas das guildas iguais. Arte continua
PLACEHOLDER. Testes: os 13 e2e (incluindo "screens fit every screen size").

### #59 — 2026-11-22 — Sem scroll, inventário/armazém/loja em grelha, ficha compacta

**Pedido:** páginas sem scroll (só dentro das caixas); armazém em grelha (não
em lista); organizar o inventário arrastando (fica na posição), juntar e
dividir pilhas, botão de ordenar (tipo Baldur's Gate); armazém com 80 espaços
(depois pagar para abrir mais); ficha do personagem mais compacta; loja em
grelha com pesquisa e filtro; o AP do topo não atualizava; valores dos poderes
sem decimais (arredondar para baixo). Também pedido e na fila: tooltips todas
como a da arma com valores e palavras-chave coloridos; mercado de jogadores.
**Decisões:** D114–D116, D118; valores provisórios A125.
**Resultado:**

- Cada item tem posição (`items.slot`, migração 0020) na mochila (20) ou no
  armazém (`characters.storage_slots`, 80). API `POST /characters/:id/items/move`
  (mover, dividir, juntar, trocar, tirar equipamento para uma posição) e
  `/items/sort`. Entre mochila e armazém só numa capital.
- Grelha partilhada `ItemGrid` na ficha, no armazém e na loja; pesquisa e
  filtros escurecem o que não corresponde (nada muda de sítio); Shift ao
  largar abre a janela de dividir.
- Loja: grelha de ofertas com preço e grelha da mochila para vender.
- Nenhuma página com scroll (o teste e2e dos tamanhos de ecrã verifica-o em
  13 ecrãs × 6 tamanhos); a ficha ficou mais pequena e cabe no ecrã.
- O AP no topo segue logo as ações que o gastam.
- Poderes: números inteiros, arredondados para baixo.
- Limite de pedidos configurável (`RATE_LIMIT`, 300/min; o e2e usa mais).

### #60 — 2026-11-22 — Rifts maiores e fogueiras raras

**Pedido:** Rifts com dimensão 10–20 (pelo tier) e fogueiras bem mais raras:
máximo 3 num fácil, mínimo 1. "Está muito fácil fazer os Rifts."
**Decisões:** D117; valores provisórios A124.
**Resultado:** cada entrada no mapa usa `mapTemplateForTier(tier)`: percursos
de 10 a 20 salas; nenhum percurso passa por mais fogueiras do que o limite
do tier (validado na geração, `maxOnAnyPath`); a fogueira antes do boss fica
sempre. Testes: `rift-size.test.ts` (5 tiers × 15 mapas).

### #61 — 2026-11-22 — Tooltips iguais e valores coloridos

**Pedido (em #59):** havia várias tooltips diferentes; todas deviam seguir a
lógica da tooltip da arma; valores e palavras-chave com cor diferente.
**Resultado:** um só aspeto para todas as tooltips (itens, skills na ficha e
no combate, atributos, ícones de efeitos — estes deixaram a tooltip do browser
e passaram a ter um cartão); componente `Rich` (`shared/ui/Rich.tsx`) pinta
números/percentagens a dourado e palavras-chave por tipo (atributos, estados,
físico/mágico/à distância, Focus, Mana, HP…). Estilos em `theme.css`.

### #62 — 2026-11-22 — Itens com nome e armaduras Light/Medium/Heavy

**Pedido:** itens "named": uma espada base só tem o dano, mas há ~10 espadas
diferentes com um bónus extra fixo que também sobe com +1…+10; o mesmo para
os acessórios. Armadura com 3 tipos base (Light, Medium, Heavy) e versões com
nome (ex. Dragon Heavy Armor: +X Armor, −3 Agility, quem te acerta corpo a
corpo fica com "ignite"). Mais um filtro de procura. Depois: artefacto com a
lista das armas e das skills; commit a tudo.
**Decisões:** D119; valores provisórios A126.
**Resultado:** `content/named.ts` (47 itens com nome sobre os itens base;
efeitos fixos do catálogo de efeitos, que crescem com o upgrade); efeito novo
"quando te acertam corpo a corpo" (`whenHit`: Burn/Bleed no atacante); 6
armaduras novas (Cloth Robe, Plate Cuirass, Chain Coif, Iron Helm, Chain
Boots, Iron Greaves) e classes nas existentes; tooltip com "Named · base",
efeitos fixos e classe da armadura; filtro "Named" e pesquisa pelo tipo base;
itens com nome e armaduras novas no saque dos Rifts. Testes: `named.test.ts`.

### #63 — 2026-11-22 — Mercado de jogadores

**Pedido:** Player Market: o jogador deixa lá o item, define o preço e fica
até alguém comprar; limite de 20 itens por jogador; só fica à venda no
mercado do hexágono em questão (cidades/aldeias).
**Decisões:** D120; valores provisórios A127.
**Resultado:** separador "Market" na cidade (e ação no hub): grelha do que se
vende nesta cidade (preço, vendedor, comprar ou "Take back" se for teu),
grelha da mochila para escolher o item e o preço, e a lista dos teus itens à
venda em todas as cidades. Tabela `market_listings` (migração 0021); rotas
`/characters/:id/market` (+ `list`, `buy`, `cancel`). Testes: `market.test.ts`
(4) e passo no e2e. Também neste pedido: artefacto "Living Realms Arsenal" com
todas as armas, itens com nome, armaduras e skills (níveis 1, 10 e P).

### #64 — 2026-11-22 — Revisão de todas as páginas (proporções, popups, clareza)

**Pedido:** as janelas estavam desproporcionadas (a loja é mais importante do
que a mochila de 20 espaços); rever todas as páginas, incluindo as dungeons,
para serem coerentes e óbvias (ex. uma sala de desafio aparecia no canto em vez
de ser um popup à frente de tudo); o mais "user friendly" possível.
**Decisões:** D121.
**Resultado:**

- Loja, mercado e armazém: o painel principal (ofertas, itens à venda, armazém)
  à esquerda e a encher o espaço; a mochila numa coluna compacta à direita
  (o armazém passou para a esquerda). As grelhas principais enchem a largura.
- Ficha: o boneco e os atributos ocupam o espaço; o inventário é uma coluna
  compacta (como na loja).
- Rifts: eventos/desafios, salas de saque, fogueiras e salas secretas abrem
  num popup centrado à frente do mapa (antes ficavam no painel do canto).
- Profissões: cada receita diz porque não se pode fazer agora (ir a um rio,
  falta a ferramenta, faltam materiais, sítio esgotado, trabalho a decorrer).
- Amigos, world boss e fundar guilda: largura legível e centrada em vez de
  caixas de 1900 px quase vazias.

### #65 — 2026-11-22 — Tooltip das armas mais clara; dano só físico ou mágico

**Pedido:** a tooltip do item era confusa — o "13–16" era o dano já com os
meus atributos? Mostrar o dano base e o dano real quando equipado; tirar a
descrição ("Balanced…") mas dizer que é dano físico; "Grants" com os ícones
das habilidades. Depois: não há dano "ranged" (ou é físico ou é mágico); e o
"Scales with" tem de ficar.
**Resultado:** a tooltip das armas mostra "Damage type", "Base damage" (da
arma, com o upgrade), "With your attributes" (o teu dano real com os teus
atributos totais), "Scales with" e "Basic attack"; upgrade só quando há; as
runas só quando há espaços desbloqueados; "Abilities while equipped" com os
ícones e nomes; a descrição das armas base saiu (as das armas com nome ficam).
"Ranged" passou a ser só a forma do ataque: o dano mostra-se sempre como
físico ou mágico (`damageTypeLabel`), como já era no cálculo (a Armadura
reduz o dano à distância).

### #66 — 2026-11-22 — Livros por nível e leitura que pode falhar

**Pedido:** para subir uma skill de nível são precisos cada vez mais livros:
nível 1 = 1 livro, 2 = 2, 3 = 3 … 10 = 10, M1 = 11 … M10 = 20, P = 21; e a
leitura tem probabilidade de falhar.
**Decisões:** D122; valores provisórios A128.
**Resultado:** ao ler o livro de uma skill que já tens, são precisos (e
gastos) N livros para chegar ao nível N; a probabilidade desce com o nível;
se falhar, a skill fica no nível e os livros perdem-se. A aba Abilities e a
tooltip do livro dizem quantos livros e que probabilidade tem o próximo
nível; depois de ler aparece o resultado (verde ou vermelho). Testes:
`skill-levels.test.ts`, `character-sheet.test.ts`.

### #67 — 2026-11-22 — Lista de especiais por tipo de equipamento

**Pedido:** criar uma lista de especiais inspirada em MOBAs, MMORPGs e Path of
Exile, para cada tipo de equipamento: Weapon, Head, Face, Pendant, Body, Belt,
Boots, Ring (alguns especiais podem repetir-se entre tipos).
**Decisões:** nenhuma — é uma **proposta** à espera do dono (perguntas no fim
do documento). Nada implementado em código.
**Resultado:** `docs/EQUIPMENT_SPECIALS.md`: pool partilhada (🔁) + lista por
slot com id, nome, efeito, intervalo provisório e inspiração; marca o que já
existe em `affixes.ts` (✅), efeitos só para itens com nome (⭐) e utilitários
fora do combate (🧭).

**Revisão (mesmo dia):** o dono esclareceu que queria bónus simples por tipo de
item, ao estilo das tabelas do Metin2 (pool fixa por slot, cada bónus com uma
escada de valores), adaptados ao jogo. `docs/EQUIPMENT_SPECIALS.md` foi
reescrito: catálogo Attack / Resistance / Other com valores T1–T5, matriz de
que bónus pode sair em cada slot (Weapon, Head, Face, Pendant, Body, Belt,
Boots, Ring, Off-hand), runas como bónus 6 e 7, e perguntas (famílias de
inimigos, tier do valor, defesas por família de arma, bónus de economia,
limites). Continua a ser só proposta.

**Revisão 2 (mesmo dia):** o dono aceitou as famílias de inimigos (D123) e pediu
ideias do Path of Exile (wiki de armas). A wiki não abriu a partir do ambiente
(o Cloudflare bloqueia pedidos automáticos), por isso a secção nova foi escrita
a partir do conhecimento geral do PoE: implícito por tipo de arma, divisão
prefixo/sufixo (máx. 3 bónus de ataque), bónus novos (dano local, dano plano,
+níveis de skill, vida/mana/Focus ao matar, dano ao longo do tempo,
penetração, Chill, Blind, Impale…), uma mão vs duas mãos vs dual wield, e ideias
de crafting (bancada, materiais para rerolar/acrescentar, bónus bloqueado,
"veiled", corrupção, bónus por Rift). Ambiente novo `the-living-realms` com
acesso às wikis do PoE.

**Revisão 3 (mesmo dia):** respostas do dono registadas em D124 (runas, sem
bónus fixo por tipo de arma, 5 bónus aleatórios da pool do slot, todos os bónus
novos do PoE com estados novos, dual wield com mais dano, materiais de caça /
profissões / drops). Documento atualizado: coluna de slots nos bónus do PoE,
Chill/Blind com resistências, implícito por tipo de equipamento como proposta.
Em aberto: tier do valor, defesa por família de arma (explicada), bónus de
economia, limites, matriz, duas mãos ×1,5, lista de materiais.

**Implementação (mesmo dia):** o dono respondeu às últimas perguntas (D125) e
pediu para implementar. `content/affixes.ts` reescrito: ~75 bónus em Attack /
Resistance / Other, cada um com 5 tiers e a lista de slots onde pode sair
(`GEAR_SLOTS`, `gearSlotOf`, `poolFor`, `affixValueRange`, `rollItemAffixes`);
o valor vem do tier do Rift; duas mãos ×1,5 no ataque; armas só rolam o seu
atributo primário/secundário. Famílias de inimigos em `ENEMIES.family`
(`ENEMY_FAMILIES` em shared). Motor de combate: dano vs família, vs bosses,
vs estados, skill/ataque básico/arma, dano adicionado físico/mágico,
piercing, penetração, Culling Strike, Impale, roubo de vida/mana, vida/mana/
Focus/Strength ao matar, devolver Focus, defesa física/mágica, resistência a
bosses/humanoides/jogadores, block, reflect, dano pago com Mana, guarda com
HP cheio, resistência a estados, regeneração de HP e Mana, +níveis de skill;
estados novos Chill, Blind e Impale (ícones e cores). Duas armas de uma mão =
mais dano. Ainda não: runas como bónus 6 e 7 (não há itens de runa), bónus
fixo por tipo de equipamento, crafting. Testes: `affixes.test.ts` (pools,
tiers, duas mãos, combate), `named.test.ts`, `character-sheet.test.ts`.

### #68 — 2026-11-22 — Deitar itens fora em aventura

**Pedido:** tem de haver uma forma de largar itens quando se está em aventura:
na ficha do personagem, clicar com o botão direito no item e escolher "Drop".
**Decisões:** valores provisórios A130 (o item desaparece de vez; só da mochila;
funciona em qualquer lado).
**Resultado:** botão direito num item da mochila abre um menu (Equip / Read e
Drop); "Drop" pede confirmação (com a quantidade, se for uma pilha). Rota
`POST /characters/:id/items/:itemId/drop` e `dropItem` no servidor. Testes:
`character-sheet.test.ts` ("dropping items") e passo no e2e.

### #69 — 2026-11-22 — Revamp visual total ao estilo Darkest Dungeon

**Pedido:** análise geral; a interface estava "horrível e inconsistente". Revamp
total do aspeto ao estilo Darkest Dungeon (imagem de referência), mantendo ou
melhorando as mecânicas. Durante o trabalho o dono acrescentou: (1) vai fazer o
HUD ele próprio — por agora um placeholder o mais decente possível; (2) mudar a
dungeon: em vez do mapa estilo Slay the Spire, escolher entre caminhos
Esquerda / Meio / Direita sem saber o que há; ao escolher aparece o que é
(tesouro, inimigos, …); (3) personagens vistos meio de lado (placeholders por
agora); (4) tudo mais user friendly, sem scrolls estranhos, dimensões adequadas;
(5) liberdade total para mudar páginas e menus incoerentes.
**Perguntas e respostas:** redesenhar os personagens ao estilo DD (sim, substitui
o chibi de D32); layout de combate DD (sim).
**Decisões:** D126–D130; provisórios A131–A134.
**Resultado:**

- Sistema visual novo (`tokens.css`, `theme.css` reescrito, ADR-050): paleta
  negro/osso/sangue/tocha, grão de pedra, molduras de ferro com rebites, botão
  principal vermelho-sangue, fontes Grenze Gotisch + Alegreya/Alegreya SC (saem
  Cinzel e Alegreya Sans). Todos os fundos "frios" (azul/roxo) dos CSS passaram
  para tons quentes; mapa-mundo e cores dos países dessaturados.
- Cenários novos em tinta: fundo (lua, mansão em ruínas, bosque morto, campas,
  nevoeiro), cidade e campo do hexágono.
- Personagens e os 13 inimigos redesenhados (contorno, sombras duras, ¾).
- Combate: corredor de pedra com tochas (fenda vermelha no boss), figuras
  maiores, barras de vida duras, HUD em baixo (herói · habilidades + leitura ·
  unidade apontada + End turn), log em gaveta, faixa de revelação da sala.
- Dungeon por portas (`RiftDoors.tsx`, ADR-051): o servidor deixa de enviar o
  tipo das salas onde ainda não se entrou; no máximo 3 portas; caminho já
  percorrido e "sala X de N" por cima das portas.
- Usabilidade: navegação Character · World · Here · Crafts · Allies (Amigos e
  Guilda juntos), recursos do topo com rótulo (Reputation, Gold, Action points,
  Online), cabeçalho igual em todas as páginas (`PageHeader`: título + uma frase
  a explicar o sítio), guia "próximo passo" para quem começa, página Rifts em
  duas colunas, painéis já não ficam esmagados com scroll próprio (a página
  rola uma vez se for preciso), barra de topo numa linha no telemóvel, nomes das
  unidades escondidos no telemóvel (não se sobrepõem), ficha com o herói maior.
- Corrigido: título "The Living Ri" cortado no login.
- Testes: `rift.test.ts` (tipos escondidos, ≤ 3 portas), `rifts.test.ts`, e2e
  (portas, Allies → Guild).

### #70 — 2026-11-23 — Salas que bloqueiam, ecrãs pequenos e flickering

**Pedido:** algumas salas fazem soft block (o tesouro, por exemplo); muitas
páginas estão mal em ecrãs pequenos; demasiado flickering entre cenas e ecrãs,
as coisas mudam de sítio — incomoda imenso.
**Causas encontradas:**

- Bloqueio: as janelas das salas (tesouro, campsite, eventos, segredos) ficavam
  dentro de uma caixa com `transform`; o `position: fixed` passava a contar a
  partir dessa caixa e o botão "Continue" ficava fora do ecrã (y = 981 num
  ecrã de 844).
- Saltos: o fundo mudava de brilho com transição em cada página; "Character"
  saía do ecrã de jogo (barra de topo e navegação desapareciam); a fonte
  trocava depois de carregar; o cartão de atividade / próximo passo aparecia
  depois e empurrava os botões do hexágono; a barra de scroll a aparecer
  encolhia a página; nevoeiro e nuvens do fundo a deslizar.
- Ecrãs pequenos: caixas pequenas com scroll próprio dentro da página (lista
  de profissões, ação do hexágono, atributos); tochas do combate atrás das
  cabeças em ecrãs baixos.
  **Resultado:**
- `shared/ui/Modal.tsx`: as janelas abrem num portal no `<body>` — nada as pode
  prender. Teste e2e novo (sala de tesouro num telemóvel: o botão fica dentro
  do ecrã e a corrida continua); confirmado que falhava com o código antigo.
- Ficha do herói dentro do jogo: rota nova `/hero` (mesma barra de topo e
  navegação); `/characters/:id` fica para a lista de personagens.
- Fundo com um só escurecimento e parado; fontes carregadas antes do primeiro
  desenho (máx. 1,5 s); espaço da barra de scroll reservado; números com
  largura fixa; pílula de AP com lugar reservado; cartões que chegam depois
  ficam por baixo das ações. Medido com o "layout shift" do browser a navegar
  pelas 5 entradas: ~0.
- Ecrãs estreitos (≤ 900 px) ou baixos (≤ 750 px): a página rola uma vez, as
  caixas ficam com a altura natural; profissões viram uma fila de botões a
  deslizar; hexágono com cena, ações e chat em sequência.
- Combate: tochas mais altas e mais juntas; entrar e sair de uma luta é um
  fade curto em vez de um corte com o palco vazio.

### #71 — 2026-11-23 — Monstros e Rifts mais variados e mais difíceis

**Pedido:** os monstros e Rifts estão monótonos e com pouca variedade; precisa de
monstros mais diferenciados e alguns difíceis — está (ou parece) muito fácil.
**Análise:** havia um único modelo de Rift para todos os tiers (as mesmas 9 salas,
4 elites e o mesmo boss, o Warden); o tier só multiplicava vida e dano.
**Perguntas e respostas:** variedade por temas de Rift; manter D18 (grupos não
escalam); quer Campeões com afixos, inimigos que castigam táticas, bosses com
fases e mini-bosses nas elites; alvo ~50 % a solo no tier 1 e tiers a subir a pique.
**Decisões:** D131–D134; provisórios A135–A137.
**Resultado:**

- 5 temas (`content/themes.ts`), cada entrada de Rift no mapa tem o seu (estável
  durante o dia); o nome do Rift é o do tema.
- 23 inimigos novos com arte (placeholder): assassinos e crawlers que atacam a
  retaguarda, sentinelas que refletem golpes, quem quebra Dodge, quem rouba Focus
  (Chill), curandeiros, flagelantes com espinhos e ritual, sereias que
  enfraquecem e cegam, cavaleiros com Taunt (estado novo: tens de lhes bater
  primeiro). 4 mini-bosses nas elites e 4 bosses novos; todos com fases (o
  Warden também).
- Campeões com 10 afixos visíveis (nome, plaquinhas por baixo e no cartão da
  unidade); fases anunciadas com uma faixa no ecrã.
- Equilíbrio (simulador, heróis novos sem equipamento): no tier 1 a solo o Hollow
  Breach dá 17 % e o Crystal Nest 11 %, contra 14 % das salas antigas na mesma
  rota de 10 salas (o simulador joga pior do que uma pessoa; o antigo "49 %"
  usava uma rota mais curta). Grupos de 3 sem equipamento: tier 2 ~100 %, tier 3
  ~70–100 %, tier 4 0–33 %, tier 5 ~0 % — os tiers altos pedem equipamento.
  Com D18 mantido, em grupo continua bastante mais fácil do que a solo.
- Testes: `rift-themes.test.ts` (temas, inimigos e habilidades existem,
  Campeões, Taunt, fases), teste do servidor com o boss do tema.

### #72 — 2026-11-23 — Mochila de 40 e herói base com a arte do dono

**Pedido:** mudar os espaços do inventário para 40; usar a imagem enviada (herói
desmontado em peças) como personagem base dos jogadores em vez dos SVG,
articulado e montado. Durante o trabalho: (1) a armadura vai influenciar o
aspeto — na criação só se escolhem cabelo e cara; (2) mais imagens: armas
básicas, kits Rogue / Mage / Knight e kits de monstros (Cultist, Necromancer,
Gárgula), que têm de ficar virados para o outro lado.
**Decisões:** D135, D136; provisório A138.
**Resultado:**

- Mochila com 40 espaços.
- A imagem foi recortada automaticamente em 14 peças (fundo branco tirado) e
  montada: corpo (pernas, tronco, saia, tira de capa), braço da frente com
  ombreira e espada (roda no ombro), braço de trás (roda no outro ombro) e
  cabeça (roda no pescoço). Pivôs em `RIG`; o combate anima cada camada na sua
  articulação. Retrato = a cabeça. Peças em WebP (74 KB) embutidas, para servirem
  também as texturas do canvas.
- Editor de aparência retirado da criação até haver caras e cabelos (A138).
- **Por fazer:** as imagens de armas, kits e monstros chegaram só na conversa,
  sem ficheiro — pedir ao dono que as envie como anexo (ou as ponha no
  repositório) para as recortar.

### #73 — 2026-11-23 — Ícones das armas, moldura e fundo por raridade

**Pedido:** usar as armas das imagens enviadas como ícone das armas
correspondentes; a moldura para todos os itens; o fundo da imagem, mas com a cor
a mudar conforme a raridade. Durante o trabalho: prefere as referências em que o
item sai um bocado da moldura.
**Decisões:** D137.
**Resultado:**

- `scripts/art/cut-sheet.py` melhorado (o branco dentro das peças — corda do
  arco, buraco do chakram — também é fundo). Folha recortada: 22 armas (espada,
  machado, adaga, arco, cajado, lança, maça, varinha, tomo, montante, machado
  duplo, machadinha, martelo, marreta, maça-estrela, lança de cavalaria, besta,
  cetro, chakram, foice, funda) + aljava, escudo e broquel (dos ícones
  emoldurados), moldura e fundo → `apps/web/src/features/characters/sheet/icons/`.
- `ItemIcon`: armas, escudos e ferramentas com arma equivalente (faca de caça,
  machado) usam a arte; os outros itens mantêm o desenho simples até haver arte.
  Todos ficam em fundo + moldura; a raridade pinta o fundo (comum cinzento,
  incomum verde, raro azul, épico roxo, lendário laranja, mítico vermelho);
  a arte fica por cima da moldura e um pouco maior, como na referência.
- Folhas originais em `art/source/`.

### #74 — 2026-11-23 — Ícone no tooltip e ícones do tamanho certo

**Pedido:** pôr o ícone da arma no tooltip, como na referência do cartão do item
(D62); alguns ícones estavam demasiado grandes para o quadrado (a funda).
**Resultado:** o tooltip de qualquer item mostra o seu ícone (moldura e cor da
raridade) ao lado do nome. Os ícones passaram a partilhar uma tela do mesmo
tamanho com a arte ao tamanho em que foi pintada na folha — já não são todos
esticados até encher o quadrado; os grandes continuam a passar um pouco por
cima da moldura. A folha de livros, máscaras, botas, cintos e capacetes chegou
só na conversa (sem ficheiro): fica para quando for reenviada.

### #75 — 2026-11-23 — Ícones de livros, máscaras, botas, cintos e capacetes

**Pedido:** mais ícones (folha com 7 livros, 7 máscaras, 7 botas, 7 cintos e 7
capacetes).
**Resultado:** folha recortada para `sheet/icons/<tipo>_<n>.webp` (book, mask,
boots, belt, helm; 1–7). Livros de skill → livros; espaço da cara → máscaras;
pés → botas; cinto → cintos; cabeça → capacetes. Cada item fica sempre com o
mesmo ícone (escolhido pelo id); capacetes e botas seguem o peso da armadura
(leve: couro; média: mista; pesada: placas). Valor provisório A139: estas
correspondências por peso.

### #76 — 2026-11-24 — Armas na mão com a arte do dono e partículas de upgrade

**Pedido:** as armas que o herói segura passam a ser as da imagem enviada; no
PixiJS, armas de +3 a +10 com partículas e um brilho, mais partículas quanto
maior o upgrade. No fim, commit para o main.
**Resultado:**

- Folha de armas recortada (22 armas) em `apps/web/src/features/avatar/weapons/`;
  para cada uma calculou-se o eixo e o ponto do punho (`weapon-poses.ts`, gerado).
  Poses: lâminas, machados, maças e martelos para baixo (as de duas mãos tocam no
  chão); lanças, cajado e foice de pé; arco na vertical; besta na horizontal;
  tomo, chakram e funda na mão. Armas de uma mão 25 % maiores. Mão secundária:
  escudo pintado, adaga e machadinha da folha; talismã ainda desenhado.
- O combate sabe o que cada herói segura (`WeaponLook`: arma, mão secundária e
  upgrade — `weaponLook` no servidor → corrida → combate).
- PixiJS: de +3 a arma brilha ao longo da lâmina e solta faíscas (cerca de 3 por
  segundo em +3 até 22 em +10); cor por faixa: +3…+5 dourado, +6…+8 azul-aço,
  +9…+10 vermelho-fogo (provisório A140). Respeita "reduzir movimento".
- Teste do servidor tornado estável (o boss a 1 HP já não dispara fases).

### #77 — 2026-11-24 — Uma pasta por arma (ícone, arma na mão e características)

**Pedido:** organizar as armas numa pasta por arma, com nomes fixos
(`_weapon_icon_<tipo>`, `_weapon_hand_<tipo>`) e as características no mesmo
sítio, para o dono saber sempre onde editar cada arma; usar a moldura e o fundo
novos (PNG 100×100, à escala uns com os outros). Da foice só veio o ícone (a
arma na mão mantém-se a da folha).
**Resultado:**

- `packages/game-core/src/content/weapons/<tipo>/`: `weapon.ts` (nome, mãos,
  atributos, dano base, ataque básico e a pose da arma na mão — `art`),
  `_weapon_icon_<tipo>.png` (100×100) e `_weapon_hand_<tipo>.png`. 21 tipos +
  `shield/` (só imagens). `weapons/index.ts` junta tudo; `weapons/define.ts`
  tem os tipos e explica cada campo.
- O jogo encontra as imagens pelo nome do ficheiro (`apps/web/src/features/items/art.ts`):
  basta substituir o PNG para mudar a arte.
- Moldura e fundo dos ícones: `packages/game-core/src/content/items/_item_frame.png`
  e `_item_tile.png` (o fundo é tingido pela raridade). Restantes ícones
  (livros, máscaras, botas, cintos, capacetes) passados para a mesma tela 100×100.
- Combate (PixiJS): as imagens das armas são embutidas na textura do herói.

### #78 — 2026-11-24 — Uma pasta por item de craft; o grau dá a raridade

**Pedido:** fazer o mesmo (pasta por item) para os minérios e coisas de craft —
"tem que haver uma pasta para cada item"; quanto melhor a qualidade, mais
raridade, e portanto o fundo do ícone muda; sem a bolinha no canto.
**Resultado:**

- `packages/game-core/src/content/items/materials/<id>/`, `consumables/<id>/` e
  `tools/<id>/`: `item.ts` (nome, descrição, tipo; ferramentas com tipo, nível e
  rank) e o ícone `_item_icon_<id>.png` (100×100). 24 materiais, 6 consumíveis,
  8 ferramentas. Cada grupo tem um `index.ts` com a lista.
- Ainda não há imagens de materiais: até o PNG chegar, mostra-se o desenho
  simples. As facas e machados de ferramenta já têm o ícone (copiado da adaga e
  da machadinha); cana de pesca e picareta à espera de imagem.
- Grau → raridade (provisório A141): o fundo do ícone e a cor do nome seguem o
  grau. A bolinha do canto saiu; o grau continua escrito no tooltip (agora com a
  cor da raridade).

### #79 — 2026-11-24 — Ícones dos skills, poderes e ataques das armas por pasta

**Pedido:** o mesmo sistema de pastas para os ícones dos skills, poderes e
ataques das armas; os ícones dos ataques das armas podem ficar na pasta da arma.
Enviou uma folha grande de ícones (só na conversa, sem ficheiro).
**Resultado:**

- Ataques e poderes das armas: `weapons/<tipo>/_ability_icon_<habilidade>.png`
  (ex.: `weapons/sword/_ability_icon_slash.png` e `_ability_icon_cleave.png`).
  Cada `weapon.ts` diz os dois nomes. Escudo e talismã: `README.md` na pasta.
- Skills: uma pasta por skill, `packages/game-core/src/content/skills/<id>/`,
  com `skill.ts` (custos, alvos, efeitos, requisitos — iguais aos de antes) e o
  ícone `_skill_icon_<id>.png`. `skills/index.ts` lista-os por atributo.
- Habilidades sem PNG mantêm o desenho simples; basta pôr o PNG para aparecer.
- A folha de ícones não chegou como ficheiro: fica para quando for reenviada
  (e para escolher que ícone vai para cada habilidade).

### #80 — 2026-11-24 — Fundo dos skills com a cor do nível

**Pedido:** os spells também têm um fundo que muda de cor com o nível do spell.
**Resultado:** o ícone de um skill assenta no mesmo fundo pintado dos itens,
tingido com as cores de raridade pelo nível (provisório A142), com um contorno
da mesma cor. Aparece na ficha (lista e espaços preparados) e na barra de
combate (o combate recebe agora o nível de cada skill, `abilityLevels`). Os
ataques e poderes das armas não têm nível e mantêm a cor do tipo de ação.

### #81 — 2026-11-25 — Recolha no hex com tabela de drops; profissões estilo Project Zomboid

**Pedido:** "as professions estão parolas". Num sítio com minas, aparece ali
"Mining" com o que se pode dropar (com % e ícones) e um sistema para escolher o
tempo / AP a minar. No Character, profissões ao estilo Project Zomboid.
**Decisões do dono:** um sorteio por tentativa (sucesso, depois um drop); slider
de tentativas + "agora com AP" ou "ao longo do tempo"; no Character, o painel de
skills do PZ (quadradinhos por nível), sem receitas nem botões. Provisório A143.
**Resultado:**

- game-core: cada profissão de recolha tem UMA ação (`mine`, `forage`, `fish`,
  `hunt`, `chop`) com `drops` (`DropDef`: itens, peso, peso por rank, rank que
  desbloqueia, depósito). `dropChances` dá a % de cada drop e a de "nada";
  `resolveActivity` sorteia um drop. Ids antigos (`mine_iron`, `mine_gems`,
  `gather_herbs`, `harvest_grain`, `harvest_flax`) → `LEGACY_ACTIVITY_IDS` /
  `findActivity` (trabalhos guardados continuam a acabar).
- Servidor: `ActivityDto.drops` / `nothingChance` com as % no hex e no dia.
- Web: página **Here** mostra "Gathering here" com cada profissão possível no
  hex — ícones dos itens, % por tentativa (barras), bloqueados com cadeado
  ("Unlocks at Apprentice", "Only in a deposit"), "Nothing", slider de
  tentativas, o que se espera apanhar, "Mine now · X AP" e "Over time · tempo".
  O mesmo painel aparece em Crafts para as profissões de recolha.
- Character → Professions: lista compacta em duas colunas, uma linha por
  profissão com 6 quadrados (um por rank; o atual enche com o progresso), rank
  e bónus de atributos; clicar abre a profissão em Crafts.
- Ferreiro (pergunta durante o trabalho): ao falhar, o ouro, os materiais e o
  scroll gastam-se sempre — o dono confirmou que está certo; o ecrã passou a
  dizê-lo claramente antes de tentar.

### #82 — 2026-11-25 — Hotzones que mudam todos os dias

**Pedido:** cada sítio vai variando as hotzones, diariamente; o ouro (por
exemplo) dropa sempre nos mesmos sítios, mas às vezes é num país, outras vezes
noutro — "faz uma mecânica interessante". Provisório A144.
**Resultado:**

- **Depósitos fixos:** alguns hexes têm um veio (para sempre); drops marcados
  `deposit` (hoje: Rough Gem) só saem aí. Os jogadores aprendem o mapa.
- **Região em alta:** cada dia (UTC) cada profissão de recolha tem uma região
  em alta (um dos 3 reinos ou as Riftlands); todas têm o seu dia em cada ciclo
  de 4, numa ordem que muda de ciclo para ciclo. Lá: mais sucesso, melhor
  qualidade e drops de depósito ×3.
- **Filão do dia:** um hex de depósito secreto na região em alta, com ainda mais
  sucesso e raros. Ninguém sabe onde: o rumor só dá um hex a até 3 de distância;
  ao pisá-lo aparece a etiqueta "Motherlode".
- "Word on the roads" na página Here: onde cada profissão está em alta hoje e o
  rumor do filão; etiquetas "Boom today", "Deposit" e "Motherlode" no painel.
- Tudo calculado (sem tabelas novas): `siteConditions`, `boomRegion`,
  `motherlodeHex`, `gatheringRumours` (`gathering.ts`); `ProfessionDto.site`,
  `ProfessionsDto.rumours`. Os trabalhos em tempo real usam o dia e o hex em que
  começaram.
- Quando houver ouro (item e ícone), basta pô-lo como drop `deposit` numa tabela.

### #83 — 2026-11-25 — Página do sítio como ecrã de jogo

**Pedido:** a página do sítio estava horrível, nada "gaming", cheia de scrolls
desnecessários; vai ter muitas coisas, por isso tem de estar organizada.
**Resultado:**

- A cena ocupa a área toda e nada faz scroll da página. Por cima: placa com o
  nome do sítio (canto superior esquerdo), avisos (Rift ativo, próximo passo,
  trabalho a decorrer) no canto superior direito, e em baixo uma **barra de
  estações** (como uma hotbar, teclas 1–9): uma por cada coisa que se pode
  fazer no hex — recolhas (Mining, Fishing…), as ações do sítio (loja,
  ferreiro, Rifts, Professions, Travel…) e **Rumours**.
- Uma estação de recolha ou os rumores abrem um painel emoldurado sobre a cena
  (só ele faz scroll se precisar); as outras levam ao seu ecrã. Ao chegar a um
  hex com recolha, a primeira abre sozinha; clicar de novo (ou ×, ou a tecla)
  fecha. Etiquetas "Boom" e "Motherlode" (a brilhar) nas estações.
- Recolha em **grelha de loot**: um quadrado por drop com o ícone, a % no canto
  e a quantidade; bloqueados a cinzento com cadeado; "Nothing" com a sua %.
- Coisa nova num sítio = mais uma estação (`Station` em `HomePage.tsx`).
- Telemóvel: placa, avisos, painel e barra empilhados; a barra desliza; sem
  teclas.

### #84 — 2026-11-25 — Header gamificado; Professions sai do sítio

**Pedido:** tirar "Professions" das estações do sítio (não faz sentido lá);
tratar o visual do header, gamificado e com animações, no estilo de UI/HUD
que vamos adotar (referência: Clair Obscur) — mais imagens e menos caixas
"marteladas", que dão aspeto de IA. Durante o trabalho: "Online" não faz
sentido mostrar (é óbvio); não gostou da 1.ª versão (faixa fina com
ornamento); escolheu **retrato grande ao canto**. Mandou um print de combate
como exemplo de boa organização (fica para o combate).
**Resultado:**

- A ação `workshop` (Professions) saiu de `locationAt`: crafting está em Crafts
  na barra de baixo; a recolha está nas estações do sítio.
- Header novo (`features/game/hud/HudTop.tsx`, `hud.css`): sem caixas. Retrato
  grande numa moldura dourada ornamentada (SVG original: anel duplo, volutas
  de folhas, quatro cravos), a **reputação num brasão** sobre a moldura (como
  um nível), o nome por cima de uma **barra de PA larga** com ponta em lâmina
  (enche com animação; uma luz corre por ela enquanto os PA regeneram) e o
  ouro por baixo. No canto direito só "N online · tick" em pequeno e dois
  botões redondos. Os números rolam até ao valor novo e piscam (dourado a
  subir, vermelho a descer). Respeita "reduzir movimento".
- "Online" já não aparece; o estado só se mostra quando há problema
  (Reconnecting…, Offline…).
- Fonte nova para o HUD: Cormorant Garamond (`@fontsource/cormorant-garamond`).
- O resto da interface (painéis, estações, barra de baixo) continua no estilo
  antigo: a passar para o novo estilo aos poucos.

### #85 — 2026-11-25 — A vida não regenera entre dungeons

**Pedido:** a vida não se regenera entre dungeons — só com poções ou "over
time", em tempo real. "Faz isso e dá commit." Provisório A145.
**Resultado:**

- A personagem guarda a **vida perdida** e quando foi escrita (colunas
  `hp_lost`, `hp_lost_at`, migração 0022). Guardar a perda (e não a vida que
  resta) faz com que mudar de equipamento/atributos não cure nem fira sozinho.
  Como os PA, o valor atual calcula-se quando é lido.
- Ao entrar numa Rift, cada herói começa com a vida que tem. Ao acabar
  (vitória, derrota) ou ao sair a meio, a vida com que ficou é guardada.
  Morrer deixa a 0: não se pode entrar noutra Rift com 0 de vida ("too
  wounded") até descansar ou beber uma poção.
- Poções e comida curam fora das Rifts: duplo clique ou "Use" no menu do item
  na mochila (percentagem da vida máxima).
- Header: barra de **vida** vermelha por cima da de PA; enche sozinha com o
  tempo, pisca quando está abaixo de 30 %; o título diz quanto falta para
  encher.
- World boss e PvP de teste ficam como estavam (vida cheia; não guardam dano).

### #86 — 2026-11-25 — World boss e PvP também usam a vida

**Pedido:** sim — o world boss e o PvP de teste passam a usar a mesma vida.
**Resultado:** entra-se em qualquer luta (Rift, world boss, PvP) com a vida
atual, e o dano fica guardado no fim ou ao sair. Com 0 de vida não se pode
lutar ("too wounded to fight"). Teste em `world-boss.test.ts`.

### #87 — 2026-11-28 — Fase A: parecer um jogo e não um site

**Pedido:** o jogo parece demasiado "de browser", com poucas animações; quer
que pareça realmente um jogo. Analisei e propus três fases; o dono escolheu
avançar com a **Fase A** ("sentir" de jogo, sem arte nova). Provisório A146.
**Resultado:**

- **Som** (`apps/web/src/lib/audio/`), todo sintetizado com Web Audio (sem
  ficheiros nem licenças):
  - efeitos: passar o rato e clicar em qualquer botão/link/tab (automático,
    `ui-sounds.ts`; `data-sfx="coin"` muda o som, `data-sfx="none"` tira-o),
    erro em botões desativados, abrir/fechar painéis, moedas, gastar PA,
    ferida, cura, loot, sucesso;
  - ambiente e música por sítio: capital (murmúrio), natureza (vento), Rift
    (zumbido), combate e menus; acordes lentos com sinos de vez em quando;
    muda com fade de 2 s (`useAmbience`).
  - Botão de som no header com volume de música e de efeitos; guarda no
    browser. Trocar por sons gravados = mudar a receita com o mesmo nome.
- **Transições entre ecrãs:** o conteúdo dissolve e o novo entra (View
  Transitions); o header e a barra de baixo ficam parados. Respeita "reduzir
  movimento".
- **Comportamento de jogo:** cursor próprio (seta dourada; mais brilhante sobre
  o que se pode usar), foco do teclado nas cores do jogo, botão de ecrã
  inteiro, ecrã de carregamento com o título antes de o jogo aparecer.
- **Juice:** os números do header (ouro, reputação, vida, PA) mostram
  "+12"/"−2" a flutuar com som; a recolha e o crafting mostram o que se
  apanhou como **loot**: cada item salta com o brilho da qualidade e um sino
  que sobe a escala (`LootReveal.tsx`); botões afundam ao clicar.
- O servidor passou a mandar `itemDefId`/`gradeIndex` no que é produzido (para
  os ícones do loot).

### #89 — 2026-11-28 — Fase B (mundo vivo) e pensar o combate

**Pedido:** fazer a Fase B e pensar no combate: gosta de como está a ficar,
mas está totalmente desequilibrado. Quer uma mistura de Pokémon / Slay the
Spire / Darkest Dungeon, com o aspeto do Darkest Dungeon; os efeitos parecem
todos versões do mesmo com nomes diferentes; armas mal balançadas; poucos
poderes; não criam cenários únicos e divertidos.
**Resultado:**

- **Combate:** diagnóstico com `pnpm sim` (a solo vai de 1 % a 68 % de
  vitórias por arma; os grupos ganham 100 %; 59 efeitos são "dano", e os
  estados são quase só sangrar/fraco/marca/atordoar) e **proposta de redesenho
  em `docs/COMBAT_REDESIGN.md`** (posições e movimento à Darkest Dungeon, tipos
  de dano e fraquezas à Pokémon, estados com regras próprias à Slay the Spire,
  4 poderes por arma com identidade, feitios dos inimigos e salas com
  condições, orçamento por poder com teste automático, metas na simulação,
  plano C1–C7). **Nada implementado: à espera das decisões do dono.**
- **Fase B:**
  - O herói está de pé na cena do sítio (o boneco articulado, a respirar),
    com luz de tocha; os outros jogadores do hex ficam atrás, em sombra; entra
    a caminhar quando se chega a um hex.
  - Cenas em camadas com parallax (seguem o rato), um "respirar" lento de
    câmara, nuvens a passar na lua, nevoeiro a deslizar, corvos, pirilampos,
    fumo das chaminés, chamas a tremer; nas entradas de Rift, um rasgo de luz
    violeta a pulsar com partículas.
  - Mapa do mundo: ao viajar, o marcador caminha hex a hex (com um saltinho
    por hex) e deixa pegadas que se apagam.
  - Ao entrar numa Rift, um vórtice violeta abre-se sobre o ecrã (uma vez por
    corrida).
- Teste do servidor "full run" corrigido: com a vida a passar entre Rifts
  (#85), o herói descansa entre as Rifts seguidas do teste.

### #90 — 2026-11-28 — Fogueira nas Rifts bem mais rara e nunca garantida

**Pedido:** a fogueira (Campsite) nas Rifts bem mais rara, e sem 100 % de
chance. Provisório A147.
**Resultado:** já não há fogueira fixa antes do boss nem mínimo por mapa;
no máximo uma por caminho; pesos baixos (≈ 1 em 3 mapas tem uma, ≈ 13 % dos
caminhos passam por ela). Testes de mapas atualizados.

### #91 — 2026-11-28 — Heróis desenhados em ossos, cada osso de uma cor

**Pedido:** desenhar os heróis em bones, sem imagens ainda, cada peça de uma
cor, para depois saber que partes tem de desenhar.
**Resultado:**

- Esqueleto de **16 ossos** (`avatar/bone-rig.ts`): cabeça, pescoço, tronco,
  bacia e, à frente e atrás, braço, antebraço, mão, coxa, canela e pé — cada
  um com uma cor distinta e um ponto branco na articulação onde roda. As
  armas pintadas continuam.
- É o desenho do herói em todo o lado (sítio, ficha, criação, mapa, retratos
  e combate em PixiJS — usa as mesmas camadas). As peças recortadas antigas
  ficam no código (`HERO_STYLE = 'painted'`).
- **Folha de referência para desenhar:** `art/rig/hero_rig_reference.svg`
  (gerada por `scripts/art/hero-rig.ts`) e o guia `docs/HERO_RIG.md` com o
  tamanho, o nome do ficheiro e a articulação de cada peça.
- Basta pôr `_bone_<osso>.png` em `apps/web/src/features/avatar/bones/` para o
  jogo trocar esse osso pela imagem (peça a peça).
- **2.ª versão (mesmo dia):** o dono disse que a perspetiva estava muito
  errada, nada a ver com o Darkest Dungeon (boneco de frente, simétrico, de
  pernas direitas e cabeça grande). Esqueleto refeito na pose do Darkest
  Dungeon: três quartos virado para a direita, ~6 cabeças, em guarda, tronco
  inclinado, ombro de trás escondido. As articulações onde o combate roda as
  camadas e onde a mão segura a arma passam a vir do esqueleto (`BONE_RIG`);
  o retrato enquadra a cabeça nova (`BONE_PORTRAIT`).
- **3.ª versão:** o dono disse que continuava errado — a arma tem de estar na
  mão direita e as camadas dos ombros e das pernas estavam trocadas. Virado
  para a direita com o peito para nós, o lado direito é o de perto: braço
  direito à frente do corpo com a arma; braço esquerdo esticado para a frente
  mas por trás do corpo (escudo); perna esquerda a avançar por trás; perna
  direita esticada para trás, à frente. Ossos renomeados para
  esquerda/direita (`_bone_upper_arm_right.png`, …).
- **Monstros também em ossos** (pedido do dono durante o trabalho): 6 tipos de
  corpo (humanoide = o esqueleto do herói; bruto; quadrúpede; rastejante;
  aracnídeo; flutuante) em `avatar/monster-rigs.ts`; cada um dos 36 monstros
  tem o seu tipo e tamanho; virados para a esquerda. Folha
  `art/rig/monster_rigs_reference.svg` (`scripts/art/monster-rigs.ts`) e guia
  `docs/MONSTER_RIG.md`; imagens em `avatar/monsters/<monstro>/_bone_<peça>.png`.
  Desenhos antigos guardados (`ENEMY_STYLE = 'painted'`).

### #92 — 2026-11-28 — Armas viradas para cima (pelo menos o padrão)

**Pedido:** pôr as armas viradas para cima, pelo menos a pose padrão.
**Resultado:** pose nova **`raised`** (ponta para cima e um pouco para a
frente, pronta a atacar, ângulo −72°) em `content/weapons/define.ts` e
`POSE_ANGLE` (`CharacterAvatar.tsx`). As 10 armas que estavam em `down`
(espada, montante, adaga, machado, machado duplo, machadinha, maça,
maça-estrela, martelo, marreta) passaram a `raised` no seu `weapon.ts`.
Lanças, cajado, foice (de pé), arco, besta, cetro/varinha (para a frente) e
tomo/chakram/funda (na mão) ficam como estavam.

### #93 — 2026-11-28 — HUD/UI de combate: sem saltos e com mais impacto

**Pedido:** ajudar o HUD/UI de combate (PvE e PvP): está todo aos saltos e
ainda aborrecido.
**Resultado:**

- **Saltos:** medidos com os "layout shifts" do browser durante um turno real.
  A barra de baixo mudava de altura entre o teu turno (227 px) e o dos
  inimigos (147 px): a frase "The enemies are acting…" substituía os poderes
  e o "End turn" desaparecia, e o campo de batalha inteiro (unidades e
  intenções) saltava 68 px em cada ronda. Agora a barra tem sempre a mesma
  forma: os poderes ficam visíveis mas apagados, por cima diz de quem é o
  turno ("The enemies' turn…" a pulsar), o "End turn" fica desativado; o
  cartão da unidade e a leitura do poder têm tamanho fixo. Deslocamento
  acumulado num turno: de 0,065 para 0,003.
- **Impacto (à Darkest Dungeon), no canvas:** cada ação é um close-up — a
  câmara aproxima-se de quem age e de quem leva (zoom 1,06–1,22, sem mostrar
  as bordas), o resto do campo escurece, o nome do golpe aparece em grande no
  topo (claro para heróis, vermelho para inimigos), o tempo congela um
  instante no impacto (hit-stop; mais nos críticos) e as margens do ecrã
  piscam a vermelho quando um herói leva dano. As etiquetas HTML por cima das
  unidades desaparecem durante o close-up (não acompanham o zoom). Tudo
  respeita "reduzir movimento". Serve PvE e PvP (mesmo ecrã).

### #94 — 2026-11-28 — C1 (equilíbrio do combate) + páginas da personagem e de skills

**Pedido:** começar o C1; arrumar a página da personagem (difícil arrastar e
controlar; dar para levar várias coisas para o storage) e a de skills (uma
confusão, não se percebe nada). Durante o trabalho: **as Rifts não escalam
com o grupo** (já tinha sido dito) — a dificuldade vem do tier; um jogador
sozinho só faz o tier 2, e muito suado (D139).
**Resultado — C1:**

- **Simulador** (`scripts/simulate-balance.ts`) passa a testar as Rifts de
  tier 1 reais (Hollow Breach, Crystal Nest) com builds justas (+5 no
  atributo principal da arma, +4 no secundário, +3 em Precision — dá Focus,
  todos os jogadores a querem), conta como derrota um combate que passa da
  ronda 40 (empates eternos contra a Crystal Matriarch e Geode Crusher +
  Thornback, que também podem acontecer no jogo — a resolver em C2/C4), e o
  bot concentra-se no inimigo mais forte quando a luta se arrasta. Corre em
  paralelo (`scripts/sim-parallel.sh`, `scripts/balance/sim-summary.sh`,
  `TIER=` e `ONLY=`): 15 s em vez de 10 min.
- **Orçamento por poder** (`packages/game-core/src/balance.ts`, A149): valor
  de cada poder (dano, alvos, alcance, estados, bloqueio, cura) por custo
  (Focus, Mana). Antes ia de 0,22 (Mend) a 1,80 (Puncture).
  `scripts/balance/normalize-abilities.ts` reescreve os números nos ficheiros
  de sempre (`weapons/<tipo>/weapon.ts`, `abilities.ts`, `skills/<id>/skill.ts`),
  mantendo a forma de cada intervalo (`scripts/balance/spreads.json`).
- **Fator por poder** (`content/ability-power.ts`, gerado por
  `scripts/balance/tune.ts` com a simulação): compensa o que a fórmula não
  vê — armas que escalam com Endurance dão mais vida ao herói; a Precision dá
  Focus (5 em vez de 3 por ronda = +66 % de ações).
- **Teste automático** `packages/game-core/test/balance.test.ts`: cada poder
  dá orçamento × fator (±25 %); fatores dentro de 0,4–1,6; tiers sempre mais
  difíceis.
- **Dificuldade por tier** (A148): tier 1 = inimigos a 65 % de vida e 75 % de
  força; passo por tier mais suave.
- **Resultado (sim, tier 1 a solo, 200 Rifts por arma):** axe+shield 53% · bow 65% · chakram 73% · crossbow 80% · dual dagger 45% · great hammer 49% · greataxe 53% · greatsword 57% · hammer+shield 49% · hand axe x2 49% · lance 60% · mace+shield 54% · morning star+shield 53% · scepter 63% · scythe 35% · sling 50% · spear 54% · staff 41% · sword+shield 54% · tome+talisman 57% · wand 41%. Média 54 %;
  15 das 21 armas entre 41 % e 60 %. Tier 2 ≈ 13 %, tier 3 ≈ 0 %.
- **Por resolver (C2):** besta, arco e chakram acima (atacam a qualquer
  distância com Precision); foice abaixo. Com as posições o alcance passa a
  ter custo. **Para o dono decidir:** a Precision dá Focus e isso pesa mais do
  que o dano (regra do projeto — não mexi).

**Resultado — página da personagem (Equipment):**

- Layout novo (`eq-layout`): boneco à esquerda, atributos/combate em
  separadores, mochila de 8 colunas; os espaços que aceitam o item que se
  arrasta brilham e os outros apagam-se.
- **Vários itens de uma vez:** clicar seleciona (Shift = intervalo); barra
  "N selected · Send to storage · Drop · Clear · Select all"
  (`sheet/selection.ts`, `useItemSelection`). "Send to storage" só numa
  capital. Servidor: `moveMany` (`city.service.ts`), rotas
  `POST /characters/:id/city/storage/deposit-many|withdraw-many`
  (`itemsActionSchema`, até 120 itens; pára no primeiro erro — armazém ou
  mochila cheia).
- Armazém da cidade (`CityPage.tsx`): seleção nas duas grelhas, "Store them" /
  "Take them"; duplo clique move um item.

**Resultado — página de skills (Abilities):**

- Três partes: em cima o **kit de combate** numa linha (Weapon · Prepared
  skills N/8 · Basic) — tudo o que se leva para a luta; em baixo à esquerda a
  **biblioteca agrupada por escola** (Physical, Ranged, Magic, Healing,
  Defense, Status, Utility) com pesquisa, filtros com contagem e um botão +
  (preparar) ou o número do espaço (remover) em cada skill; à direita o
  **painel de detalhe** do que se clicou (custos, alvos, efeitos, escala,
  próximo nível, descrição, Prepare/Remove).
- Continua a dar para arrastar para os espaços e de volta para a biblioteca.
- Encontrado de caminho: 3 descrições com números antigos depois do C1
  (Battle Cry, Venom Strike, Sniper Focus) — corrigidas, e um teste novo em
  `balance.test.ts` falha se o número escrito na descrição ("+3 Strength",
  "Bleed 3"…) não for o do efeito.

**Ficheiros:** `apps/web/src/features/characters/sheet/{AbilitiesTab,EquipmentTab,ItemGrid}.tsx`,
`sheet/selection.ts`, `sheet/sheet.css`, `styles/theme.css`, `city/CityPage.tsx`,
`city/api.ts`, `apps/server/src/modules/city/{city.service,city.routes}.ts`,
`packages/shared/src/city.ts`, `apps/server/test/city.test.ts`,
`packages/game-core/test/balance.test.ts`, `skills/{battle_cry,venom_strike,sniper_focus}/skill.ts`.

### #95 — 2026-11-28 — Loot de grupo Need/Greed/Pass; monstros que escalam; identidade

**Pedido:** o loot em grupo dividido ao estilo do WoW (Need, Greed, Pass); os
monstros ficam mais fortes cada vez que repetem um ataque ("se fazem 5 de
dano, no próximo ciclo acrescenta dano", estilo Slay the Spire); os monstros
têm de ser divertidos, diferentes, ter identidade; os 2 ataques de cada arma
têm de ser suficientemente diferentes para se escolher entre eles (uns mais
para grupo, outros para solo).

**Resultado — escalada dos monstros (A150):**

- Cada ronda em que um inimigo usa um ataque conta; da próxima vez esse
  ataque faz **+20 % de dano** por cada ronda anterior, até **+100 %**
  (`COMBAT_RULES.enemyEscalation`, `escalationBonus` em `engine.ts`;
  `CombatantView.escalation`). Lutas longas ficam perigosas — acabar depressa
  passa a contar.
- Na intenção aparece o dano já com o aumento, uma borda laranja e **▲N**
  (quantas vezes já repetiu); o tooltip explica ("stronger each time it
  repeats: +40% damage"). `IntentView.repeats`, `UnitChips.tsx`, `combat.css`.
- **Equilíbrio refeito pela simulação** para manter as metas aprovadas
  (D139): força dos inimigos no tier 1 de ×0,75 para ×0,56 (A148) e o
  afinador (`scripts/balance/tune.ts`) voltou a ajustar os poderes. Solo:
  **tier 1 ≈ 53 %, todas as 21 armas entre 42 % e 63 %** (antes 35–80 %);
  tier 2 ≈ 11 %; tier 3 ≈ 0 %. Grupos de 3: tier 3 = 100 %, tier 5 = 65–77 %.
- Teste: `combat.test.ts` ("Enemies escalate").

**Resultado — loot de grupo estilo WoW (A151):**

- Quando um grupo (2+) ganha uma Rift, os drops do boss de todos vão para um
  monte e cada item é sorteado: cada jogador escolhe **Need**, **Greed** ou
  **Pass** no ecrã de vitória (vê as escolhas dos outros a aparecer). Need
  ganha a Greed; entre iguais ganha o maior dado (1–100, mostrado); empate
  volta a rolar. **60 s**; quem não responde conta como Pass; um item que
  todos passam perde-se. Fecha mais cedo quando todos escolheram tudo.
- A solo nada muda (os drops vão direto para a mochila). Itens achados no
  caminho (salas de Loot/Secret, eventos) continuam de quem os achou.
- Regras puras em `game-core/src/rift/loot-roll.ts` (`LOOT_ROLL_RULES`,
  `rollForItem`, `lootRollComplete`); estado em `RunState.lootRoll`;
  servidor `finish()` junta o monte, `lootChoice`/`settleLootRoll`
  (`rifts.service.ts`), rota `POST /rifts/runs/:runId/loot`
  (`lootChoiceRequestSchema`), resolução por tempo ao ler a run; contrato
  `RunDto.lootRoll`/`LootRollDto`; web `LootRoll.tsx` no `EndOverlay`,
  `useLootChoice` (`rifts/api.ts`), estilos `.loot-roll*` (`combat.css`).
- Testes: `lobbies.test.ts` ("Group loot: Need / Greed / Pass").

**Por fazer (para aprovar):** identidade dos monstros e 2 ataques bem
diferentes por arma — proposta em `docs/MONSTERS_AND_WEAPONS.md`.

### #96 — 2026-11-28 — Rifts com temática e drops temáticos; handoff; main

**Pedido:** os monstros/Rifts têm de ter uma temática, porque os monstros
têm de dropar certos itens que também podem ser precisos para melhorar armas
ou fazer coisas de outras profissões. Fazer o resumo e um `HANDOFF.md` para
continuar mais tarde; commit para o `main` (Railway).

**Resultado:**

- Registado como **D140**. As temáticas já existem (Hollow, Crystal, Cult,
  Drowned, Heart — `content/themes.ts`), mas hoje o loot vem do modelo da
  Rift e não do tema: os materiais do ferreiro (`blade_shard`, `axe_iron`,
  `heavy_core`, `polearm_haft`, `sinew_string`, `arcane_focus`) caem de
  qualquer Rift (`familyMaterials` em `content/rifts.ts`).
- **Proposta** (não implementada, para aprovar): `docs/MONSTERS_AND_WEAPONS.md`
  §3 — cada tema dá 1–2 materiais de família + 1 material novo do tema para
  profissões; cada monstro tem uma chance de drop ao morrer.
- `HANDOFF.md` na raiz com o estado e os próximos passos.
- Tudo para o `main` (Railway faz o deploy).

### #97 — 2026-11-28 — Ícones de buffs/debuffs, freeze no combate, C2, drops temáticos e C4

**Pedido:** não se percebe o que são os buffs/debuffs ("ao menos têm identidade?")
→ corrigir; A150/A151 "pode ser" (D141); o jogo **congelou num ataque do
inimigo**; explicar a nota da Precision/Focus; depois avançar com **C2**,
**drops temáticos** e **C4**.

**Resultado — freeze:**

- Causa: quando um inimigo faz dois ataques seguidos, a faixa com o nome do
  ataque seguinte apagava a do anterior enquanto a animação desta ainda
  corria; a animação mexia num objeto PixiJS destruído (`scale.set` em `null`)
  e o erro dentro do ciclo do PixiJS **pára o ticker para sempre** — o
  campo de batalha ficava parado (os botões só voltavam pelo temporizador de
  segurança). Corrigido em `combat-scene.ts` (`showBanner` verifica
  `destroyed`) e, por segurança, cada animação corre em `safely()`: um erro é
  registado uma vez e ignorado, o relógio nunca pára.
- Ferramentas novas para procurar problemas: `scripts/balance/fuzz-combat.ts`
  (Rifts inteiras com grupos, armas, skills e ações ao acaso em todos os
  temas e tiers; pára em erros, rondas que não acabam ou números inválidos —
  0 problemas em 700 Rifts).

**Resultado — buffs/debuffs legíveis:**

- Cada estado é **buff** (moldura redonda dourada, ▲ verde) ou **debuff**
  (moldura quadrada vermelha, ▼ vermelho) — forma e cor, serve a daltónicos
  (`statusPolarity`). Ícones maiores (30 px); o cartão abre também com toque
  (telemóvel/tablet) e diz "BUFF"/"DEBUFF".
- O cartão da unidade (em baixo à direita) escreve cada estado por extenso:
  nome e valor, o que faz e quantas rondas faltam.
- No canvas aparece "▲ Strength" / "▼ Bleed" com a cor certa; os efeitos
  das salas da Rift (Shaken, Cursed…) têm agora ícone e cartão.

**Resultado — C2 posições e movimento (A152, A157):** ver
`docs/COMBAT_REDESIGN.md` pilar 1.

- Cada poder tem posições de onde se usa (contadas sobre os heróis de pé):
  corpo a corpo das 2 primeiras, com alcance das 3 primeiras; à distância e
  magia de qualquer lado mas **−35 % da posição da frente**. Na barra: ⇄ =
  fora de posição (desativado), − = fraco daqui; o cartão do poder diz de
  onde se usa.
- Movimento: Skewer puxa, Stagger e Charge empurram, Charge/Rushing Charge
  avançam, Evasive Roll recua (o Shadowstep não está em nenhuma arma — corrigido no pedido #102); inimigos: Shield Bash empurra,
  Undertow puxa. Bosses não se mexem.

**Resultado — C4 estados com regras próprias (A156):** Bleed acumula e dobra
ao mudar de posição; Burn tira o Dodge e espalha-se; Poison corta curas;
Chill → Frozen → partir o gelo; Shock salta; Mark = crítico garantido;
Vulnerable; Steadfast depois do Stun; Guard; Riposte. Texto da regra no ecrã
e no log (entrada `note`).

**Resultado — drops temáticos (D140, A153–A155):** materiais por tema, cada
monstro pode deixar cair um ao morrer (10 % / 35 % / garantido), 5 materiais
novos com receitas, Void Essence para +8…+10. Ficam só com vitória, como o
resto do que se acha no caminho.

**Equilíbrio (simulação depois de tudo):** `tune.ts` 10 rondas. Solo tier 1
≈ **53 %** (41 % cetro … 61 % adagas/tomo), tier 2 ≈ **13 %**, tier 3 ≈ 0–2 %;
grupo de 3 no tier 3 ≈ 100 %. As armas à distância já não dominam.

**Nota Precision → Focus (explicada ao dono):** a Precision dá Focus por ronda
(5 → 3, 7 → 4, 9 → 5, 11 → 6); Focus são ações, por isso +2 de Precision vale
mais do que +2 no atributo da arma — todos os builds a querem. O C1
compensou com o fator de cada poder, mas a decisão continua em aberto.

**Ficheiros:** `shared/src/combat.ts`, `shared/src/city.ts`,
`game-core/src/combat/{engine,state}.ts`, `content/{abilities,rifts,themes,rooms,economy,professions,ability-power}.ts`,
`content/skills/*`, `content/weapons/*` (números), `content/items/materials/*`,
`rift/run.ts`, `balance.ts`, `apps/server/src/modules/city/city.service.ts`,
`apps/web/src/shared/ui/{EffectIcon.tsx,effect-icons.css}`,
`features/rifts/{CombatPage,AbilityBar,RunPage}.tsx`,
`features/rifts/{combat-scene,combat-timeline,combat-text}.ts`,
`features/rifts/{combat,rift-doors}.css`, `city/CityPage.tsx`,
`scripts/simulate-balance.ts`, `scripts/balance/fuzz-combat.ts`, testes
`game-core/test/{positions-statuses,themed-drops}.test.ts`.

**Verificação (#97):** `pnpm lint`, `pnpm typecheck`, `pnpm test` (game-core 216,
server 120, web 23) e `pnpm test:e2e` (14) passam. O teste e2e da Rift falha
agora se a fase do inimigo lançar um erro de animação — com o código antigo
falha com "Cannot read properties of null (reading 'set')" (o freeze), com a
correção passa.

### #98 — 2026-11-28 — Armas de Precision dão menos dano

**Pedido:** "As armas de precision simplesmente têm que dar menos dano geral.
Visto que é previsto darem mais ataques, dão menos dano." Commit e push.

**Resultado (D142, A158):**

- Regra no orçamento dos poderes (`PRECISION_WEAPON_RULES` em `balance.ts`):
  poderes de arma que escalam com Precision dão **−20 %** de valor por Focus
  quando a Precision é o atributo principal (arco, besta, lança de cavalaria,
  funda) e **−10 %** quando é o segundo (lança, tomo). O teste do orçamento
  passa a contar com isto; o afinador (`tune.ts`) não as pode subir acima do
  orçamento.
- Dano por ataque desceu: Aimed Shot e Volley ×0,80, Bolt Shot ×0,75,
  Piercing Bolt ×0,81, Lance Thrust ×0,80, Sling Stone ×0,80, Thrust ×0,84,
  Spark ×0,85.
- **Simulação a solo, tier 1 (8 rondas de afinação):** média ≈ 50 %, mas as
  armas de Precision ficam abaixo da meta de 45–60 %: funda ≈ 24 %, tomo ≈
  26 %, arco ≈ 34 %, besta ≈ 38 % (lança ≈ 50 %, lança de cavalaria ≈ 48 %).
  Motivo: nas builds da simulação todos põem +3 em Precision, por isso a
  vantagem de Focus destas armas é pequena (5 contra 4 por ronda) e não
  compensa −20 %. **Para o dono decidir:** aceitar, ou baixar a penalização
  (ex.: −10 % / −5 %) — fica registado em A158.
- Descrições de Berserk/Ignite acertadas aos números novos.

**Ficheiros:** `game-core/src/balance.ts`, `content/ability-power.ts`,
`content/abilities.ts`, `content/weapons/*/weapon.ts`, `content/skills/*`,
`scripts/balance/{normalize-abilities,tune}.ts`, `game-core/test/balance.test.ts`,
`docs/{REQUESTS,CHANGE_MAP}.md`.

### #99 — 2026-11-28 — Precision −10 %/−5 %, monstros aprovados, loot partilhado, C3

**Pedido:** 1. baixar a penalização da Precision; 2. proposta dos monstros e
armas "parece tudo bem" (D143); 3. cenário fica para já, mas o dono não gosta
do display das intenções dos inimigos nem da UI geral do combate (D145); 4. em grupo todos os drops são divididos exceto o ouro, que é igual para
todos, com um temporizador para dar claim (D144); fazer o C3.

**Resultado:**

- Precision: −10 % (principal) / −5 % (segundo) (D146).
- Loot (D144, A160): no fim de uma vitória em grupo, os itens achados pelo
  caminho (salas, eventos, monstros) vão para o mesmo sorteio Need/Greed/Pass
  que os do boss; o ouro da vitória é um só sorteio para todos; o tempo para
  dar claim cresce com o número de itens (60 s + 5 s por item acima de 6, até
  180 s; contador já visível no ecrã de vitória).
- **C3 (A159):** 8 tipos de dano; cada poder de herói e cada ataque de
  inimigo tem um; famílias com fraquezas (×1,5), resistências (×0,5) e
  imunidades a estados. No cartão do inimigo: "Weak / Resists / Immune"; no
  poder: o tipo (etiqueta colorida); em cada golpe "WEAK!" ou "Resisted" e no
  log "(weak spot!)"/"(resisted)". Ajustado para que cada tipo só seja mau
  num dos dois temas do tier 1 (golems resistem a corte/fogo; void a gelo).
- Normalizador passa a acertar os números das descrições ("+5 Strength",
  "Burn 5"…) sozinho.
- **Simulação a solo tier 1 (150 Rifts por arma):** média 48 %. Abaixo da
  meta: tomo 24 %, lança 31 %, machado duplo 32 %, arco 35 %, besta 37 %,
  lança de cavalaria 38 %, funda 41 %. As armas de Precision estão presas ao
  teto (o afinador não as pode subir acima do orçamento, D142) e ainda levam
  com as resistências; **para o dono decidir** se o afinador as pode
  compensar.

### #100 — 2026-11-28 — Armaduras que resistem aos tipos de ataque básicos

**Pedido:** os jogadores precisam de várias armaduras que resistam aos tipos
básicos de ataque: 3 por classe (leve, média, pesada) resistentes e uma de
cada tipo sem resistência.

**Resultado (A161):** 9 armaduras de corpo novas — Leve: Silkweave Robe
(corte), Layered Linen Robe (perfuração), Quilted Robe (impacto); Média:
Studded Jerkin, Brigandine, Gambeson; Pesada: Chain Hauberk, Lamellar
Cuirass, Reinforced Plate. As sem resistência são as que já existiam (Cloth
Robe, Padded Tunic, Plate Cuirass). −25 % do dano desse tipo; o cartão do
item diz "Resists Slash: −25%…" e o cartão do herói em combate "Armor
resists". Os ataques dos inimigos passam a ter tipo (garras = corte,
flechas = perfuração, pancadas = impacto…).

**Verificação (#99/#100):** lint, typecheck, `pnpm test` (game-core 220,
server 121, web 23) e `pnpm test:e2e` (14) passam.

### #101 — 2026-11-28 — "A Rift também pára; no telemóvel quase não dá para jogar"

**Resultado:**

- A correção do freeze (pedido #97) ainda **não está no `main`** (o Railway
  faz deploy do `main`) — no jogo online continua o problema até ao merge.
- Testado num telemóvel emulado (Pixel 7, toque): sem erros nem bloqueios;
  encontrados e corrigidos:
  - **As intenções dos inimigos tapavam o cartão de vitória/derrota** (e o
    botão "Return home"): deixam de aparecer quando a luta acaba e o cartão
    fica por cima de tudo (`CombatStage.tsx`, `.combat-overlay` z-index 30).
  - **A vez dos inimigos demorava 7–10 s** (parecia parado): o replay
    acelera quando há muitas ações — no máximo ≈ 2,4 s, pausas de impacto
    proporcionais (`COMBAT_PACE` em `combat-scene.ts`). Agora 3–5 s com a
    tua ação incluída.
  - **View Transitions desligadas em ecrãs táteis** e com movimento
    reduzido: num telemóvel lento o browser mostrava uma "fotografia" parada
    até 4 s ("Transition was aborted because of timeout")
    (`lib/view-transitions.ts`, `GameShell.tsx`, `HudTop.tsx`, `HomePage.tsx`).
  - As intenções dos inimigos já não saem pela direita do ecrã no telemóvel
    (centradas e em várias linhas, `combat.css`).
- Teste e2e novo `e2e/mobile.spec.ts`: uma luta inteira num telemóvel, falha
  se houver erro, se os controlos ficarem presos mais de 12 s ou se algo
  tapar o cartão do fim.
- O layout do combate no telemóvel (bonecos pequenos, muito espaço vazio em
  cima) entra no C7, com a UI do combate e as intenções (D145).

### #102 — 2026-11-28 — Visão: mundo RPG vivo, muito para fazer

**Pedido:** "O jogo tem que entreter a longo prazo e ter muito grind. E muita
coisa para fazer. Comprar terrenos. Montar casa. Conviver com a guild.
Missões. Etc. E vão ter história. E as células entre cidades vão ser guerra e
ter alguma mecânica gira com isso." "Queria um jogo tipo aqueles animes
isekai que dá para fazer tudo. Um mundo RPG vivo."

**Resultado:** registado como **D147** e no `ROADMAP.md`. Próximo passo:
uma proposta (como `docs/COMBAT_REDESIGN.md`) com terrenos e casas, guild,
missões e história, e a guerra pelos hexes entre cidades, para o dono
aprovar antes de implementar.

**Verificação (#101):** lint, typecheck, `pnpm test` e `pnpm test:e2e`
(15, com o do telemóvel) passam.

### #102/#103 — 2026-11-28 — Tipos de dano coerentes, limpeza dos itens, deploy, curandeiro, o que falta

**Pedido:** o tipo de dano das armas tem de ser coerente; rever todos os
itens dos jogadores e limpar/melhorar tendo em conta ajustes futuros; deploy
para o `main`; o que falta para o jogo ficar equilibrado e "AAA", para jogar
com amigos, divertido, profissões necessárias; curar nas cidades pagando.

**Resultado:**

- **Deploy:** o estado verificado do pedido #101 foi para o `main`
  (fast-forward, sem migrações); o resto deste pedido vai a seguir.
- **Tipo de dano numa só fonte:** cada arma tem `element` em
  `weapons/<tipo>/weapon.ts`; os seus poderes herdam-no (`abilityElement`);
  a tabela `ABILITY_ELEMENTS` fica só para skills e inimigos. Corrigido o
  chakram (dano mágico marcado como corte → **gelo**, "anéis de runas de
  gelo"); cada elemento mágico tem uma arma. A ficha da arma mostra
  "Physical · Slash". Famílias ajustadas para o gelo ter uma fraqueza:
  Brood fraco a fogo/gelo; Void resiste impacto.
- **Itens revistos:**
  - Armaduras por **tabela de classe × slot** (A162): corrigidas
    incoerências (botas leves com mais armadura do que o capuz; peças leves
    de cabeça/pés sem resistência mágica).
  - **Descrições só com sabor**: tiravam-se números/regras que já estavam
    errados (ex.: a lança "atinge as duas colunas", a maça "enfraquece");
    a ficha mostra a parte mecânica a partir dos dados.
  - O afinador ajustava o **Volley** do arco, que não está em nenhum item —
    passa a ajustar o **Marking Shot** (o que o arco dá). O Shadowstep também
    não está em nenhuma arma (corrigido o registo do pedido #97).
  - Poderes antigos sem item (Rend, Puncture, Shadowstep, Volley, Arcane Bolt,
    Mend) ficam para não partir personagens/corridas guardadas.
  - Teste novo `item-coherence.test.ts`: tipo de dano = o da arma, físico ↔
    corte/perfuração/impacto e magia ↔ os outros, armaduras pela tabela,
    descrições sem números/regras.
- **Curandeiro (A163):** em cada capital, barra "Healer" na página da cidade:
  cura toda a vida por ouro (mais caro do que poções). Rota
  `POST /characters/:id/city/healer/heal`, `CityDto.healer`.
- **O que falta:** `docs/GAME_GAPS.md` (equilíbrio, profissões necessárias,
  jogar com amigos, longo prazo, apresentação).

### #104 — 2026-11-28 — C7, Precision com dano coerente, visão do jogo, poderes únicos com níveis

**Pedido:** "Faz então o C7, bufa o dano das armas de precision para ficar
coerente e avança com a visão de jogo. E podes acrescentar mais poderes
únicos se quiseres. Não te esqueças dos níveis deles."

**Resultado:**

- **Precision (D149):** sai o teto; afinação de 12 rondas. Solo tier 1 ≈ 51 %:
  besta 57 %, lança de cavalaria 57 %, arco 46 %, tomo 46 %, funda 41 %,
  lança 31 %. **Ainda fora:** machado duplo 30 % (no poder máximo 1,6 — um só
  golpe de 3 Focus por ronda desperdiça dano contra grupos; é desenho, não
  números: **para o dono decidir** custo/área) e lança 31 %.
- **C7 (A165):** intenções dos inimigos em cartões legíveis; "⚔ Incoming"
  junto à vida (o dano que os inimigos apontam a ti nesta ronda, e o teu
  Dodge); sem texto de preenchimento na barra; telemóvel com campo mais
  baixo, bonecos maiores e intenções que cabem por cima de cada inimigo.
- **Poderes únicos (A164):** 9 skills novas com **bónus de nível** no M1 e no
  P (efeito extra; mostrados na página de skills e no tooltip da barra, com ✓
  quando desbloqueados). Motor: `effectsAtLevel`. Os livros caem como os
  outros.
- **Visão do jogo:** proposta completa em `docs/WORLD_VISION.md` (ciclo de
  jogo, terrenos e casas, guild, missões e história, guerra pelos hexes,
  mundo vivo, ordem sugerida e perguntas).
- Teste: `positions-statuses.test.ts` ("Skill level bonuses").

### #105 — 2026-11-28 — Jobs importantes: NPCs artesãos e mercadores ambulantes

**Pedido:** "Os Jobs têm que ser importantes. Tudo o que se faz nos Jobs tem
que haver NPCs espalhados pelo mundo que também fazem. Pedem os recursos e o
dinheiro e demoram tempo. No entanto, eles têm nível... É impossível um NPC
ser tão bom quanto um player com as profissões upadas. Tem que haver
mercadores ambulantes. Muitas coisas. Pensa nisso."

**Resultado:** registado como **D151**; proposta em `docs/NPC_TRADES.md`:
princípio ("tudo o que um jogador faz, um NPC faz pior, mais caro e mais
lento"), NPCs artesãos por sítio com teto Expert, −10 % de sucesso, grau
limitado, fila e tempo real; NPCs de recolha; caravanas, mercador errante,
contrabandista, mercador das Rifts; correio, quadro de encomendas entre
jogadores, selo do artesão; ligação à guerra; tabela "NPC vs jogador";
ordem para começar e 5 perguntas.

### #106 — 2026-11-29 — NPCs aprovados; passo 1: artesãos NPC nas capitais

**Pedido:** respostas às perguntas de `docs/NPC_TRADES.md` (D152); começar
pela ordem proposta; commit. O machado duplo pode ser mau contra vários
monstros.

**Resultado (A166):**

- **Artesãos NPC** em cada capital, um por profissão de crafting (10 por
  capital), com nome, rank e fila. Separador **Artisans** na página da cidade:
  receitas que o NPC sabe fazer no rank dele, materiais (tens / precisas),
  ouro, tempo e chance; **Order** entrega os materiais e o ouro; "Your orders"
  mostra o que falta e **Collect** na capital onde se encomendou.
- O resultado é decidido quando se encomenda e mostrado ao levantar
  (falha = materiais perdidos, como para um jogador).
- O NPC aprende com cada encomenda e sobe de rank, **nunca acima de Expert**;
  as receitas de Master e Grandmaster são só de jogadores.
- Núcleo `game-core/src/npc-artisans.ts`; BD `npc_artisans`, `npc_orders`
  (migração 0023); servidor `city.service.ts` (`npcOrder`, `npcCollect`,
  `artisansView`), rotas `POST /characters/:id/city/artisans/order|collect`;
  contrato `NpcArtisansDto` (`CityDto.artisans`).
- Testes: `game-core/test/npc-artisans.test.ts`, `apps/server/test/city.test.ts`.
- **Próximo (ordem aprovada):** NPCs de recolha → mercador errante → caravanas
  e correio → quadro de encomendas entre jogadores e selo do artesão → guerra.

### #107 — 2026-11-29 — Sem fila partilhada; ícones em vez de texto nos artesãos

**Pedido:** tirar a fila dos outros jogadores (com muitos jogadores seria
impossível fazer o que fosse); em vez dos textos, mostrar os ícones dos itens
que os artesãos fazem — demasiado texto.

**Resultado:**

- Cada jogador tem **a sua própria fila** com cada artesão (3 encomendas suas
  de cada vez); os outros jogadores nunca a ocupam (`npcBusy` conta só as
  tuas). A166 atualizado.
- O separador **Artisans** é agora uma **grelha de ícones** por artesão
  (o nome da receita aparece ao passar o rato); tocar num ícone mostra os
  materiais em ícones com "tens/precisas" (vermelho se falta), ouro, tempo,
  chance e **Order**. As encomendas são ícones com o tempo que falta e
  **Collect**.
- Servidor: `catalogueItem` (cartão de item para coisas que não tens — loja e
  artesãos), `ItemDto` nas receitas e nas encomendas (`NpcArtisansDto`).

### #108 — 2026-11-29 — Deploy de tudo

**Pedido:** "Dá deploy a tudo então."

**Resultado:** `main` avançado (fast-forward) até ao commit do pedido #107 —
inclui C7, poderes únicos com níveis, curandeiro, tipos de dano por arma,
armaduras por tabela, artesãos NPC (migração 0023, só tabelas novas: corre
sozinha no arranque do Railway com `db:migrate`).

### #109 — 2026-11-29 — NPCs de recolha e mercador errante (parte 1)

**Pedido:** "Sim, pode ser isso. A história vai para depois, deixa
placeholders" — avançar com NPCs de recolha, mercador errante, pontos de
interesse e contratos diários (D153).

**Resultado (parte 1, A167/A168):**

- **Estação "People"** em todos os hexes (no lugar de "Talk to people"): quem
  vive ali — gatherers NPC com ícones, preço e o teu stock (ex.: 7/10), e o
  **mercador errante** (ofertas se estiver aqui; senão onde está e até
  quando, com ligação ao mapa).
- **Gatherers NPC**: nas capitais um de cada (lenhador, mineiro, pescador,
  agricultor) e em ~1 em 8 hexes de terreno. Recursos básicos apenas; stock
  pessoal que repõe com o tempo.
- **Mercador errante**: um hex diferente a cada 3 h, 4 ofertas raras e caras,
  1 de cada por jogador.
- Capital: estação **Artisans** (atalho para os artesãos NPC).
- Núcleo `game-core/src/npc-locals.ts`; BD `npc_supply`, `merchant_purchases`
  (migração 0024); servidor `localsView`/`supplyBuy`/`merchantBuy`
  (`city.service.ts`), rotas `GET /characters/:id/locals`,
  `POST …/locals/supply/buy`, `POST …/locals/merchant/buy`; web
  `city/Locals.tsx` (`LocalsPanel`), `useLocals` (`city/api.ts`), estação
  `people` (`HomePage.tsx`).
- Testes: `game-core/test/npc-locals.test.ts`, `apps/server/test/city.test.ts`.

### #110 — 2026-11-29 — Pontos de interesse e contratos diários (parte 2 do #109)

**Resultado (A169/A170):**

- **Pontos de interesse** nos hexes de terreno (~1 em 10): santuário,
  acampamento, ruínas, aldeia — aparecem no painel **People** do hex com a ação
  do dia (rezar, descansar, procurar com teste BASE, ajudar). Textos
  `[story]` provisórios.
- **Contratos diários**: separador **Contracts** na cidade (e estação na
  capital): 3 por dia — entregar recursos, entregar produtos das profissões
  (as profissões passam a dar dinheiro todos os dias), caçar uma família de
  monstros nas Rifts. Ouro + reputação.
- As Rifts contam as mortes por família (`RunState.kills`) e, ao acabar,
  somam-nas ao contrato de caça de cada jogador que ficou.
- Núcleo `game-core/src/world-life.ts`; BD `poi_visits`, `contract_progress`
  (migração 0025); servidor `poiUse`, `contractsView`, `contractTurnIn`
  (`city.service.ts`), `addHuntProgress` (`rifts.service.ts`); rotas
  `POST …/locals/poi`, `POST …/city/contracts/turn-in`; contrato `ContractDto`,
  `LocalsDto.poi`, `CityDto.contracts`; web `Contracts` (`CityPage.tsx`), POI em
  `Locals.tsx`, ação `contracts` da capital.
- Testes: `world-life.test.ts`, `themed-drops.test.ts` (mortes), `city.test.ts`.

### #111 — 2026-11-29 — Os livros não explicam o que fazem

**Pedido:** (prints de Book: Judgement e Book: Headshot) os livros não
explicam o que fazem.

**Resultado:** o cartão do livro passa a mostrar, além dos ícones e custos:
os alvos e o tipo de dano; **os efeitos por extenso** ao nível que vais ter
(dano, cura, Dodge, estados, movimento); **o que significa cada estado** que
usa (ex.: "Marked: the next hit it takes is a guaranteed critical hit…");
de que posição se usa; e os **bónus de nível** (M1, P) quando os tem.
`ItemTooltip.tsx` (bloco `book-skill`).

### #112 — 2026-11-29 — Skills por extenso; combates sem animações

**Pedido:** a página das abilities também tem de dizer por extenso (print:
"Marked 32 for 2 turns"); os combates ficaram sem animações e parecem todos
bugados.

**Resultado:**

- **Textos dos estados** (`statusEffectText` em `content/abilities.ts`, usado
  por `describeEffects` em todo o lado): "Marked for 2 rounds: its next hit
  taken is a critical hit", "Weakened for 2 rounds: deals 32% less damage",
  "Bleed 3 per round…", "Stunned: loses its next round"…; e por baixo da
  descrição, **cada estado explicado** (`StatusHelp` em `EffectIcon.tsx`) na
  página de skills e nos livros.
- **Animações:** com o servidor de desenvolvimento e com o build de produção
  servido pelo servidor (como no Railway), as animações funcionam com Sword,
  Bow, Dagger e Fireball, sem erros. Causa provável: depois de um deploy, uma
  página aberta antes pede os ficheiros do build antigo, que já não existem;
  o canvas do combate não arranca e o jogo passa ao modo sem animação.
  Corrigido: o `index.html` sai **sem cache** (os ficheiros com hash com cache
  longa) e, se um ficheiro do build antigo falhar a carregar, **a página
  recarrega sozinha** uma vez (`lib/stale-build.ts`, `vite:preloadError`,
  `usePixiScene`). **Se voltar a acontecer: Ctrl+F5 e dizer-me.**

### #113 — 2026-11-29 — Ctrl para comparar itens

**Pedido:** ao ver itens, carregar em Ctrl (ou parecido) mostra o que estamos
a usar, para comparar.

**Resultado:** com **Ctrl** (ou ⌘) carregado, o cartão de qualquer item que
não esteja equipado mostra ao lado o(s) item(ns) equipado(s) no mesmo slot
("Equipped"); sem Ctrl aparece a dica "Hold Ctrl to compare with what you
wear". Funciona em todo o lado onde há cartões de item (mochila, armazém,
loja, mercado, guild). `ItemTooltipBody`/`useCompareHeld` (`ItemTooltip.tsx`),
`Tooltip` volta a posicionar-se quando o cartão cresce (`drag.tsx`),
`.item-compare` (`sheet.css`).

### #114 — 2026-11-29 — Armazém com 200 lugares

**Pedido:** alterar o tamanho do armazém para 200.

**Resultado:** `INVENTORY_RULES.storageSlots` = 200 (era 80); o valor por
defeito da coluna `characters.storage_slots` passa a 200 e a migração 0026
sobe todas as personagens existentes para 200. O armazém da guild (40) fica
igual.

### #115–#118 — 2026-11-29 — Cartão do item, tooltips por baixo das janelas, Professions, encomendas

**Pedidos:** a tooltip do item tem de estar bem mais organizada (está uma
confusão); algumas tooltips ficam por baixo das janelas; a página de
Professions está uma confusão; o "Collect" dos artesãos pode ser melhor e ter
a imagem do NPC (placeholder por agora).

**Resultado:**

- **Cartão do item (#115):** uma linha curta por baixo do nome ("Two-handed
  scythe · +3", "Light body armor"); **um número grande** — o teu dano com a
  arma (com tipo, Focus e atributos em etiquetas pequenas; o dano base numa
  nota) ou a armadura/resistência mágica; os requisitos numa só linha no
  fundo, a vermelho se não cumpres. `ItemTooltip.tsx`, `.tip-hero`,
  `.tip-chip`, `.tip-reqs` (`sheet.css`).
- **Tooltips dos ícones (#116):** abrem numa camada por cima de tudo
  (portal, posição fixa), nunca cortadas por painéis. `EffectIcon.tsx`,
  `.fx-tip-floating`.
- **Professions (#117):** factos numa linha; **receitas como grelha de
  ícones** (as bloqueadas apagadas com 🔒 e o rank numa linha); ao tocar,
  o detalhe: materiais em ícones com tens/precisas → produto, chance e
  mestria em etiquetas, **Make 1** e as tentativas (AP ou tempo); histórico
  numa linha; saiu o "Commissions" vazio. `ProfessionsPage.tsx`,
  `professions.css`.
- **Encomendas dos artesãos (#118):** cartões com **retrato do NPC**
  (placeholder: inicial e símbolo do ofício), ícone do item, barra de tempo e
  **Collect** que brilha quando está pronto; o retrato também no cabeçalho de
  cada artesão. `CityPage.tsx` (`NpcPortrait`), `city.css`; `startedAt` e
  `professionId` nas encomendas (`NpcArtisansDto`).

### #119–#123 — 2026-11-29 — Erros junto ao clique, Thorns no combate, cartão dos spells, página dos Rifts, bandeiras

**Pedidos:** (#119) a informação de quando algo falha devia aparecer ao pé do
sítio de onde vem e não no topo; (#120) o equipamento dá Thorns mas o combate
não o mostra — os inimigos perdem vida sem se perceber porquê; (#121) as
tooltips dos spells têm de ser uniformes e mais óbvias; (#122) a página dos
Rifts só devia falar do Rift do hex, não de todos nem do world boss; (#123) uma
bandeirinha com a nacionalidade do personagem (útil nas parties).

**Resultado:**

- **#119:** os erros (e o resultado de ler livros) aparecem numa bolha **junto
  ao botão ou item clicado**, somem ao fim de 6 s ou com um toque; sem clique
  recente ficam no sítio de antes. `FormError.tsx` (`NearMessage`),
  `.error-bubble`/`.alert-ok` (`global.css`); `EquipmentTab.tsx`.
- **#120:** o dano devolvido diz de onde vem: no combate aparece "Thorns" (ou
  "Riposte") junto ao número e o registo diz "takes N damage from Thorns"
  (`source` nas entradas `damage`: `engine.ts` `hurt`, `combat.ts`,
  `combat-timeline.ts`, `combat-text.ts`, `combat-scene.ts`). O Thorns do
  equipamento aparece nos ícones e no cartão do herói como estado que dura a
  luta toda (`shownStatuses` em `UnitChips.tsx`, `CombatPage.tsx`).
- **#121:** um único cartão para todos os spells (barra de combate, página de
  abilities, livros): ícone, nome e tipo/nível; custo e alvo em etiquetas; **o
  que faz**, uma linha por efeito com o seu ícone e **em quem cai** (ENEMY, YOU,
  ALL ALLIES…); posição, bónus de nível e atributos; o texto de ambiente no fim.
  `shared/ui/AbilityCard.tsx`, `ability-card.css`; `describeEffects`: "Heals
  X–Y HP" e "Dodge X–Y: avoids that much damage".
- **#122:** a página dos Rifts mostra só o Rift deste hex e os lobbies abertos
  **desse** Rift (sem hex com Rift: diz qual é o mais perto e a quantos AP). A
  lista de todas as entradas saiu (estão no mapa); o world boss e a arena PvP
  passaram para o painel "Beyond the Rifts" do mapa do mundo. `RiftsPage.tsx`,
  `WorldPage.tsx` (`WorldExtras`), `riftId` em `LobbySummaryDto`.
- **#123:** bandeira da nação (placeholder, **A171**) junto ao nome na barra de
  cima, na ficha, no lobby (membros e amigos a convidar), nos amigos e na lista
  de jogadores do mundo. `NationFlag.tsx`; `nation` em `CharacterRefDto`,
  `LobbyMemberDto` e `PresencePlayer` (`friends.service.ts`,
  `lobbies.service.ts`, `gateway.ts`).

### #124 — 2026-11-29 — Caravanas, correio, quadro de encomendas, selo do artesão, preços por região

**Pedido:** "avança com o 1" — o passo seguinte da economia viva
(`docs/NPC_TRADES.md` §3–§5): caravanas no mapa e correio pago; quadro de
encomendas entre jogadores e selo do artesão; ligação à guerra.

**Resultado (D154, valores provisórios A172–A175):**

- **Caravanas:** três caravanas andam entre as capitais pelo caminho mais
  curto por terra (uma estrada pontilhada no mapa, a carroça no hex onde
  estão). Descansam numa capital e partem para a outra. A posição sai do
  relógio (igual para todos, sem BD). No hex delas, em **People**: **compras**
  o que trazem de longe (produtos, materiais das Rifts, um livro — o teu stock
  por viagem) e **vendes-lhes** o que querem nessa viagem (produtos das
  profissões e materiais das Rifts, que as lojas não compram). O mapa lista
  onde está cada uma. `caravans.ts`, `city.service.ts` (`caravansView`,
  `caravanTrade`), `Locals.tsx`, `map-scene.ts` (`drawRoads`,
  `placeCaravans`), `WorldPage.tsx`, `world/caravans.ts`.
- **Correio:** na cidade, separador **Mail**: enviar até 4 itens + ouro a
  outro jogador pelo nome; custa ouro e demora conforme a distância à capital
  da nação dele; levanta-se em qualquer capital. Os itens viajam como cópia
  (saem do saco e voltam a ser itens ao levantar). Tabela `mail`.
- **Quadro de encomendas:** separador **Order board**: pede-se um produto de
  crafting com quantidade e recompensa (o ouro fica retido); quem o tiver no
  saco entrega, recebe o ouro e o item chega ao pedido por correio. Mostra o
  preço do NPC como guia. Tabela `craft_requests`.
- **Selo do artesão:** o equipamento feito por um jogador leva o nome de
  quem o fez ("⚒ Made by …" no cartão do item); o nome viaja pelo mercado,
  pelo armazém da guilda e pelo correio. Coluna `crafted_by` em `items`,
  `market_listings`, `guild_items`.
- **Ligação à guerra (1.º passo):** os NPCs cobram −10 % na terra da tua
  nação e +10 % numa estrangeira (A175). Quando houver território a mudar de
  mãos, conta quem controla a região.
- **Por decidir (pergunta ao dono):** escoltas e raids às caravanas — já
  aprovaste que jogadores de nações inimigas podem atacá-las (D152), mas
  faltam as regras: o que se ganha, o que a caravana perde, como se defende,
  e se só em guerra declarada.

Migração `0027_trade_mail_board`; módulo `apps/server/src/modules/trade/`;
testes `game-core/test/caravans.test.ts`, `apps/server/test/trade.test.ts`,
`city.test.ts` (caravanas).

### #125 — 2026-11-29 — Mapa do mundo: só amigos e fichas mais pequenas

**Pedido:** no mapa do mundo só aparecem os amigos; as fichas dos jogadores
têm de ser mais pequenas.

**Resultado:** o mapa e a lista do mundo mostram só tu e os teus amigos
(os outros continuam a ver-se no hex, no chat e no "here"). A lista chama-se
"Friends in the world". Fichas de 34 → 20 px de retrato, o nome passou para
cima da ficha (já não tapa o nome da capital). `WorldPage.tsx` (`useFriends`),
`map-scene.ts` (`Token`); e2e "players see each other in real time"
atualizado.

### #126–#127 — 2026-11-29 — Janela de loot clara (e sem ficar preso); trocas cara a cara

**Pedidos:** (#126) a tabela do Need/Greed está uma confusão, não se percebe o
que é cada item — tem de ser mais clara, com tooltips; ficou preso nessa
janela. (#127) uma forma de trocar itens com pessoas no mesmo hex (estilo
MMORPG).

**Resultado:**

- **#126:** a janela do fim da Rift cobre o ecrã todo (por cima da barra do
  combate) e desliza inteira; os botões **Back to Rifts / Return home ficam
  sempre visíveis no fundo** — era isso que prendia o jogador (a janela ficava
  cortada por baixo da barra). Cada item tem o **ícone com a tooltip completa**
  (o livro mostra o cartão do skill) e diz o que é ("Skill book: teaches
  Brace", "Material for crafting and upgrades", "Gear · Head"). Uma linha
  explica Need / Greed / Pass e quantos faltam; o tempo fica a vermelho nos
  últimos 10 s; no fim, "You won it!" em destaque. Secção "You received" para
  o que já recebeste. `EndOverlay.tsx`, `LootRoll.tsx`, `LootList.tsx`
  (`LootIcon`, `itemKindText`), `combat.css`; `card` (ItemDto) nas recompensas
  e nos itens do roll (`rifts.service.ts`, `combat.ts`).
- **#127:** no chat do hex, **Trade** ao lado de cada pessoa no teu hex. O
  outro recebe o pedido (Trade / Decline); abre-se a janela de troca para os
  dois: "You give" ⇄ "X gives", até 8 itens do saco e ouro de cada lado.
  **Qualquer mudança tira o "pronto" aos dois**; a troca faz-se quando ambos
  carregam em Accept, numa só transação (tudo é verificado outra vez: mesmo
  hex, itens no saco, ouro, espaço). Os itens mudam de dono tal como estão
  (bónus, qualidade, selo do artesão). Avisos em tempo real (mensagem
  `exchange.updated`). Tabela `exchanges` (migração 0028); módulo
  `apps/server/src/modules/exchange/`; web `features/exchange/`
  (`TradeWindow` em `GameShell.tsx`), botão em `HomePage.tsx`.

### #128–#129 — 2026-11-29 — Casas e terrenos (estilo Habbo); casas à venda

**Pedidos:** começar pelas casas e terrenos — dar mesmo para construir casas e
depois decorar estilo Habbo. Também casas à venda logo, e os jogadores podem
vender as suas casas.

**Decisões do dono (D155):** bairro em cada capital; construção por fases com
materiais das profissões + ouro; mobília da loja e das profissões/Rifts;
decoração primeiro. **D156:** casas acabadas à venda e venda entre jogadores.

**Resultado (valores provisórios A176–A178):**

- **Bairro (Houses, nas estações da capital):** comprar um lote (150) e
  construir, ou comprar logo uma casa acabada (1200). Lista das casas da
  capital (★ amigos, "à venda") para visitar.
- **Obra:** fundações → paredes → telhado, cada uma com materiais no saco
  (ícones com tens/precisas) e ouro.
- **Sala estilo Habbo:** sala isométrica com chão em losangos e duas paredes;
  escolhes uma peça da tua mobília, passas o rato pelo chão (fantasma verde /
  vermelho se não cabe), clicas para pousar; **R** roda. Clicar numa peça:
  rodar, mudar de sítio, apanhar. Tapetes ficam por baixo das outras peças.
  Separadores: a tua mobília, comprar, estilo (5 chãos e 5 paredes), sala
  (aumentar 6×6 → 8×8 → 10×10 com materiais) e vender a casa.
- **Mobília:** 24 peças desenhadas pelo jogo (placeholder); o ícone de cada
  peça é o próprio desenho. Loja de mobília básica; peças melhores nas
  profissões (receitas novas); **troféus** dos bosses das Rifts (20 %). A
  mobília é um item: troca-se, vende-se no mercado, leva o selo do artesão.
- **Visitas:** abre a casa de qualquer jogador da capital onde estás.
- **Vender casas (#129):** na sala, "Sell your house" com o preço; aparece no
  bairro como à venda; quem não tem casa entra, vê e compra (o ouro vai para
  o vendedor e a mobília vai com a casa).

Tabelas `houses`, `house_furniture` (migração 0029); módulo
`apps/server/src/modules/housing/`; web `features/housing/` (`HousePage`,
`IsoRoom`, rotas `/house` e `/house/:owner`).

### #130 — 2026-11-29 — Arrumar a capital (menos botões)

**Pedido:** está tudo muito confuso, muitos botões desnecessários em sítios
desnecessários. Das limpezas propostas, o dono escolheu **agrupar a
capital** (as outras — tirar "Travel" e o "tick", chat recolhido, filtros
simples — ficaram de fora).

**Resultado:** na capital, os 12 botões passaram a 7: **Shops** (loja e
mercado de jogadores), **Workshops** (ferreiro e artesãos), **Town square**
(contratos, quadro de encomendas, correio), **Storage**, **Houses**,
**People** (agora também com os Rumours) e Travel, com ícones diferentes. A
página da cidade tem os mesmos 4 lugares no topo e, por baixo, só os
separadores desse lugar. O Healer só aparece quando estás ferido.
`locations.ts` (`CAPITAL_PLACES`), `HomePage.tsx`, `CityPage.tsx`
(`GROUPS`, `.city-subtabs`), e2e "city storage".

### #131–#134 — 2026-11-30 — Sem scroll, eventos que importam, log do combate visual

**Pedidos:** (#131) tirar os scrolls — demasiadas barras de deslizar, em todos
os ecrãs; (#132) a janela dos eventos (ex.: Whispering Idol) é irrelevante e
pouco intuitiva; (#133) "continua tudo muito browser" — o dono escolheu
"barras de scroll e páginas" como o que mais incomoda; (#134) o log do
combate tem de ser mais visual.

**Resultado:**

- **#131/#133 — sem scroll:** medição ecrã a ecrã (1366×768, 1920×1080,
  telemóvel). Em computador nenhuma zona desliza:
  - ficha: atributos compactos (2 colunas; a tabela some enquanto há pontos
    por gastar), herói um pouco mais baixo;
  - profissões: lista compacta;
  - loja, mercado, armazém, saco: as grelhas **ajustam o tamanho das células
    ao espaço** (largura e altura);
  - **armazém com páginas 1–4** (50 lugares cada, com quantos tem cada uma)
    em vez de uma grelha de 200 a deslizar;
  - artesãos: lista de mestres à esquerda, o escolhido à direita (antes 10
    painéis empilhados).
    No telemóvel nada fica mais largo do que o ecrã (separadores, barra de
    estações e profissões passam a várias linhas); fica só um scroll por
    ecrã quando o conteúdo não cabe.
- **#132 — eventos:** cada escolha mostra a **percentagem** (verde/amarelo/
  vermelho, "Safe" sem teste), **quem tenta** (sempre o melhor do grupo nesse
  atributo — saiu a lista "Who attempts it?"), **✓ o que ganhas** e **✗ o que
  perdes** (incluindo Threat +1). Um sucesso dá ouro a todos (A179).
- **#134 — log:** cada ação é um cartão com o ícone da habilidade, quem age
  (azul = equipa, vermelho = inimigos) → alvo, e o resultado em etiquetas:
  dano a vermelho (crítico, ponto fraco, Thorns, Dodge), cura a verde, Dodge
  a azul, estados com o ícone, ☠ quando alguém cai. Rondas como títulos com
  a iniciativa.

Ficheiros: `sheet.css`, `EquipmentTab.tsx`, `professions.css`, `theme.css`,
`global.css`, `ItemGrid.tsx` (`start`, `--rows`), `CityPage.tsx`
(`STORAGE_PAGE`, artesãos), `city.css` (`.pane-fit`), `events.ts`
(`EVENT_RULES`, `describeEventEffects`), `run.ts` (`bestTester`, ouro),
`rifts.service.ts` (`onSuccess`/`onFailure`/`tester`), `combat.ts`
(`EventApproachView`), `RunPage.tsx`, `CombatLog.tsx`, `CombatPage.tsx`,
`combat.css`.

### #135 — 2026-11-30 — Oceano à volta do continente

**Pedido:** no mapa do mundo, oceano à volta (mais tarde haverá mais
continentes). **Resultado:** o mapa desenha mar até 14 hexes da costa, mais
escuro ao longe e com ondas; o mar não é viajável ("Open sea"). `map-scene.ts`
(`SEA_HEXES`, `SEA_MARGIN`). **Continente novo:** o mar já é calculado a partir
das terras de `worldMapHexes`, basta acrescentar terra.

### #136–#137 — 2026-11-30 — Dungeons a pé (proposta) e skills que valem a pena

**Pedidos:** (#136) as dungeons em vez de portas podiam ser algo mais visual;
as escolhas têm de ter impacto e ser divertido (solo e grupo) — o dono
escolheu "masmorra a pé", mas quer uma ideia mais concreta. (#137) os skills
são irrelevantes, mais vale spamar o ataque da arma — o dono escolheu **só
rebalancear os números**.

**Resultado:**

- **#136:** proposta concreta em `docs/DUNGEON_CRAWL.md` (planta vista de
  cima com nevoeiro, andar sala a sala, Threat por passos, cofre + chave,
  atalhos, papéis no grupo, tamanhos por tier). À espera das respostas do dono
  (§7).
- **#137:** o afinador tinha posto os ataques das armas acima do orçamento
  (até 1,6×) e os skills ficavam a 1× — por isso valia mais o ataque da arma.
  Agora os skills têm um **prémio de 1,45×** (A180): os 44 skills foram
  reescritos (dano, curas, Dodge e estados sobem ~30–90 %, conforme o
  arredondamento). Os ataques das armas não mudaram. `ability-power.ts`
  (`SKILL_POWER`, `powerOf`), `normalize-abilities.ts`, `balance.test.ts`.

### #138 — 2026-11-30 — Rank de aventureiro (E → S)

**Pedido:** um sistema de rank de aventureiro, tipo guilda das animes: todos
começam no rank E, o mais alto é o S, e sobe-se a fazer missões. Decisões
(D158): o rank dá missões melhores, acesso a Rifts e insígnia; sobe-se com
pontos + exame; os contratos diários viram missões da guilda.

**Resultado (A181):**

- **Adventurers' Guild** em cada capital (estação própria): cartão do rank
  com a barra de pontos e o estado do exame; **4 missões por dia** (entregar
  recolha, entregar produto, caçar, **vencer uma Rift** do teu tier), maiores
  e mais bem pagas a cada rank; cada uma dá **pontos de guilda**.
- **Exame:** com os pontos, vencer uma Rift do tier do exame (rank+1) sobe o
  rank — aparece no fim da Rift.
- **Acesso:** Rifts de tier 2 pedem rank D, tier 3 C, tier 4 B, tier 5 A
  (sozinho e em grupo); a página da Rift avisa antes de entrar.
- **Insígnia** (E cinzento, D verde, C azul, B roxo, A dourado, S a brilhar) ao
  lado do nome: barra de cima, ficha, lobby, amigos, lista do mundo.

Ficheiros: `adventurer.ts`, `world-life.ts` (`dailyContracts` por rank),
`characters.adventurer_rank`/`guild_points` (migração 0030), `city.service.ts`
(`adventurerView`, entrega com pontos), `rifts.service.ts` (missões de Rift,
exame, `assertAtRift` com o rank), `RankBadge.tsx`, `CityPage.tsx`,
`RiftsPage.tsx`, `locations.ts`.

### #139 — 2026-11-30 — Skills que são interessantes

**Pedido:** os skills são irrelevantes — mais vale spamar o ataque da arma; têm
de ser interessantes e complementar builds. O dono escolheu as quatro
direções: **burst que escala com a arma, preparar e rebentar, posturas/auras
e reações** (D158).

**Resultado (A182):**

- **Motor:** o dano pode ser **% do ataque da arma** (`weaponPct`: usa os
  números da arma, os upgrades +N e os atributos da arma — o skill melhora com
  a arma); um golpe pode **gastar um estado** do alvo (`consume`: +dano por
  ponto e ronda, ou ×, e devolve Focus); estados de **combate inteiro**
  (posturas); três **reações** novas: **Rage** (cada golpe recebido dá
  Strength), **Last Stand** (uma vez, abaixo de 30 % de vida, cura) e
  **Opportunist** (cada inimigo morto dá Focus).
- **Skills refeitos:** Flurry, Whirlwind, Headshot, Quick Jab (bursts com a
  arma); Berserk, Riposte Stance, Iron Skin, Battle Cry (posturas até ao fim
  do combate); Last Stand e Sniper’s Focus (reações); **novos: Hemorrhage**
  (rebenta o Bleed) e **Combust** (rebenta o Burn). Builds: Bleed (Quick Jab /
  Flurry → Hemorrhage), Fogo (Ignite / Wildfire → Combust), Gelo (Glacial
  Spike / Frost Nova → Shatterpoint), Marca (Expose Weakness / Shadow Strike →
  Headshot).
- Os tooltips explicam ("55% of your weapon's damage", "uses up Bleed… and
  gives back 1 Focus"); o orçamento de equilíbrio sabe valorizar tudo isto.
- O prémio de 1,45× (A180) mantém-se para os outros skills.

Ficheiros: `abilities.ts` (`AbilityEffect`, `describeEffects`, estados),
`engine.ts` (`weaponBasic`, consume, reações), `balance.ts`, `skills.ts`
(`skillAtLevel` com `weaponPct`), `elements.ts`, `combat.ts` (`STATUS_IDS`),
`EffectIcon.tsx`, `combat-scene.ts`, skills em `content/skills/*`.

### #140 — 2026-11-30 — Dungeons fixas no mundo (grutas, etc.)

**Pedido:** "também pode haver dungeons 'fixas' no mundo. Tipo grutas e isso.
Assim o mapa vai-se tornando mais interessante."

**Respostas do dono (D160):** Rift permanente; loot 1× por dia; ~2 por região.

**Resultado (A183):**

- 8 dungeons fixas (gruta, cripta, ruínas, mina, torre), duas por região, tiers
  1–5, cada uma com o seu nome e tema; a posição é escolhida de forma
  determinística (região, distância à capital/coração, terreno preferido).
- São Rifts que **nunca fecham** (`isRiftOpen`), com `MapHex.dungeon`; as Rifts
  diárias afastam-se delas. Entram-se pela página da Rift (solo ou lobby), com
  o rank de aventureiro do tier.
- **Loot 1× por dia:** a segunda vitória no mesmo dia (UTC) não dá itens, ouro
  nem troféu (`RunRewardsDto.dailyLootUsed`, aviso no fim da Rift); a
  reputação conta só as vitórias desse dia.
- Mapa: marcador próprio por tipo (rocha com boca, arco de pedra, cripta com
  cruz, torre) com nome e tier; etiqueta no hex; nota no cartão da Rift;
  ação "Enter Mossback Cave · tier 1" no ecrã do hex.

Ficheiros: `content/dungeons.ts` (novo), `world-map.ts` (`placeDungeons`,
`dungeonSites`, `dungeonHex`, `MapHex.dungeon`), `rifts.ts` (`siteRift`,
`RiftDef.dungeon`), `locations.ts`, `shared/combat.ts` (`RiftDto.dungeon`,
`RunRewardsDto.dailyLootUsed`), `rifts.service.ts` (`toRiftDto`, `finish`),
`rifts.repository.ts` (`victoriesIn(…, since)`), web `map-scene.ts`
(`dungeonMarker`), `WorldPage.tsx`, `RiftsPage.tsx`, `EndOverlay.tsx`; testes
`game-core/test/dungeons.test.ts`, `server/test/dungeons.test.ts`,
`world-systems.test.ts`, `helpers.ts` (`firstRiftSite` sem dungeons), e2e
`foundation.spec.ts`/`mobile.spec.ts` (Rift de tier 1 que não é dungeon).

### #141 — 2026-11-30 — Missões de aventureiro, não de guilda

**Pedido:** "as missões não são de guilda. São de aventureiro. Eu só
exemplifiquei." (D159)

**Resultado:** "guild points" passam a **adventure points** (`adventurePoints`
no código e contratos; a coluna da BD continua `guild_points`); o separador da
capital chama-se **Missions** e o grupo **Adventurer missions**; os textos
dizem "mission board" e "Rank up with adventurer missions".

Ficheiros: `world-life.ts`, `shared/city.ts`, `city.service.ts`,
`rifts.service.ts`, `schema.ts`, `CityPage.tsx`, `RiftsPage.tsx`, `locations.ts`.

### #142 — 2026-11-30 — Atividades só em tempo real

**Pedido:** tirar o AP das atividades; só se fazem com tempo real; enquanto
está a fazer não pode fazer mais nada (a minar num sítio, não pode sair); pode
cancelar quando quiser para fazer outra; ganha o proporcional ao tempo gasto.
(D159)

**Resultado:**

- Recolha e crafting **só por tempo** (`mode: 'ap'` é recusado; o "Make now"
  com AP desapareceu; só a reparação continua imediata).
- Com um trabalho a correr, **viajar e entrar em Rifts/lobbies** dá erro
  `BUSY` (`assertNotWorking`).
- **Cancel** no banner do trabalho: faz as tentativas correspondentes à
  fração de tempo gasta (arredondada para baixo) e devolve os materiais das
  que não chegou a fazer; o nó só gasta o que foi encontrado.

Ficheiros: `professions.service.ts` (`startJob`, `cancelJob`, `settleJob`,
`perform`), `professions.routes.ts` (`…/professions/jobs/cancel`),
`professions/busy.ts`, `characters.service.ts` (`move`), `rifts.service.ts`
(`assertFreeForRift`), `shared/errors.ts` (`BUSY`), `shared/professions.ts`,
web `api.ts` (`useCancelJob`), `ProfessionsPage.tsx`, `GatherPanel.tsx`;
testes `server/test/professions.test.ts`, e2e `foundation.spec.ts`.

### #143–#148 — 2026-11-30 — Here, Guild, Allies, People e rumores

**Pedido:** "Tira o travel do 'here'. Troca o allies por Guild. Os allies vai
para o canto superior direito e mais organizado. A guild só pode ter storage
quando comprar um terreno. Mete também a página da guild melhorzinha em termos
de organização de material. O People do here também está uma confusão. E podes
tirar os rumors." (D161)

**Resultado:**

- **#143** O Here já não tem a estação Travel; viaja-se pelo botão **World**.
- **#144** A barra de baixo tem **Guild** (ícone de estandarte, com o número de
  convites) em vez de Allies.
- **#145** Os amigos estão num botão no **canto superior direito** (com o
  número de pedidos) que abre um menu arrumado: adicionar por nome no topo,
  pedidos recebidos, **Online**, **Offline**, pedidos enviados; cada amigo numa
  linha com convidar para o lobby, profissões e remover. A página `/friends`
  deixou de existir (redireciona para o Here).
- **#146** O armazém da guild **só existe depois de comprar terreno** (A184:
  usa-se no terreno ou numa capital).
- **#147** Guild: cabeçalho com emblema e quatro números (reputação, membros,
  banco, terreno) e separadores **Members / Bank / Land & storage**. People:
  lista de quem está no hex à esquerda e, à direita, o que a pessoa escolhida
  oferece em cartões de item; o mercador ambulante, quando não está, aparece
  numa linha em baixo.
- **#148** Sem rumores (estação, painel e dados do servidor); os booms e os
  filões continuam, vistos nas etiquetas de cada recolha.

Ficheiros: `HomePage.tsx`, `GameShell.tsx`, `HudTop.tsx`,
`social/AlliesMenu.tsx` + `allies.css` (novos; saíram `FriendsPage.tsx`,
`AlliesTabs.tsx`), `router.tsx`, `LobbyPage.tsx`, `guild/GuildPage.tsx`,
`guild.css`, `city/Locals.tsx`, `city.css`, `guilds.service.ts`,
`professions.service.ts`, `shared/professions.ts` (sem `rumours`), saiu
`professions/Rumours.tsx`; testes `guilds.test.ts`, `professions.test.ts`,
e2e `foundation.spec.ts`.

### #149 — 2026-11-30 — A qualidade dos materiais conta; armazém por cidade

**Pedido:** os quatro pontos (o item herda a qualidade, mais sucesso, melhor
preço, receitas avançadas só com Fine+); "para melhorar armas vai ser preciso
de melhores materiais", dá para usar melhores em fases mais baixas mas não
compensa; mostrar bem o que se está a usar para não induzir o jogador em erro;
numa zona com armazém usam-se também os itens do armazém; cada cidade tem o
seu armazém; pagar para aumentar o armazém da cidade. Respostas do dono:
**um armazém por cidade**, **números + efeitos**, **escada nos upgrades**,
**+20 lugares a preço a subir** (D162).

**Resultado (A185–A187):**

- **Armazém por cidade:** `items.storage_city`; cada capital mostra só o seu
  ("Storage in West Capital (n/200)"), os outros aparecem como "Also stored: 3
  in East Capital"; tirar algo guardado noutra capital dá erro com o nome
  dela; botão **+20 slots · 500 gold** (o preço dobra; máx. 400). Migração
  0031 (`city_storages`; o que havia vai para a capital da nação).
- **Crafting:** cada material da receita mostra **um cartão por qualidade**
  que tens (cor da raridade, quantos, quantos estão no armazém); os pobres
  demais ficam bloqueados (✕), os que não chegam ficam cinzentos; vem
  escolhida a **mais barata que chega**; se escolheres melhor do que o preciso
  aparece um aviso amarelo ("Better than needed… It works, but it is not
  worth it"); por baixo, o resultado: "Makes **Superior** Leather Cap ·
  numbers +10% · 2 bonus effects · 68% success". O trabalho a correr diz o
  que está a usar. Os materiais vêm da mochila e do **armazém da capital**
  onde estás. Migração 0032 (`profession_jobs.material_grades`).
- **Item feito:** guarda a qualidade (`items.grade`): armas e armaduras com
  números ajustados e efeitos bónus; materiais feitos mantêm-na.
- **Ferreiro:** cada upgrade diz a qualidade pedida ("Fine or better"), o que
  vai gastar ("uses 1 Superior") e avisa "better than needed"; usa a mochila e
  o armazém desta cidade.
- **Caravanas:** um botão de venda por qualidade, cada um com o seu preço.
- **Rifts:** os materiais que caem têm qualidade pelo tier.

Ficheiros: `game-core/quality.ts` + `quality-core.ts` (novos),
`economy.ts` (`STORAGE_RULES`), `professions.ts` (`materialBonus`),
`equipment.ts`/`stats.ts`/`weapons.ts` (números pela qualidade), `schema.ts`
(`items.storage_city`, `city_storages`, `profession_jobs.material_grades`),
migrações 0031 e 0032, `bag.ts` (`placeWhere(…, city)`, `storageSlotsOf`,
`overflowCity`), `city.service.ts` (armazém por cidade, `expandStorage`,
`consumeGraded`, `planMaterialUse`, caravanas), `city.routes.ts`
(`storage/expand`), `professions.service.ts` (`materials`, `pickGrades`,
`consumeGrade`, `giveCrafted`), `professions.routes.ts`, `rifts.service.ts`
(`riftGrade`), `sheet.service.ts`, `shared/city.ts`, `shared/professions.ts`,
web `ProfessionsPage.tsx` (`MaterialPicker`), `CityPage.tsx` (armazém e
ferreiro), `Locals.tsx` (caravanas), CSS; testes `quality.test.ts`,
`city.test.ts`, `professions.test.ts`, TRUNCATE em `helpers.ts` e
`worker.test.ts`.

### #150 — 2026-11-30 — Melhorar armaduras até +10

**Pedido:** "também quero que dê para melhorar armaduras. Não está a dar de
momento. Até +10." (D163)

**Resultado (A188):** o ferreiro lista armas **e armaduras**; mesmas regras
das armas (ouro, probabilidade, quebra/Blessing Scroll, Void Essence nos +8 a
+10, qualidade mínima do pedido #149); a partir de +4 a armadura pede
Leather (leve), Linen (média) ou Iron Ingot (pesada); cada nível dá +10 % de
armadura e resistência mágica (também na ficha e no combate); a comparação
mostra Armor/Magic resist em vez de dano.

Ficheiros: `economy.ts` (`ARMOR_UPGRADE_MATERIALS`, `upgradeMaterial`,
`upgradeQuote`), `stats.ts` (`armorMultiplier`), `sheet.service.ts`,
`city.service.ts` (comparação), `shared/city.ts` (`UpgradeStatsDto`),
`CityPage.tsx` (`Blacksmith`, `UpgradeCompare`); testes `quality.test.ts`,
`city.test.ts`, e2e `foundation.spec.ts`.

### #151 — 2026-11-30 — Ícones sempre que se fala de itens

**Pedido:** "quando falas em itens, mete sempre os ícones deles por favor."
(D163)

**Resultado:** novo `ItemText` (encontra nomes de itens num texto e põe o
ícone ao lado) e `ItemName` (ícone + nome). Usados nas mensagens das cidades,
mercado, trocas, correio, guild, casa e People, em todos os erros (bolha junto
ao clique), no trabalho a correr e no resultado, no "Expected" da recolha, nas
receitas bloqueadas e nos textos do ferreiro (materiais das armaduras, Void
Essence, Blessing Scroll). **Regra para o futuro:** texto novo que nomeie
itens usa `ItemText`/`ItemName`.

Ficheiros: `features/items/ItemText.tsx`, `item-text.css`, `FormError.tsx`,
`CityPage.tsx`, `Trade.tsx`, `Locals.tsx`, `GuildPage.tsx`, `HousePage.tsx`,
`ProfessionsPage.tsx`, `GatherPanel.tsx`.

### #152 — 2026-11-30 — Ferreiro mais claro, com os ícones do que é preciso

**Pedido:** "o menu do Ferreiro também está horrível. Não devia aparecer os
ícones dos itens necessários?"

**Resultado:** o ferreiro passou a ter duas colunas. À esquerda, as armas e
armaduras que podem subir (ícone, nome, "Equipped", próximo nível e
probabilidade). À direita, o item escolhido: ícone grande, "+3 → +4", barra
de probabilidade; **cartões com ícone** para tudo o que custa — ouro, o
material (com a qualidade pedida, o que vai gastar e "⚠ better than
needed"), a Void Essence e o Blessing Scroll (um cartão que se liga e
desliga); os cartões em falta ficam a vermelho. Por baixo, a comparação
(agora/depois e o cartão do item depois da melhoria), o aviso do risco (a
vermelho; a verde com o scroll) e o botão "Upgrade to +4". As regras longas
ficaram num "How upgrades work" que se abre.

Ficheiros: `CityPage.tsx` (`Blacksmith`, `UpgradeCompare`; saiu `ItemRow`),
`city.css` (`.smith-*`), e2e `foundation.spec.ts`.

### #153 — 2026-11-30 — Ferreiro mais organizado; o que falta bem óbvio

**Pedido:** "a página do ferreiro está um bocado mal organizada. O compare
também pode estar melhor. E depois os itens, especialmente os em falta, também
podiam estar mais óbvio."

**Resultado:** à esquerda, a lista dividida em **Weapons** e **Armour**, cada
item com "Equipped" e "Ready for +N" (verde) ou "Missing items for +N"
(vermelho). À direita, uma **bigorna**: o item agora → o item depois (com o
selo +N), lado a lado e grandes, e a probabilidade num anel ao meio (passar o
rato mostra o cartão). **What changes**: uma linha por número, "3 → 4" e o
ganho num selo verde (+1). **Needed**: cada requisito numa casa grande com o
ícone, "tens/precisas", o nome e a qualidade pedida; com tudo, um ✓ verde; em
falta, a casa fica **vermelha, com ✕, o ícone apagado e "Missing N"**; o
Blessing Scroll é uma casa opcional que se liga. O botão diz **"Upgrade to
+N"** ou exatamente o que falta ("Missing: 2 Leather, 1 Void Essence").

Ficheiros: `CityPage.tsx` (`Blacksmith`, `SmithCompare`, `SmithNeed`; saíram
`UpgradeCompare`/`CompareRow`), `city.css` (`.smith-*`), e2e
`foundation.spec.ts`.

### #154 — 2026-11-30 — Cada melhoria tem de mudar alguma coisa

**Pedido:** "se tudo dá upgrade, tem que haver um balance maior no jogo. Visto
que o capacete +1 nem sequer muda nada do +0. Diria que tem que mudar sempre
algo. Mesmo que envolva dar balance aos rifts todos."

**Resultado (A189):** a armadura tem números pequenos (2 a 11), e +10 %
arredondava para zero. Agora cada nível dá 10 % do valor da peça mas **nunca
menos de +1** à armadura (e à resistência mágica, se a peça a tiver): o
capacete leve passa de 2 para 3, 4, … até 12 em +10. As armas já mudavam
sempre (+10 % às habilidades da arma). As Rifts **não** foram reequilibradas:
a simulação do equilíbrio usa equipamento +0, por isso nada muda a +0; ficou
em aberto decidir que nível de melhorias cada tier deve esperar.

Ficheiros: `stats.ts` (`ARMOR_UPGRADE_RULES`, `armorValue`; saiu
`armorMultiplier`), `sheet.service.ts`, `city.service.ts`, teste
`quality.test.ts`.

### #155 — 2026-11-30 — Simular as Rifts com armas, armaduras e melhorias

**Pedido:** "força então. Tens que simular os rifts com várias armas, várias
armaduras, e vários upgrades/bónus no equipamento, vários tiers de rift para
ter uma ideia." (aceite a tabela proposta: tier 1–2 +0, tier 3 +3, tier 4 +5,
tier 5 +7)

**Resultado (A190):**

- O simulador passou a vestir os heróis: conjunto completo de uma classe de
  armadura (ou só a túnica), melhorias na arma e na armadura, efeitos bónus
  em cada peça; as melhorias já contam nas habilidades da arma (antes o
  simulador ignorava-as). Modos novos: `SIM=gear` (matriz equipamento × tier)
  e `SIM=expected` (cada tier com o equipamento esperado: solo, duo e trio).
- A força dos tiers 3–5 subiu (vida até ×3,9, força até ×2,45 no tier 5);
  tiers 1–2 iguais. Assim, nos tiers altos o equipamento manda: no tier 4 um
  grupo de 3 com +0 ganha 20 %, com +5 ganha 95 %; no tier 5, +0 ganha 0–5 %,
  +7 ganha 70–80 %.

Matriz (`SIM=gear RUNS=20`; solo = média de 8 armas; grp = espada+escudo,
arco, tomo):

```
gear                    T1 solo/grp  T2 solo/grp  T3 solo/grp  T4 solo/grp  T5 solo/grp
+0 tunic only              39%/100%     19%/100%      1%/100%       0%/15%        0%/0%
+0 light set               42%/100%     21%/100%      1%/100%       0%/20%        0%/0%
+0 medium set              49%/100%     22%/100%      1%/100%       0%/20%        0%/5%
+0 heavy set               60%/100%     26%/100%      1%/100%       0%/30%        0%/0%
+3 medium, 1 bonus         79%/100%     49%/100%      3%/100%       0%/85%       0%/35%
+5 medium, 2 bonus         89%/100%     70%/100%      7%/100%       0%/95%       0%/65%
+7 medium, 2 bonus         91%/100%     78%/100%     10%/100%      1%/100%       0%/80%
+7 heavy, 2 bonus          92%/100%     75%/100%      9%/100%      0%/100%       0%/70%
+10 medium, 3 bonus        93%/100%     84%/100%     22%/100%      0%/100%       0%/85%
```

Notas: a solo, cada melhoria pesa muito (tier 1: 39 % → 93 %); os tiers 3+
continuam a ser para grupos; o conjunto pesado é o melhor a solo no tier 1
(60 % contra 42 % do leve). O duo fica fraco nos tiers 4–5 (5 % e 0 %): é um
trio que se pede lá.

Ficheiros: `content/rifts.ts` (`hpByTier`, `powerByTier`,
`riftTierModifiers`), `scripts/simulate-balance.ts` (`GEAR`, `ARMOR_SETS`,
`EXPECTED_GEAR`, `SIM=gear`, `SIM=expected`), teste `quality.test.ts`.

### #156 — 2026-11-30 — Metas de dificuldade a solo por tier

**Pedido:** "o tier 1 é aceitável com mau equipamento. O tier 2 é fácil solo
com bom equipamento. Tier 3 muito difícil com bom equipamento (solo). Por aí."
(D164)

**Resultado:** a matriz do pedido #155 já cumpre (tier 1 com +0: 39–60 %;
tier 2 com +5 a +10: 70–84 %; tier 3 com +7 a +10: 10–22 %). Ficou como meta
para futuras afinações (`SIM=gear`); nenhum número mudou.

### #157 — 2026-11-30 — Escolhas dos eventos mais bonitas; "Safe" só quando é

**Pedido:** "o popup de escolher ações nas dungeons está muito feio. E alguns
não podem ter a opção 'Safe'."

**Resultado:** cada escolha é um cartão (grelha de duas colunas): nome, selo
com a probabilidade (verde/amarelo/vermelho), descrição, quem tenta e com
que valor ("🎲 Ana tries · Might 9 vs 14"), e por baixo os resultados com
✓ (verde) e ✗ (vermelho). As escolhas **sem teste** só dizem **Safe** quando
nada nelas magoa; se custam alguma coisa (ex.: "Wait for it to clear" tira
Mana a todos, "Climb down and around" tira vida) dizem **Sure** a laranja e
mostram o custo ("− Everyone loses 15% Mana"). As descrições que se diziam
"safe" foram corrigidas. O evento tem um cabeçalho com símbolo e o texto em
itálico.

Ficheiros: `content/events.ts` (`eventEffectTone`, descrições),
`rifts.service.ts` (`costs`), `shared/combat.ts` (`EventApproachView.costs`),
`RunPage.tsx`, `rift-doors.css`; teste `game-core/test/event-tone.test.ts`.

### #158 — 2026-11-30 — Estações de crafting: pagar na cidade, grátis em casa

**Pedido:** "para usar as coisas das cidades (forja e isso) é preciso pagar.
Só não se paga se tivermos uma em casa." Respostas do dono: cidade (paga) ou
casa; paga-se por tentativa; o ferreiro fica como está; estações fabricadas
ou compradas (D165).

**Resultado (A191):**

- 10 estações novas (mobília): uma por profissão de crafting. Fabricam-se na
  própria profissão (receita de Apprentice) ou compram-se ao vendedor de
  mobília (600 ouro). Colocadas na casa, contam nessa capital.
- Fabricar (e reparar) só numa capital: com a estação em casa é grátis; sem
  ela paga-se a da cidade por tentativa (3/5/8/12/18/25 ouro pelo rank da
  receita), ao começar o trabalho; cancelar devolve a taxa das tentativas que
  não chegaram a ser feitas. No campo aparece "No Carpenter's Bench here" e
  o botão fica bloqueado.
- A página de cada profissão mostra a estação (ícone, "West Capital's
  Carpenter's Bench: you pay gold per attempt" / "Your … at home: free") e o
  botão diz o total ("Start · 1m 40s · 15 gold").

Ficheiros: `content/professions.ts` (`STATION_RULES`, `PROFESSION_STATIONS`,
`stationFee`, receitas), `content/furniture.ts`, `content/items.ts`
(`FurnitureDef.station`), `housing.ts` (`FURNITURE_SHOP`), `schema.ts`
(`profession_jobs.fee_paid`, migração 0033), `professions.service.ts`
(`stationsHere`, `stationFeeFor`, `payStation`, devolução ao cancelar,
`ProfessionDto.station`, `ActivityDto.fee`), `shared/professions.ts`,
`ProfessionsPage.tsx` (`station-bar`), `professions.css`; testes
`server/test/professions.test.ts` (`crafter()`).

### #159–#162 — 2026-11-30 — Fim da dungeon, reparação, estações e People

**Pedido:** "assim como o pop do fim da dungeon. Também não gosto do dropdown
do repair gear: quero uma solução mais visual e não quero que apareça o que
tem máxima qualidade. E essas coisas só podem ser usadas se na cidade tiver
os equipamentos — vou assumir que as capitais têm todos. A tab People também
está caótica e pouco intuitiva, especialmente com mercadores: devia abrir
noutro sítio; seleciona-se a pessoa e abrem todas as interações possíveis
(rumores, quests, mercado…); está muito pequeno e claustrofóbico." (D166)

**Resultado:**

- **#159** Fim da Rift: faixa no topo com símbolo e cor do resultado (dourado
  vitória, vermelho derrota, cinzento fuga) e o nome da Rift; recompensas em
  quadros (Reputação, Ouro, Itens, Rank se subiu); notas em destaque;
  "You received" com os cartões dos itens; equipamento danificado em linhas
  com ícone e barra de qualidade.
- **#160** Reparar: em vez da lista, uma grelha de cartões (ícone, nome,
  barra de qualidade, "equipped"/"Broken"); os itens com qualidade 100 não
  aparecem; sem nada para reparar diz-se isso.
- **#161** Já era assim (#158): todas as capitais têm todas as estações.
- **#162** People num ecrã próprio (`/people`, a estação People do Here abre-o):
  à esquerda cartões grandes de cada pessoa (com o que se pode fazer com
  ela), à direita o painel da escolhida — retrato, o que diz, e um separador
  por interação: **Buy**, **Sell** (caravanas, por qualidade), **Explore**
  (locais). Rumores e quests ficam como separadores futuros.

Ficheiros: `EndOverlay.tsx`, `combat.css`, `ProfessionsPage.tsx`
(`repair-pick`), `professions.css`, `Locals.tsx` (`PeoplePage`,
`LocalsPanel` com separadores), `city.css`, `router.tsx` (`/people`),
`HomePage.tsx`, `GameShell.tsx`; e2e `foundation.spec.ts`.

### #163 — 2026-11-30 — People como página-tipo; amizade com os NPCs

**Pedido:** gosta da página, mas: tirar o texto do mercador por baixo; o
Back devia ser geral; os separadores estão cinzentos; retrato do NPC maior,
em PNG sem moldura (placeholder ao estilo Darkest Dungeon); tooltip decente
em cada item; o Sell desformata com as raridades; **nível de amizade com os
NPCs** (mais interação → gostam mais → vendem mais e mais barato, mostrado
na interação); o painel esquerdo "muito IA"; animações em tudo. (D167)

**Resultado (A192):**

- **Amizade:** cada NPC (recolector, caravana, mercador) guarda os teus pontos
  (`npc_friendship`, migração 0034); cada item negociado dá +1 (+3 com o
  mercador). Níveis Stranger → Trusted com desconto até −20 % e até +10 de
  stock. No painel: corações, nível, vantagens ("−10% prices · +4 stock"),
  barra e "12/30 to Friend"; os preços com desconto mostram o antigo riscado.
- **Esquerda:** retratos como cartas à luz de vela — os não escolhidos a
  preto e branco e escurecidos, o escolhido aceso, com brilho a pulsar e uma
  vela por baixo; só esta coluna desliza se houver muita gente.
- **Direita:** retrato grande sem moldura (PNG placeholder em
  `features/city/npc/placeholder.png`, desenho em `art/npc/placeholder.svg`),
  nome, papel, a fala, a amizade, separadores gravados com sublinhado
  dourado, e os cartões dos itens com **tooltip completo** no ícone.
- **Sell:** cada qualidade é um botão numa linha própria por baixo do item.
- Tirada a linha do mercador no fundo.
- **Back geral:** `BackButton` (volta para onde vieste, ou para um caminho
  por defeito), no People, na capital, nas Rifts e nas casas (`PageHeader back`).
- **Animações:** entrada escalonada dos retratos e dos cartões, retrato a
  entrar, separadores com sublinhado que desliza, barra de amizade a encher,
  cartões que sobem ao passar, botões que afundam ao clicar, vela a tremer;
  desligadas com "reduzir movimento".

Ficheiros: `game-core/npc-friendship.ts`, `schema.ts` (`npcFriendship`),
migração 0034, `city.service.ts` (`friendships`, `befriend`, preços e
stock), `shared/city.ts` (`FriendshipDto`, `basePrice`),
`features/city/Locals.tsx` (reescrito), `people.css`, `city.css`,
`npc/placeholder.png`, `shared/ui/BackButton.tsx` + `back-button.css`,
`PageHeader.tsx`, `CityPage.tsx`, `RiftsPage.tsx`, `HousePage.tsx`; teste
`city.test.ts`; TRUNCATE em `helpers.ts` e `worker.test.ts`.

### #164 — 2026-11-30 — People: painel esquerdo compacto

**Pedido:** "agora o painel da esquerda está muito grande. Podia ser uma
versão melhor do que estava antes."

**Resultado:** a lista voltou a ser compacta (uma linha por pessoa): retrato
num medalhão redondo (a cara), nome, papel e o que se pode fazer ("BUY ·
SELL"). Os não escolhidos ficam a preto e branco e apagados; o escolhido
acende — medalhão a cores com aro dourado e luz quente que tremeluz, nome
dourado e um losango que aparece a rodar. Sem a faixa de cor à esquerda.
As classes passaram a `people-who*` (havia uma `.roster-card` antiga na
escolha de personagens que se misturava).

Ficheiros: `Locals.tsx`, `people.css`.

### #165 — 2026-11-30 — Aviso geral do que aconteceu; Back mais bonito

**Pedido:** "não gosto do pop que aparece a dizer o que fiz (comprar ou
vender) porque desformata a página. Vamos criar um geral para todas as coisas,
incluindo ler livros e isso. Em baixo mas por cima das coisas, de modo a não
desformatar. O Back também tem de estar mais bonito."

**Resultado:**

- **Avisos** (`Toaster` no `GameShell`, `toast()` / `useToastMessage`): o que
  acabou de acontecer aparece em baixo, ao centro, por cima da página (nada
  se mexe), com os ícones dos itens; desaparece sozinho em ~4 s (com uma
  linha que encolhe) ou com um clique; no máximo três de cada vez. Substitui
  as mensagens dentro das páginas: capital (loja, armazém, ferreiro…),
  mercado, correio e quadro de encomendas, guild, casa, People e ler livros /
  usar itens na ficha. Os **erros** continuam junto ao clique (pedido #119).
- **Back:** uma pequena placa de madeira escura com ponta para trás, aro
  dourado, medalhão dourado com a seta e letras gravadas; ao passar o rato
  recua um pouco e brilha.

Ficheiros: `shared/ui/toast.ts`, `Toaster.tsx`, `toaster.css`,
`BackButton.tsx`, `back-button.css`, `GameShell.tsx`, `CityPage.tsx`,
`Trade.tsx`, `GuildPage.tsx`, `HousePage.tsx`, `Locals.tsx`,
`EquipmentTab.tsx`.

### #166 — 2026-11-30 — A loja geral é o lojista do People; mercado à parte

**Pedido:** rework total da loja; não faz sentido estar em separadores com
as outras coisas: ou uma página de loja amigável com pesquisa decente, ou o
que se vende na loja passa para um NPC no People, com as mesmas ferramentas —
e então o People precisa de pesquisa e filtro (melhor aspeto, mais
condensado). O mercado vai ter uma página só para ele. (D168)

**Resultado (A193):**

- **Lojista** em cada capital, o primeiro da lista do People: retrato, fala,
  amizade, **Buy** (o stock da loja, com desconto de amigo) e **Sell**
  (equipamento usado da mochila). Rotas `locals/shop/buy` e
  `locals/shop/sell`; ganha-se amizade como com os outros NPCs.
- **Pesquisa e filtro** no People: campo de pesquisa com lupa e um filtro
  compacto em cápsula (All · Gear · Named · Materials · Consumables · Tools),
  para qualquer pessoa e separador.
- O painel da pessoa cabe no ecrã: só a lista de ofertas desliza; cartões
  mais baixos (botão na mesma linha do item).
- **Mercado** em `/market` (com Back); a capital ficou sem os separadores
  "Shops"; a estação da capital "Shops" passou a **Market**.

Ficheiros: `economy.ts` (`SHOPKEEPERS`, `shopkeeperOf`), `locations.ts`,
`city.service.ts` (`shopView`, `shopkeeperBuy`, `shopkeeperSell`),
`city.routes.ts`, `shared/city.ts` (`LocalsDto.shop`), `Locals.tsx`,
`people.css`, `CityPage.tsx` (sem `Shop`; `MarketPage`), `router.tsx`,
`HomePage.tsx`, `GameShell.tsx`; testes `locations.test.ts`, e2e
`foundation.spec.ts`.

### #167 — 2026-11-30 — People: retrato quadrado em cima; só a lista desliza

**Pedido:** "a imagem do NPC devia ficar em cima, um quadrado, até ao Buy;
não devia vir até abaixo na página. O scroll não devia ser na página toda,
mas dentro do painel dos itens (Buy para baixo). Fora isso, tudo impecável."

**Resultado:** o painel da pessoa passou a ter, em cima, o retrato num
quadrado (com luz quente por trás) ao lado do nome, papel, fala e amizade; por
baixo, a toda a largura, os separadores, a pesquisa/filtro e a lista. A página
ocupa a altura do ecrã e não desliza; só a lista de ofertas (e a lista de
pessoas, se houver muitas) desliza por dentro.

Ficheiros: `Locals.tsx` (`people-top-row`), `people.css`.

### #168 — 2026-11-30 — Notificações: ícones certos e TODAS em baixo

**Pedido:** "a notificação que aparece não tem os ícones certos. E quero
TODAS as notificações ali. Incluindo quando falha os livros e não dá para ler
livros."

**Decisões:**

- Os ícones dos itens nos textos (`DefIcon`) passam a usar o mesmo desenho do
  próprio item (arma, armadura, livro, ferramenta, mobília…), feito a partir
  da definição — antes era um glifo genérico por tipo.
- Todas as mensagens — sucessos **e erros** — vão para a notificação de baixo
  (substitui a bolha junto ao clique do pedido #119). Erros: vermelho, marca
  ✕, um pequeno abanão, ficam 6 s (os outros 4,2 s). O mesmo texto repetido
  seguido aparece uma vez.
- Livros: aprender ou não conseguir ler (falta de requisitos, já sabe…) é uma
  notificação (verde ou vermelha).
- O `Toaster` passou para a raiz da app (`main.tsx`): também no login/registo.
- Erros de validação de campos de formulário continuam junto ao campo; avisos
  fixos ("precisa de rank X") continuam no sítio.

Ficheiros: `ItemIcon.tsx` (`DefIcon`), `shared/ui/FormError.tsx`
(`FormError`/`NearMessage` → notificação), `toast.ts` (tom `error`,
`TOAST_ERROR_MS`, sem repetidos), `Toaster.tsx`, `toaster.css`, `main.tsx`,
`GameShell.tsx`, `EquipmentTab.tsx`, `WorldPage.tsx` (erro de viagem).

### #169 — 2026-11-30 — Ficha do herói refeita; point buy na criação

**Pedido:** "a página Hero (a do character) precisa de um full rework. E o
point buy tem que ser quando estamos a criar o personagem e temos que saber o
que dá cada atributo." Respostas: obrigatório gastar os 12 na criação; para
quem já existe, permitir reset total; e na Hero "as tooltips estão mal, está
mal organizado e não está com o aspeto bonito que andamos a tentar atingir".

**Decisões:**

- Criação: o point buy está lá (coluna direita) e é obrigatório gastar os 12
  pontos — o botão de criar só fica ativo com 0 por gastar; o servidor recusa
  o contrário. Cada atributo diz o que **um ponto** dá (ex.: Endurance "+6 HP ·
  +2% healing taken"), tem pips (5→10) e uma tooltip com tudo; os números do
  herói (Health, Mana, Initiative, Critical chance, Focus, Magic resist) mudam
  ao vivo e têm tooltip. Botões "Suggested for <kit>" e "Clear" (A194). Os
  kits passaram para a coluna esquerda.
- Reset (A194): 1 reset total grátis só para os personagens que já existiam
  (confirmado: os novos nascem com ele gasto, `attribute_resets = 1`); na ficha, "Reset points"
  → confirmação → os pontos voltam a ser distribuídos ali mesmo.
- Ficha (Equipment) refeita no aspeto do People: três painéis iluminados —
  herói num palco à luz de vela com o equipamento à volta e HP/Mana/Armor/
  Focus por baixo; atributos (o que cada ponto dá, pips, base + equipamento)
  e os números de combate em Offense / Defense / Support; inventário. Tabs com
  sublinhado dourado. Cabe no ecrã sem scroll.
- Tooltips: atributos e stats usam a mesma tooltip das cartas de itens
  (segue o rato, não é cortada); cada stat diz o que faz e de onde vem
  (`STAT_HELP`, feito a partir das regras).

Ficheiros: `game-core/src/attributes.ts` (`freeResets`,
`validateCreationAllSpent`, `resetAttributes`), `stats.ts` (`attributeGains`,
`STAT_HELP`), `db/schema.ts` + migração `0035_attribute_resets`,
`shared/src/api.ts` (`attributes` obrigatório, `attributeResetsLeft`),
`characters.service.ts`, `sheet.service.ts` (`resetAttributes`),
`characters.routes.ts` (`POST /:id/attributes/reset`), web
`AttributeBoard.tsx` + `attributes.css` (novo; substitui `AttributePicker`),
`CharacterCreatePage.tsx`, `CharacterSheetPage.tsx`, `sheet/EquipmentTab.tsx`
(`Traits`), `sheet/hero.css`, `api.ts` (`useResetAttributes`); testes
`characters.test.ts`, `character-sheet.test.ts`, e2e `foundation`, `mobile`,
`admin`.

### #170 — 2026-11-30 — Pesquisa e filtros iguais em todo o lado

**Pedido:** "o filtro parece que não tem nada a ver com o filtro do outro
sítio. Vê lá isso. Tudo homogéneo."

**Resultado:** uma só aparência para pesquisa e filtros — a do People: caixa
de pesquisa em pílula com lupa e filtro segmentado com o escolhido em
dourado. Aplica-se ao inventário (ficha), armazém, mercado, armazém da guilda,
biblioteca de skills e People (antes o tema sobrepunha-se à pesquisa do
People, que também ficava retangular).

Ficheiros: `shared/ui/filters.css` (novo, carregado em `main.tsx` depois do
tema), `sheet/AbilitiesTab.tsx` (classe `bag-search`).

### #171 — 2026-11-30 — Livros de skills raros: só Elites e bosses

**Pedido:** "os drops dos rifts estão afinados? Os spells/skills têm que ser
uma coisa rara. Basicamente, só elites podem dropar livros. E mesmo assim,
são raros. Tipo 10% os elites tier 5. Os bosses 5% tier 5."

**Antes:** o boss dava ~50% de um livro por Rift ganha (2 itens, ~29% cada),
a sala secreta ~68%, e o mercador ambulante e as caravanas vendiam livros.

**Decisões (confirmadas pelo dono):**

- Só Elites e bosses deixam livros, quando caem, com chance a subir com o
  tier: Elite 2 / 4 / 6 / 8 / 10 %; boss 1 / 2 / 3 / 4 / 5 % (tiers 1–5).
- Um rolo para o grupo (não por jogador): em grupo o livro vai para o
  Need/Greed; a solo fica para o jogador. Como todo o saque do caminho, só se
  guarda se a Rift for ganha.
- Livros tirados das recompensas do boss, da sala secreta, do mercador
  ambulante e das caravanas (estas passam a vender 4 coisas).
- Nota: subir uma skill ao nível N continua a pedir N livros (pedido #66);
  com esta raridade, os níveis altos ficam muito difíceis — a rever se for
  preciso.

Ficheiros: `game-core/src/content/rifts.ts` (`BOOK_DROP_RULES`,
`bookDropPct`, `ALL_SKILL_BOOKS`; sem `books()`), `rift/run.ts`
(`rollMonsterDrops`), `npc-locals.ts`, `caravans.ts`; testes
`book-drops.test.ts` (novo), `caravans.test.ts`.

### #172 — 2026-11-30 — Drops das Rifts revistos (todos, não só livros)

**Pedido:** "quanto mais para baixo é o tier, mais raro é o drop do livro"
(confirmado) e "drops gerais, não é só livros. Dá um check."

**Check feito (60 mapas por tier, por jogador numa Rift ganha):** raridade
(efeitos) já subia bem com o tier (Rare+ 2 % → 45 %), qualidade dos materiais
também; mas os **itens nomeados** saíam em ~19 % das vitórias pelo boss e em
64 % das salas secretas, iguais em todos os tiers; o boss dava 2 itens a cada
jogador em qualquer tier; e cada Rift dava 3–5 peças de equipamento.

**Decisões (confirmadas pelo dono):**

- Nomeados: só do boss final (rolo para o grupo, % por tier 0,5 / 1 / 2 / 3 / 5) e da sala secreta a metade disso; fora de todas as tabelas.
- Boss: 1 item por jogador (antes 2).
- Salas de loot: ~70 % materiais / 30 % equipamento, e +50 % de ouro.
  Sala secreta: acessórios e materiais raros com melhor qualidade (+25 no rolo
  de qualidade), +50 % de ouro.
- Livros (#171) mantêm-se: Elite 2–10 %, boss 1–5 % por tier.

Ficheiros: `game-core/src/content/rifts.ts` (`NAMED_DROP_RULES`,
`namedDropPct`, `ALL_NAMED_ITEMS`, `RIFT_DROP_RULES.secretGradeBonus`,
tabelas, `RIFT_GOLD_RULES`), `rift/run.ts` (nomeado do boss em
`rollMonsterDrops`, da sala secreta em `enterRoom`), `rift/loot-roll.ts`
(`LootRollItem.gradeBonus`), `apps/server/src/modules/rifts/rifts.service.ts`
(`riftGrade` com bónus); testes `book-drops.test.ts`, `lobbies.test.ts`.

### #173 — 2026-12-01 — Uma imagem para cada NPC

**Pedido:** "Como meto uma imagem para cada NPC específico?" → "quero, do
estilo dos itens".

**Decisões:**

- Como os ícones dos itens: uma pasta por NPC com a imagem dentro,
  `apps/web/src/features/city/npc/<slug>/_npc_portrait_<slug>.png`. Basta
  largar o ficheiro para aparecer.
- `<slug>` = id do NPC em minúsculas, tudo o que não é letra, número ou `-`
  passa a `_`. Procura: a pessoa → o papel → `placeholder.png`.
- Pessoas: `shop_west_capital`, `shop_east_capital`, `shop_north_capital`;
  `caravan_west-east`, `caravan_east-north`, `caravan_north-west`;
  `merchant_zarek_the_wanderer`; artesãos `<west|east|north>_<profissão>`
  (ex.: `west_blacksmith`); gatherers `supply_<q>_<r>_<terreno>`.
- Papéis (um retrato para todos): `shopkeeper`, `caravan`,
  `wandering_merchant`, `woodcutter`, `miner`, `fisher`, `farmer` e as
  profissões dos artesãos (`crafter`, `blacksmith`, `runecrafter`,
  `carpentry`, `leatherworking`, `tailoring`, `jewelcrafting`, `alchemy`,
  `cooking`, `scribing`).
- Artesãos: sem imagem continuam com a inicial + símbolo da profissão.
- PNG quadrado sugerido (512×512); o retrato é cortado para caber no quadrado
  (`object-fit: cover`).

Ficheiros: `apps/web/src/features/city/npc-art.ts` (novo), `Locals.tsx`,
`CityPage.tsx` (`NpcPortrait`), `city.css`; teste
`apps/web/test/npc-art.test.ts` (novo); `docs/CHANGE_MAP.md`.

### #174/#175 — 2026-12-01 — Retratos dos NPCs organizados por nome, numa só pasta

**Pedido:** "Não deviam estar organizados por nome? Está muito difícil
controlar isso." → "Preferia ter uma pasta para todos os NPCs".

**Decisões:**

- Substitui o esquema por id do #173. Agora:
  `apps/web/src/features/city/npc/<nome>/portrait.png`, todos na mesma pasta
  `npc/`, sem grupos.
- `<nome>` = nome do NPC em minúsculas com `_` (ex.: `brannoc_the_stout`).
  Procura: nome → papel (ex.: `woodcutter`, `shopkeeper`, `blacksmith`) →
  `placeholder.png`.
- As pastas de todos os NPCs e papéis já existem (com `.gitkeep`); basta pôr
  lá o `portrait.png`. Um teste falha se faltar a pasta de algum NPC.
- Os gatherers (nomes repetidos e aleatórios) só têm retrato por papel.
- Os artesãos têm o mesmo nome nas 3 capitais, logo o mesmo retrato nas três.

Ficheiros: `npc-art.ts`, `Locals.tsx`, `CityPage.tsx`, pastas `npc/*/`,
teste `apps/web/test/npc-art.test.ts`, `docs/CHANGE_MAP.md`.

### #176 — 2026-12-01 — Retrato sem moldura e miniatura focada na cara

**Pedido:** tirar o quadrado atrás do retrato no ecrã People (deixar só o
PNG) e corrigir a miniatura redonda, que não focava a cara num retrato
512×512.

**Decisões:**

- Retrato grande: sem fundo, borda nem sombra; a imagem inteira aparece
  (`object-fit: contain`), assente em baixo.
- Miniatura: os retratos verdadeiros têm um zoom próprio (2×, centrado na
  parte de cima-meio, onde fica a cara num busto 512×512). O placeholder
  mantém o zoom antigo.
- Guia para os retratos: PNG 512×512 com fundo transparente, busto com a
  cara na parte de cima-meio (como o do Brannoc).

Ficheiros: `apps/web/src/features/city/people.css`, `Locals.tsx`,
`npc-art.ts` (`NPC_PLACEHOLDER`), `docs/CHANGE_MAP.md`.

### #177 — 2026-12-05 — Revisão do código, ícones de itens/danos/efeitos e pesquisa nos NPCs

**Pedido:** "Vê o código todo. Retifica o código todo. Organiza-o. Vê bem os
itens e a forma de alterar e adicionar ícones aos itens e danos, etc. Não
deixes código desnecessário ou mal formatado. Nos NPCs mete também o que
vendem com searchs e isso."

**Decisões:**

- **Limpeza:** formatação Prettier em todo o repositório; removido código sem
  uso (`AppearanceEditor.tsx`, `NearMessage`, `listCustomItemDefs`/
  `listCustomAbilityDefs`, `isDungeonId`, `MAX_QUALITY`, `capitalAt`,
  `jobApCost` + `JOB_RULES.craftApCost` (trabalhos só em tempo real desde o
  #142), `roomTypeName`, tipos `GuildIcon`/`RiftId`/`SkillId`, parâmetros sem
  uso no motor de combate); ~240 seletores CSS de classes que já não existem.
- **Ícones — uma regra só (`docs/ICONS.md`):** tudo encontrado pelo nome do
  ficheiro em `packages/game-core/src/content/`. Qualquer item (não só
  materiais/ferramentas) pode ter o seu ícone:
  `items/<grupo>/<id>/_item_icon_<id>.png`; as variantes partilhadas
  (capacetes, botas, cintos, máscaras, livros) passaram para
  `items/_variants/`. `ItemIcon.tsx` mudou para `features/items/` (é usado
  em todo o lado) e tem a ordem de procura num só sítio.
- **Tipos de dano com ícone** (antes só texto): `damage-types/<tipo>/_damage_icon_<tipo>.png`,
  com desenho provisório na cor do tipo até haver PNG. Aparecem nas tooltips
  de armas e habilidades, cartões de habilidade, leitura do combate,
  fraquezas/resistências dos inimigos e armaduras que resistem.
- **Efeitos (estados e intenções):** `effects/<id>/_effect_icon_<id>.png`
  substitui o desenho dentro da moldura redonda.
- As pastas de todos os tipos de dano e efeitos já existem (com `.gitkeep`);
  basta pôr o PNG. `pnpm icons` lista o que tem imagem e onde pôr o que
  falta (`--missing` só os que faltam). O teste `content-folders.test.ts`
  falha se um nome de ficheiro não for um id real.
- **NPCs (People):** a pesquisa passou para cima da lista e procura em
  **todos**: só ficam as pessoas que vendem ou compram algo que combine, cada
  uma mostra os ícones do que vende (ou do que combina) e cada separador
  mostra quantos resultados tem. Os filtros (Gear, Materials…) ficam no
  painel. Os artesãos das capitais também têm pesquisa ("o que fazem").
- `buckler.webp`/`quiver.webp` não eram usados: movidos para `art/source/`.

Ficheiros: `apps/web/src/features/items/{art.ts,ItemIcon.tsx}`,
`shared/ui/{DamageType.tsx,damage-type.css,EffectIcon.tsx,effect-icons.css,AbilityCard.tsx,FormError.tsx}`,
`characters/sheet/ItemTooltip.tsx`, `rifts/CombatPage.tsx`, `rifts/combat.css`,
`city/{Locals.tsx,people.css,CityPage.tsx}`, `content/items/_variants/`,
`content/damage-types/`, `content/effects/`, `scripts/icons.ts`
(`pnpm icons`), `docs/ICONS.md`, `docs/CHANGE_MAP.md`,
`game-core/test/content-folders.test.ts`, `e2e/foundation.spec.ts`.

### #178 — 2026-12-05 — Código separado por contexto, páginas homogéneas, carregamento mais leve

**Pedido:** "Organiza o código. Separa-o por contexto. Mete mais fácil de
navegar e optimizado. E mais importante, mete-o homogéneo e coerente entre
páginas."

**Decisões:**

- **Pastas por contexto (web):** `features/combat` (ecrã de combate, antes
  dentro de `rifts`), `features/people` (People e os retratos dos NPCs:
  **(no #179 passaram para `packages/game-core/src/content/npcs/`)**),
  `features/market` (mercado, antes dentro de `CityPage.tsx`),
  `features/items` (ícone, tooltip, grelhas, filtros, arrastar). A cidade
  tem um ficheiro por serviço (`Storage`, `Blacksmith`, `Artisans`,
  `Contracts`, `Healer`); o `CityPage.tsx` passou de 1244 para ~110 linhas.
  CSS também separado: `rifts.css` (fora do `combat.css`), `market.css`.
- **Peças comuns em `shared/ui`, usadas por todas as páginas:**
  - `Page`: o mesmo começo em todas as páginas do jogo (Voltar, título, uma
    frase, ações à direita, mesma largura). Aplicado a People, Cidade,
    Mercado, Casa, Guilda, Profissões (e perfil de outro jogador), Rifts,
    World Boss. Removidos botões "Voltar" duplicados.
  - `Tabs`: um só estilo de separadores (o do People: gravado, sublinhado
    dourado) em People, ficha do herói, cidade (com segunda linha mais
    pequena), casa, guilda e admin — antes havia 5 estilos diferentes.
  - `SearchBox` + `FilterChips`: a mesma pesquisa e filtro em todo o lado.
  - `Loading`: o mesmo "a carregar".
  - `Tooltip`/`useHover` saíram do ficheiro de arrastar itens.
  - `art.ts` (imagens por nome) e `AbilityIcon` passaram para `shared/`.
- **Optimizado:** cada página é carregada só quando é aberta; o JavaScript
  inicial passou de ~1066 KB para ~795 KB. ~300 linhas de CSS de estilos
  antigos de separadores/pesquisa removidas.
- Ecrãs com layout próprio ficam como estão: o hex (Here), o mapa, a ficha do
  herói (já usa os `Tabs`), login/personagens, lobby e admin.

Ficheiros: `apps/web/src/shared/ui/{Page,Tabs,Filters,Loading,Tooltip}.tsx`,
`tabs.css`, `filters.css`, `shared/art.ts`, `app/router.tsx`, pastas
`features/{combat,people,market,items,city}`, páginas que usam `Page`/`Tabs`,
`apps/web/test/npc-art.test.ts`, `docs/CHANGE_MAP.md`, `ARCHITECTURE.md`,
`CLAUDE.md`.

### #179 — 2026-12-05 — Botões estragados no People e onde mudar os retratos dos NPCs

Pedido: "extragaste ai uns quantos botões — e não encontro a cena para mudar as
imagens dos npcs e isso" (com captura do People em produção: lista de NPCs e
ofertas cobertas por uma moldura cinzenta, texto ilegível).

- **Causa:** no #178 as páginas passaram a carregar a pedido, e o CSS de cada
  página também. A regra base `.item-icon` (`position: relative`, tamanho) está
  em `sheet.css`, que só chegava ao abrir a ficha do herói; sem ela, a moldura
  do ícone (`::after`, `inset: 0`) esticava-se pela linha inteira. Além disso,
  o CSS das páginas chegava depois do `theme.css` e passava-lhe à frente.
- **Correção:** `apps/web/src/app/styles.ts` importa todos os `.css` logo no
  início e pela ordem de antes (features → `global.css` → `theme.css` →
  `game-feel.css` → `filters.css`); o JavaScript das páginas continua a
  carregar a pedido. Um só ficheiro CSS no build. Teste novo
  `apps/web/test/styles.test.ts`: falha se um `.css` não estiver na lista ou
  se o tema não vier depois das features.
- **Retratos dos NPCs** passaram para junto das outras imagens:
  `packages/game-core/src/content/npcs/<nome>/portrait.png` (os que o dono
  carregou — `farmer`, `miner`, `woodcutter` — estão lá). `docs/ICONS.md`
  atualizado.

Ficheiros: `apps/web/src/app/styles.ts`, `apps/web/src/main.tsx`,
`apps/web/test/styles.test.ts`, `apps/web/src/features/people/npc-art.ts`,
`apps/web/test/npc-art.test.ts`, `packages/game-core/src/content/npcs/**`,
`docs/ICONS.md`, `docs/CHANGE_MAP.md`.

### #180 — 2026-12-05 — NPCs na base de dados, editados no Admin

**Pedido:** "Se um dia quiser mudar o que eles vendem, tem que ser no código?
Devia haver algum tipo de base de dados para controlar o nome e localização
deles" → "faz isso então". Escolhas do dono: retratos por **upload no
Admin**; recolectores **gerados + manuais**; caravanas **também**.

**Decisões (D169, A195, ADR-058):**

- Tabela `npcs` (um NPC por linha: tipo, nome, saudação, ativo, capital,
  hexágono, ofício, profissão e ranks, rota, o que vende) e `npc_portraits`
  (imagem do retrato). A base de dados vazia é preenchida com os NPCs atuais
  (`DEFAULT_NPCS`), com **nomes únicos** (os artesãos e recolectores
  repetiam-se entre capitais).
- Admin → separador **NPCs**: lista com filtro por tipo, capital e nome;
  editar nome, sítio, saudação, o que vendem; ativar/desativar; criar NPCs
  novos; **upload do retrato** (PNG/WebP/JPEG até 2 MB). As mudanças valem
  logo no jogo, sem deploy.
- Ids fixos: amizade, encomendas e stock continuam ligados ao mesmo NPC
  quando o nome muda. O tipo de um NPC não muda depois de criado.
- Por tipo: lojista (capital + stock); artesão (capital, profissão, rank
  inicial e máximo); recolector (hexágono, ofício, stock — vazio = o habitual
  do ofício); mercador (stock fixo opcional — vazio = rotação aleatória);
  caravana (rota entre duas capitais, stock fixo opcional).
- Recolectores do mapa sem linha na tabela continuam gerados e passam a ser
  **anónimos** (nome = ofício). Pôr um recolector num hexágono substitui o
  gerado nesse hexágono.
- Retrato: o do upload primeiro; depois as pastas do repositório
  (`packages/game-core/src/content/npcs/<nome>/` e `…/<ofício>/`, sítio definido no #179); depois o placeholder. As pastas por nome
  vazias foram apagadas (ficam as dos ofícios, úteis para os anónimos, e a
  do Brannoc). A amizade com o mercador passou de `merchant:<nome>` para
  `merchant:zarek` (migração).

Ficheiros: `packages/shared/src/npcs.ts` (novo), `shared/city.ts`
(`merchant.id`, `merchant` pode ser null, `orders[].npcId`);
`game-core/src/content/npcs.ts` (novo: registo, `DEFAULT_NPCS`,
`shopkeeperIn`, `friendshipIdOf`, `greetingOf`, `npcProblem`),
`npc-artisans.ts` (`npcArtisans()`), `npc-locals.ts` (`suppliersAt`,
`gathererGoods`, `wanderingMerchant` pode ser null), `caravans.ts`
(`caravans()`), `content/economy.ts` (sem `SHOPKEEPERS`);
`db/src/schema.ts` + migração `0036_npcs.sql`; servidor
`modules/npcs/*` (novo), `app.ts`, `city.service.ts`; web
`admin/NpcEditor.tsx` (novo), `admin/api.ts` (`useNpcs`, `useSaveNpc`,
`useNpcPortrait`), `AdminPage.tsx`, `admin.css`, `catalog.ts`,
`auth/guards.tsx`, `people/PeoplePage.tsx`, `city/Artisans.tsx`, `people/npc-art.ts`,
`world/map-scene.ts`; testes `game-core/test/npc-registry.test.ts`,
`server/test/npcs.test.ts`, `e2e/admin.spec.ts`, `web/test/npc-art.test.ts`
e os testes antigos de NPCs.

### #181 — 2026-12-05 — Handoff para continuar noutra conversa

**Pedido:** "Depois faz o handoff para começar a conversa noutro sítio".

**Feito:** `HANDOFF.md` reescrito com o estado atual (branch, o #180 por
enviar para o `main`, o que foi feito nos pedidos #173–#180, o que espera
pelo dono, como correr localmente e cuidados).

Ficheiros: `HANDOFF.md`, `docs/REQUESTS.md`.

**Nota (#180/#181):** foram feitos noutra conversa ao mesmo tempo que os
#177/#178 desta lista; juntados por cima da reorganização do #178 (pastas
`features/people`, `city/Artisans.tsx`).

**Junção com o `main` (2026-12-05):** o dono perguntou porque não aparecia no
Admin do Railway — o #180 só estava no branch. Juntado por cima dos #177/#178
(conflitos em `PeoplePage.tsx`, `CityPage.tsx` → `city/Artisans.tsx`,
`npc-art.test.ts` e docs; pastas por nome vazias apagadas outra vez em
`people/npc/`). Verificado: lint, typecheck, `pnpm test` (game-core 277,
server 148, web 27, worker 3, db 2) e `pnpm test:e2e` (18) — tudo verde.

**Segunda junção (2026-12-05):** entretanto o `main` recebeu o #179 de outra
conversa (CSS carregado todo no início; retratos dos NPCs passaram para
`packages/game-core/src/content/npcs/`). Os pedidos desta conversa passaram a
#180 (NPCs na base de dados) e #181 (handoff), também no código, no ADR-058 e
no `HANDOFF.md`. `npc-art.ts` lê a pasta nova, mantendo o retrato do Admin em
primeiro; pastas por nome vazias apagadas em `content/npcs/` (ficam os
ofícios e o Brannoc).

### #182 — 2026-12-05 — Artesãos no People

**Pedido:** "agora os artisans também deviam estar no People. Semelhante ao
People, com o sistema de Artisans."

**Feito:**

- Cada artesão da capital onde estás é uma pessoa do People: retrato, papel
  (profissão · rank), saudação (a do Admin ou a habitual) e um separador
  **Order**. A meio do pedido o dono pediu "mete bonito… também com search":
  cada receita é um cartão igual aos das outras lojas (ícone com tooltip,
  nome, ouro, quantidade, tempo, chance) com os materiais (tens/precisas) e o
  botão **Order**. A pesquisa do People e os filtros (Gear, Materials…)
  encontram também o que os artesãos fazem.
- Separador **Your orders (n)** no artesão com as tuas encomendas a ele
  (barra de tempo, **Collect**); encomendas noutras capitais aparecem numa
  faixa no topo do People.
- **Decisão de interface (como o lojista no #166):** o separador Artisans
  saiu da cidade; o lugar "Workshops" ficou só com o ferreiro e passou a
  chamar-se "Blacksmith". O botão Artisans da Home leva ao People. Regras e
  servidor iguais.

Ficheiros: `apps/web/src/features/city/Artisans.tsx` (peças reutilizáveis),
`people/PeoplePage.tsx`, `people/people.css`, `city/CityPage.tsx`, `city/api.ts`,
`game/HomePage.tsx`, `e2e/foundation.spec.ts`, `docs/CHANGE_MAP.md`.

### #183 — 2026-12-05 — Reinos dos Rifts, identidades dos monstros e armas

**Pedido:** "o que continuar agora?" → opção 4: identidades dos monstros,
regras por tema, sabores da escalada e pares de armas (D143,
`docs/MONSTERS_AND_WEAPONS.md`). A meio, o dono pediu: "cada dungeon tem que
ter um tema óbvio. Vamos dizer que cada rift abre um reino diferente. Assim os
players quando precisam de certos itens vão fazer determinados rifts para
droparem os items. Assim também é mais fácil ir adicionando monstros e
temáticas". Respostas: distribuição de monstros recomendada; qualquer reino
em qualquer tier.

**Feito:**

- **Um reino por pasta** (`packages/game-core/src/content/realms/<id>/`):
  `realm.ts` (nome, descrição, materiais, regra, escalada, força, salas e
  boss) e `monsters.ts` (as habilidades e os monstros só desse reino). Peças
  comuns em `realms/kit.ts`. Adicionar um reino = copiar uma pasta e
  registá-la em `content/themes.ts` (explicado no topo do ficheiro).
- **Regra visível em cada combate** (Decay, Refraction, Sacrifice, Tide,
  Instability) com contador; aparece por cima do combate.
- **Escalada com sabor do reino** quando um inimigo repete um ataque (dano,
  Dodge, Strength, Chill, mais alvos); a intenção diz o que ganha.
- **Monstros com identidade:** horda dos Husks, Hound atrás do mais ferido,
  Abomination que devora Husks, Shard Spitter que explode, Fanatic mártir,
  Siren que se cala quando lhe batem.
- **Todos os reinos em todos os tiers**, com a força de cada reino afinada
  pela simulação (`SIM=themes TIER=1 pnpm sim`).
- **Cartão do Rift** mostra o reino, a regra e os materiais que dá.
- **Armas:** Espada Training Sword passa a ter **Riposte** (em vez de
  Cleave); Besta Light Crossbow passa a ter **Reload & Pin** (em vez de
  Piercing Bolt). Estado novo **Pinned**. Cleave e Piercing Bolt continuam a
  existir para itens feitos no Admin.
- Valores provisórios em A196; decisão D170; ADR-059.

**Por fazer:** os pares das outras armas (§1 de
`MONSTERS_AND_WEAPONS.md`); a interface de combate C7 (D145) — perguntar ao
dono o que não gosta.

Ficheiros: `packages/game-core/src/content/realms/**`, `content/themes.ts`,
`content/abilities.ts`, `content/enemies.ts`, `content/items.ts`,
`content/elements.ts`, `content/ability-power.ts`, `balance.ts`,
`combat/engine.ts`, `combat/state.ts`, `rift/run.ts`,
`packages/shared/src/combat.ts`, `apps/server/src/modules/rifts/rifts.service.ts`,
`apps/web/src/features/combat/{CombatPage,UnitChips}.tsx`, `combat.css`,
`combat-scene.ts`, `shared/ui/{EffectIcon,AbilityIcon}.tsx`,
`features/rifts/RiftsPage.tsx`, `game-core/src/content/effects/pinned/`,
testes `game-core/test/realms.test.ts` (novo), `rift-themes`,
`character-system`, `server/test/{rifts,dungeons,lobbies}.test.ts`,
`scripts/simulate-balance.ts`, `scripts/balance/fuzz-combat.ts`, docs.

### #184 — 2026-12-16 — Combate 2: skills com ocasião, builds e ecrã novo

**Pedido:** "Ecrã de combate C7" → o dono explicou: as intenções dos inimigos
são difíceis de ler, está tudo muito confuso, graficamente desinteressante, não
se nota a exclusividade de cada jogador (o aspeto dos heróis fica para os
gráficos); o HUD "mexe demasiado, os ícones não são evidentes, é difícil ler
efeitos, é difícil saber o dano real que vamos levar, está muito IA". Mandou
dois prints de referência (Darkest Dungeon 2 e outro com a intenção por cima
do inimigo e um grupo de skills por herói). E ainda: "é desinteressante e quase
que nos obriga sempre a spammar a mesma coisa, porque funciona"; "gostava que
fosse interessante fazer builds diferentes. Tipo WoW. Cada skill tem um
objetivo para ocasiões diferentes" e jogo de skills entre a equipa; "quero
muitos skills e ideias interessantes… o sistema de skills está confuso e não
diferencia"; "a forma de aprender skills tem que ser evidente"; "trata do menu
de skills"; "tudo no jogo precisa de ícones mais evidentes e centrados. Como
um jogo e menos como um browser game".

**Decisões (D171, A197):** papéis que nascem da build (C); recarga + condições

- preparar/aproveitar (talentos na fase 2); Codex + treinadores (C); ordem:
  documento de desenho primeiro, depois motor → catálogo → aprender → menu →
  ecrã de combate, com maquetas antes do menu e do ecrã.

**Feito:** `docs/SKILLS_REDESIGN.md` — diagnóstico, regras novas (recarga,
"brilha quando", marcas e COMBO, golpes pesados com dano real, papéis e bónus
de papel), catálogo de 60 skills (12 por papel, com origem Trainer ou reino),
o Codex e os treinadores, fases e as decisões para o dono (§7). Nada de código
ainda.

Ficheiros: `docs/SKILLS_REDESIGN.md` (novo), `docs/REQUESTS.md`,
`docs/CHANGE_MAP.md`, `ROADMAP.md`.

**Revisão do dono (D172):** "só quero que dês balance às skills. Algumas
skills podem não precisar de recarga. Não quero builds diretamente, apesar de
haver skills meio específicas." → saem os papéis e o bónus de papel (os 5
grupos ficam só para ler e filtrar); 10 skills passam a recarga 0; o
equilíbrio de todas as skills pela simulação entra na fase 2 do documento.

**Feito — fases 1–2 (2026-12-17):** motor (recarga e "uma vez por luta",
"brilha quando", marcas e COMBO, dano real e golpes pesados nas intenções, 12
estados novos), catálogo de 60 skills (12 por grupo, cada uma com recarga,
brilho, grupo e origem), 17 skills retiradas que continuam a funcionar e se
fundem na substituta (migração 0037, nível mais alto), livros só do reino da
Rift (as de treinador nunca caem), equilíbrio pela simulação (`SIM=skills`;
resultados em `docs/SKILLS_REDESIGN.md` §8) e o mínimo de interface (número
da recarga no ícone, moldura dourada ao brilhar, dano real e golpe pesado a
vermelho nas intenções, recarga/brilho/origem no cartão).
Ids novos `bulwark` e `mend_wounds` (os nomes `shield_wall`/`mend` já eram
poderes de arma). Tier 2 ficou mais difícil (vida ×1.35, dano ×1.15) e o
limite de poder subiu para 2 para manter os alvos D139/D164.
Fica em aberto **A198** (força dos heróis com skills).

Ficheiros: ver `docs/CHANGE_MAP.md` → Habilidades → Pedido #184.

### #185 — 2026-12-17 — Mais "jogo", menos "browser" (PC); revisão do código

**Pedido:** "repara que não está muito jogo. Está muito browser. Com muita
informação e pouco bonito. Corrige isso (ignora o mobile, vai ser só para PC
praticamente). Dá um check no código todo, optimiza, melhora e unifica o que é
preciso."

**Estado:** recebido; a seguir ao #184.

**Passo 1 — maquetas (2026-12-18).** O dono disse "Continua o trabalho", por
isso seguimos a proposta: maquetas primeiro, código depois.

- Capturas atuais em 1920×1080: `SIZES=fullhd` no teste "screens fit"
  (`e2e/foundation.spec.ts`) limita os tamanhos de ecrã.
- Diagnóstico:
  - texto a mais em todo o lado (missão em parágrafo, descrição e coordenadas
    da cidade, "1 online · tick", chat sempre aberto);
  - no combate há etiquetas e números pequenos, nome/HP do herói duplicado à
    direita e "Incoming 5" em texto;
  - os locais da cidade são uma fila de caixas pequenas;
  - a barra de baixo parece navegação de site.
- Maquetas em `docs/mockups/185-game-look.html` (combate, cidade, herói):
  - intenção grande por inimigo, com dano real e alvo;
  - dano total previsto sobre o herói e parte amarela na barra de HP;
  - habilidades grandes com tecla, custo em losangos, recarga em número
    grande e moldura dourada quando "brilham";
  - botão "End Turn" redondo e fixo;
  - locais como medalhões sobre a cena, nome da cidade em faixa e objetivo
    numa só linha;
  - chat recolhido num botão e barra de baixo como "dock" de ícones com
    teclas;
  - herói em "paper doll" com atributos em ícone + número.

**Passo 2 — aplicar ao jogo (2026-12-18).** O dono aceitou as maquetas, com
uma condição: não estragar decisões artísticas já tomadas (ícones próprios,
personagens em ossos com a armadura e os itens visíveis no corpo). Disse
também que "algumas coisas ainda têm muito aspeto de browser". As maquetas
usavam silhuetas provisórias; no jogo ficam os retratos, os riggings e os
ícones pintados. Só mudou a "moldura" à volta.

- Barra de baixo: passou a dock de ícones grandes, com tecla (C, M, H, K, G)
  e nome ao passar o rato.
- HUD de cima: sem "1 online · tick" e sem as palavras "Health", "Action
  points" e "gold" (só para leitores de ecrã).
- Cidade:
  - a cena ocupa o ecrã inteiro, sem caixa à volta;
  - nome em faixa ao centro, com a descrição no tooltip;
  - objetivo e atividade numa linha clicável;
  - estações em medalhões redondos em arco;
  - chat recolhido num botão com a última frase.
- Combate:
  - Log e Abandon como botões redondos;
  - temporizador redondo;
  - regra do reino só com o nome;
  - intenções em medalhão com número grande;
  - dano a caminho em "−N" grande;
  - habilidades maiores, sem nomes nem efeitos por baixo (estão no tooltip);
  - "End turn" redondo;
  - sem o próprio herói repetido à direita;
  - log fechado invisível.
- Ficha: a ajuda do saco passou a um "?" com tooltip.
- Unificação: `station-bar` era usado para duas coisas (estações da cidade
  e estação de um craft). O dos ofícios passou a `craft-station`.
- Bug encontrado pela bateria de testes: congelamento permanente. O Drowned
  Thrall aplica Chill três vezes por ronda, e o herói voltava a congelar todas
  as rondas até morrer (o teste com 999 HP morreu na ronda 117).
  - Correção: o Frozen passa a dar a mesma ronda de "Steadfast" que o Stun já
    dava, e durante essa ronda o Chill pára um abaixo de congelar (A199,
    provisório).
  - Os testes de Rift do servidor, que falhavam ao acaso, passam agora 5 em 5.
  - O teste "confirming the plan resolves the round" aceita que um Stun salte
    uma ronda.
- Verificação:
  - `pnpm lint` 0 e `pnpm typecheck` 0;
  - `pnpm test`: game-core 343, db 2, server 149, web 36, worker 3;
  - e2e: 16 passaram, mais o de Rift numa segunda corrida (na primeira falhou
    por causa do Chill, já corrigido); o de telemóvel continua a falhar
    (mobile ignorado).

**Ficheiros:**
- `apps/web/src/features/game/{GameShell.tsx,HomePage.tsx,game.css,nav-hotkeys.ts}`
- `apps/web/src/features/game/hud/HudTop.tsx`
- `apps/web/src/features/combat/{CombatPage.tsx,combat.css}`
- `apps/web/src/features/characters/sheet/EquipmentTab.tsx`
- `apps/web/src/features/professions/{ProfessionsPage.tsx,professions.css}`
- `apps/web/src/styles/{global.css,theme.css}`
- `apps/web/test/nav-hotkeys.test.ts`
- `packages/game-core/src/combat/engine.ts`
- `packages/game-core/test/positions-statuses.test.ts`
- `apps/server/test/rifts.test.ts`
- `e2e/foundation.spec.ts`

**Passo 3 (pedido #186).** O cabeçalho comum de todas as páginas
(`PageHeader`) mudou:
- o título fica numa faixa ao centro, com Back à esquerda e as ações à
  direita;
- o parágrafo de explicação passou para trás de um "?" (aparece ao passar o
  rato ou com o foco).

Assim mudam de uma só vez as páginas Rifts, People, mercado, ofícios, guilda,
armazém, casa e outras.

O e2e de Rift esperava sempre Focus para o Riposte na ronda 2. Um Chill do
Unmaker (inimigo aleatório) deixava só 1, por isso agora o teste espera por
uma ronda com Focus suficiente.

**Estado:** em curso. Falta:
- o conteúdo de alguns ecrãs (lista de ofícios em texto, painéis do mapa do
  mundo);
- fazer a revisão e unificação do código (há muito CSS repetido entre
  `game.css`, `theme.css` e `global.css`).

### #186 — 2026-12-18 — "Avança"; explorar o jogo e ver onde falha o game loop

**Pedido:** "Está bom. Avança. Depois explora aí o jogo e vê onde falha. O
loop do Slay the Spire é fixe. Este parece que tem pouco game loop."

**Decisões:**
- continuar o #185 noutros ecrãs (cabeçalho comum, ver o passo 3 do #185);
- jogar o jogo como jogador e comparar o ciclo com o do Slay the Spire;
- escrever o diagnóstico e propostas, sem decidir game design sozinho
  (regra 4).

**Estado:** em curso.
