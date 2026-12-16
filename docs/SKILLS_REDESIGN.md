# Skills e combate 2 — desenho para aprovar (pedido #184)

> Documento para o dono decidir. **Nada aqui está implementado.** Os números
> são de partida; os finais saem da simulação (`pnpm sim`) como no
> `COMBAT_REDESIGN.md`. Nomes das skills em inglês (é o que o jogador vê).

## 0. Porquê

Queixas do dono (2026-12-16):

- O combate é **desinteressante** e **obriga a spammar a mesma coisa, porque
  funciona**.
- O sistema de skills "está giro, mas **confuso e não diferencia muito**".
- Quer **builds diferentes como no WoW**: cada skill com um **objetivo para
  ocasiões diferentes**, e **jogo entre os membros da equipa**.
- **A forma de aprender skills tem de ser evidente.**
- A interface do combate mexe demasiado, os ícones não são evidentes, é
  difícil ler efeitos e o dano real que vamos levar; "muito IA".
- **Tudo no jogo** precisa de ícones mais evidentes e centrados — "como um
  jogo e menos como um browser game".

### O que está mal hoje (dados de 2026-12-16)

- 46 skills dos livros; **quase todas são "dano numa coluna + um estado"** por
  1–3 Focus. Repetidas: Brace ≈ Riposte Stance; Guardian ≈ Oathkeeper; Heal ≈
  First Aid ≈ Purify; Lightning Bolt ≈ Shadow Bolt ≈ Combust ≈ Holy Light.
- **O único custo é o Focus** (e mana): sem recarga nem condições, ganha
  sempre a skill com mais efeito por Focus → spam.
- **Nenhuma skill depende do que outra fez** (exceto o `consume` de poucas),
  por isso não há jogo de equipa.
- Aprender: só livros raros (Elite 2–10 %, boss 1–5 %, pedido #171) e o
  jogador **não sabe que skills existem nem onde caem**.

## 1. Objetivos

- Cada skill tem **uma ocasião** em que é a melhor escolha, e é fraca ou
  inútil fora dela. Nenhuma skill ganha sempre.
- **Builds**: o que preparas nos 8 lugares define o teu **papel** (tanque,
  cura, dano, controlo, apoio), sem classes fixas. Misturar é permitido.
- **Equipa**: um herói **prepara**, outro **aproveita**; um grupo combinado é
  mais forte do que a soma.
- **Aprender é evidente**: o jogador vê todas as skills e o caminho para cada
  uma.

**Não-objetivos (agora):** arte final dos heróis (vem com os gráficos);
talentos à WoW (os bónus de nível já existentes ficam; talentos = fase 2);
PvP.

**Anti-objetivos (falhou mesmo que funcione):**

- Uma skill ou rotação que continua a ganhar sempre (spam com outro nome).
- Solo injogável: as metas do D139/D164 mantêm-se (tier 1 a solo 45–60 %).
- Regras que só se entendem a ler o código: tudo o que importa tem de se ver
  no ecrã (ícone, número, "brilha agora").

## 2. Caminhos considerados

| Caminho                                     | Troca                                                  | Escolha  |
| ------------------------------------------- | ------------------------------------------------------ | -------- |
| A — Papéis fixos (classes tanque/cura/dano) | Equipa muito clara; solo difícil; prende o jogador     | —        |
| B — Sem papéis, só combinações              | Livre, mas os grupos não têm identidade                | —        |
| **C — Papéis que nascem da build**          | Builds à WoW sem classes; solo jogável com build mista | **Dono** |

Para tirar o spam, o dono escolheu juntar **recarga + condições + preparar e
aproveitar**; **talentos** ficam para a fase 2.

Para aprender, o dono escolheu **C = Codex + treinadores** (livros raros por
reino, à vista no Codex; treinadores nas capitais para um conjunto inicial).

## 3. Regras novas do combate

### 3.1 Recarga (cooldown)

- Cada skill tem **Recarga 1–5 rondas**: depois de usada só volta N rondas
  depois. **Recarga 1 = uma vez por ronda.**
- **Sem recarga (0)** só o ataque básico da arma ("pão") e as ações básicas
  (Dodge, mudar de posição). Assim há sempre algo para fazer com o Focus que
  sobra, mas não é a melhor jogada.
- O 2.º poder da arma ("jogada") passa a ter recarga 2.
- Algumas skills são **1× por combate** (reviver, Last Stand, Battle Cry).
- No ecrã: o ícone escurece com o número de rondas a faltar, centrado.

### 3.2 Condições — "Brilha quando…"

- Cada skill tem **uma** condição que a torna muito mais forte (normalmente
  ×1,5–×3 ou um efeito extra). Exemplos de condições:
  - o alvo tem uma marca (Frozen, Bleed, Burn, Shock, Mark…);
  - o alvo **prepara um golpe pesado** (ver 3.4);
  - um aliado / o próprio está abaixo de 35 % de vida;
  - 3 ou mais inimigos vivos;
  - o alvo ainda não agiu nesta ronda / é a tua 1.ª ação da ronda;
  - estás na linha da frente / de trás.
- No ecrã: quando a condição se cumpre, **o ícone da skill acende** (moldura
  dourada) — vê-se sem ler nada.

### 3.3 Preparar e aproveitar (marcas) + COMBO

- As **marcas** são os estados que já existem: **Bleed, Burn, Chill → Frozen,
  Shock, Poison, Mark, Vulnerable, Pinned**, mais uma nova: **Staggered**
  (perde a próxima intenção de dano).
- Skills **"prepara"** põem marcas; skills **"aproveita"** gastam-nas para um
  efeito grande (o `consume` que já existe no motor).
- **COMBO:** se a marca foi posta **por outro herói**, quem a aproveita faz
  **+50 %** e ambos recebem **+1 Focus**. Aparece "COMBO" grande no ecrã.
  A solo não há COMBO, por isso **as metas a solo não mudam**; em grupo
  compensa combinar.

### 3.4 Golpes pesados

- Uma intenção inimiga é **pesada** quando faria ≥ 25 % da vida máxima do
  alvo (ou o monstro a carrega 1 ronda). Mostra-se grande, a vermelho, com o
  **dano real** depois de armadura/resistências e o alvo.
- Há skills feitas para responder: Stagger, Taunt, Guardian, Riposte, Stun,
  Silence. Isto dá a "ocasião" a meio combate.

### 3.5 Papéis

- Cada skill pertence a **um** papel: **Guardian** (tanque), **Healer**
  (cura), **Striker** (dano), **Controller** (controlo), **Support** (apoio).
- O papel do herói = o que tem mais skills preparadas (pode ser misto).
- **Bónus de papel** (proposta, para o dono decidir — §7): com **4+** skills
  de um papel ganha o bónus desse papel:
  - Guardian: começa cada ronda com Dodge 3;
  - Healer: curas +15 %;
  - Striker: +10 % crítico;
  - Controller: os estados que põe duram +1 ronda;
  - Support: os buffs que dá duram +1 ronda e dão +1 Focus ao aliado 1× por ronda.
- Os 8 lugares mantêm-se (dá para 4+4 = dois bónus, ou um build puro).

## 4. O catálogo — 60 skills (12 por papel)

Colunas: **F** = Focus, **M** = mana, **R** = recarga (rondas; "1×" = uma vez
por combate), **Prepara/Aproveita**, **Origem** (Trainer = treinador nas
capitais; nome do reino = livros desse reino). Valores de dano/cura de
partida; a simulação afina. **(era X)** = substitui uma skill atual.

### 4.1 Guardian (tanque)

| Skill                               | F/M | R   | O que faz                                                          | Brilha quando…                                   | Origem  |
| ----------------------------------- | --- | --- | ------------------------------------------------------------------ | ------------------------------------------------ | ------- |
| Provoke                             | 1   | 2   | Os ataques de alvo único desta ronda vêm para ti                   | Um golpe pesado vai a um aliado → também Dodge 6 | Trainer |
| Brace (era Brace, Iron Skin)        | 1   | 1   | Dodge 6; se não levares dano, guardas metade para a ronda seguinte | Estás na linha da frente → Dodge 9               | Trainer |
| Guardian (era Guardian, Oathkeeper) | 2   | 2   | Levas tu os golpes dirigidos a um aliado nesta ronda               | Aliado < 35 % → também o curas 6                 | Hollow  |
| Shield Wall                         | 2   | 3   | A tua coluna (tu e quem está atrás) ganha Dodge 5                  | Golpe pesado na tua coluna → Dodge 8             | Drowned |
| Riposte Stance                      | 2   | 2   | O próximo golpe que levas volta ×2 ao atacante                     | Esse golpe é pesado → volta ×3                   | Crystal |
| Thornhide (era Iron Skin)           | 2   | 3   | 2 rondas: cada golpe que levas faz 3 a quem bate                   | 3+ inimigos vivos → 5 por golpe                  | Hollow  |
| Last Stand                          | 2   | 1×  | Nesta ronda não desces de 1 de vida                                | Estás < 25 % → também Dodge 10                   | Cult    |
| Shield Slam                         | 2   | 1   | **Aproveita Dodge**: dano = o teu Dodge, que se gasta              | Dodge ≥ 10 → atordoa                             | Crystal |
| Intercept                           | 1   | 2   | Trocas de lugar com um aliado e ganhas Dodge 4                     | Esse aliado é alvo de um golpe pesado → Dodge 8  | Drowned |
| Challenge                           | 1   | 3   | Um inimigo faz −30 % a todos menos a ti (2 rondas)                 | É um Elite/boss → −50 %                          | Cult    |
| Warding Stance                      | 2   | 3   | A tua linha leva −50 % de dano mágico nesta ronda                  | Intenção mágica pesada → −75 %                   | Heart   |
| Second Wind                         | 1   | 4   | Curas 20 % da tua vida máxima                                      | Estás < 35 % → 40 %                              | Trainer |

### 4.2 Healer (cura)

| Skill                                      | F/M | R   | O que faz                                                       | Brilha quando…                                  | Origem  |
| ------------------------------------------ | --- | --- | --------------------------------------------------------------- | ----------------------------------------------- | ------- |
| Mend (era Heal, First Aid)                 | 2/3 | 1   | Cura 8 a um aliado                                              | Aliado < 35 % → +50 %                           | Trainer |
| Radiant Strike (era Holy Light, Judgement) | 2/2 | 1   | Dano sagrado num inimigo; o aliado mais ferido cura metade      | O alvo tem Mark → cura o dano todo              | Trainer |
| Purify                                     | 1/2 | 2   | Tira todos os estados maus a um aliado; cura 3 por cada         | Tira 3+ estados → também Steadfast 1 ronda      | Cult    |
| Regeneration                               | 1/3 | 2   | Cura 3 por ronda durante 3 rondas                               | O alvo tem Dodge → +1 ronda                     | Drowned |
| Triage                                     | 2/3 | 2   | Cura 30 % da vida que falta ao aliado mais ferido               | 2+ aliados < 50 % → cura os dois                | Hollow  |
| Transfusion                                | 1   | 2   | Dás 8 da tua vida; o aliado cura 12                             | Tens Regeneration ativa → não perdes vida       | Hollow  |
| Mass Heal                                  | 3/7 | 4   | Cura 6 a todos os aliados                                       | 3+ aliados < 50 % → ×1,5                        | Cult    |
| Sanctuary                                  | 3/6 | 4   | Todos os aliados: Dodge 4 e cura 2 por ronda (2 rondas)         | Golpe "a todos" anunciado → Dodge 8             | Cult    |
| Renewing Tide                              | 2/4 | 3   | Cura 6 a uma linha (frente ou trás)                             | A maré do reino Drowned está alta → ×2          | Drowned |
| Lifeline                                   | 1/2 | 3   | Liga-te a um aliado: se ele fosse cair, fica com 1 e tu levas 5 | Aliado < 25 % → não levas nada                  | Heart   |
| Prism Shield                               | 1/3 | 2   | O próximo estado mau que o aliado receberia volta a quem o pôs  | Intenção com estado (Stun, Poison…) → protege 2 | Crystal |
| Rebirth                                    | 3/8 | 1×  | Revive um aliado caído com 30 % da vida                         | Foi a 1.ª queda do grupo → 50 %                 | Heart   |

### 4.3 Striker (dano)

| Skill                      | F/M | R   | O que faz                                                            | Brilha quando…                                    | Origem  |
| -------------------------- | --- | --- | -------------------------------------------------------------------- | ------------------------------------------------- | ------- |
| Quick Jab                  | 1   | 1   | Dano leve + **prepara Bleed 1**                                      | É a tua 1.ª ação da ronda → Bleed 2               | Trainer |
| Headshot                   | 3   | 2   | Dano grande à distância, qualquer posição                            | O alvo ainda não agiu nesta ronda → +50 %         | Trainer |
| Execute                    | 2   | 2   | Dano médio                                                           | Alvo < 25 % → ×3                                  | Hollow  |
| Rupture (era Hemorrhage)   | 2   | 2   | **Aproveita Bleed**: dano = Bleed × rondas que faltavam              | COMBO                                             | Hollow  |
| Flurry                     | 3   | 2   | 3 golpes leves                                                       | Alvo com Bleed → cada golpe soma +1 Bleed         | Hollow  |
| Shatter (era Shatterpoint) | 2   | 2   | **Aproveita Frozen**: dano físico ×3 e parte o gelo                  | COMBO                                             | Crystal |
| Shadow Strike              | 2   | 2   | Dano a partir da linha de trás                                       | 1.ª ação da ronda → ×2                            | Crystal |
| Combust                    | 2/3 | 2   | **Aproveita Burn**: explode o Burn restante; metade passa ao vizinho | COMBO                                             | Cult    |
| Blood Price                | 1   | 2   | Dano grande; perdes 10 % da tua vida                                 | Estás < 50 % → ×1,5                               | Cult    |
| Whirlwind                  | 3   | 3   | Dano a todos os inimigos                                             | 3+ inimigos vivos → +50 %                         | Drowned |
| Undertow                   | 2   | 2   | Dano + puxa o alvo 1 posição para a frente                           | Alvo com Chill → +1 Chill                         | Drowned |
| Chain Lightning            | 3/6 | 3   | Salta por todos os inimigos, menos dano a cada salto                 | Cada alvo com Shock → salto extra sem perder dano | Heart   |

### 4.4 Controller (controlo)

| Skill           | F/M | R   | O que faz                                              | Brilha quando…                                | Origem  |
| --------------- | --- | --- | ------------------------------------------------------ | --------------------------------------------- | ------- |
| Stagger Blow    | 2   | 3   | **Staggered**: o alvo perde a próxima intenção de dano | A intenção é pesada → também Weaken 2         | Trainer |
| Expose Weakness | 1   | 2   | **Prepara Mark + Vulnerable** (1 ronda)                | Alvo Staggered/Stunned → 2 rondas             | Trainer |
| Glacial Spike   | 2/4 | 1   | Dano + **prepara Chill 2**                             | Alvo já com Chill → congela logo              | Crystal |
| Frost Nova      | 3/5 | 3   | Chill 1 a todos os inimigos                            | 3+ inimigos → Chill 2                         | Crystal |
| Blinding Dust   | 1   | 3   | Blind: o próximo ataque do alvo tem 50 % de falhar     | Intenção pesada → falha de certeza            | Hollow  |
| Plague Cloud    | 3/5 | 4   | Poison em todos (cura deles para metade)               | Inimigo que cura/se cura → Poison ×2 nele     | Hollow  |
| Pinning Shot    | 2   | 2   | **Prepara Pinned** (não se mexe nem troca)             | O alvo ia mudar de posição → também Stun      | Drowned |
| Hookshot        | 2   | 2   | Puxa um inimigo de trás para a frente                  | É um conjurador → perde a intenção            | Drowned |
| Shield Rush     | 2   | 2   | Empurra o alvo 2 posições para trás                    | Alvo na frente com golpe pesado → cancela-o   | Trainer |
| Silence         | 2/3 | 3   | O alvo perde a próxima intenção mágica                 | É um conjurador → Silence 2 rondas            | Cult    |
| Thunder Strike  | 3/3 | 3   | Dano + Stun                                            | Alvo com Shock → Stun também no vizinho       | Heart   |
| Unravel         | 2/4 | 4   | O alvo age em último na próxima ronda                  | É um boss → também perde a escalada acumulada | Heart   |

### 4.5 Support (apoio)

| Skill             | F/M | R   | O que faz                                                                           | Brilha quando…                                                               | Origem  |
| ----------------- | --- | --- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------- |
| Rally             | 2   | 3   | Dás 2 Focus a um aliado                                                             | Esse aliado tem uma skill "aproveita" pronta e o alvo dela marcado → 3 Focus | Trainer |
| Battle Cry        | 3   | 1×  | Todos os aliados +3 Strength até ao fim                                             | 1.ª ronda do combate → +4                                                    | Trainer |
| Blessing of Might | 1/2 | 2   | Um aliado +3 Strength durante 2 rondas                                              | O aliado age depois de ti nesta ronda → +1 Focus para ele                    | Cult    |
| War Banner        | 2   | 4   | A tua coluna faz +20 % de dano durante 2 rondas                                     | 3+ aliados na tua coluna/linha → +30 %                                       | Hollow  |
| Coordinate        | 1   | 2   | Escolhe um inimigo: cada aliado que lhe bata nesta ronda recupera 1 Focus (1× cada) | O alvo tem uma marca → 2 Focus                                               | Crystal |
| Sniper's Focus    | 1   | 2   | O teu próximo ataque ignora Dodge e é crítico                                       | O alvo tem Dodge → também Vulnerable                                         | Crystal |
| Mirror Image      | 2/4 | 3   | Um aliado esquiva-se aos próximos 2 golpes                                          | Golpe pesado nesse aliado → 3 golpes                                         | Crystal |
| Haste             | 2/3 | 3   | Um aliado age primeiro na próxima ronda e ganha 1 Focus                             | O aliado tem recargas a acabar → reduz 1 ronda                               | Heart   |
| Mana Shield       | 1/3 | 2   | Dodge = mana que gastares a seguir nesta ronda                                      | Mana > 50 % → Dodge ×1,5                                                     | Heart   |
| Tide Turn         | 1   | 2   | Troca 2 aliados de lugar sem lhes custar Focus                                      | Um deles é alvo de golpe pesado → também Dodge 4                             | Drowned |
| Evasive Roll      | 1   | 1   | Recuas 1 posição e ganhas Dodge 5                                                   | Estás na frente com golpe pesado → Dodge 10                                  | Drowned |
| Inspire           | 2   | 3   | Tira Weaken/Chill/Blind a todos os aliados; Steadfast 1 ronda                       | 2+ aliados com estados maus → também +1 Focus a todos                        | Cult    |

### 4.6 Combinações de equipa (exemplos)

- **Gelo:** Glacial Spike (Controller) → Frozen → **Shatter** (Striker) — COMBO.
- **Sangue:** Quick Jab/Flurry → Bleed → **Rupture**.
- **Fogo:** Burn (arma/skill) → **Combust** salta ao vizinho.
- **Tempestade:** Shock → **Chain Lightning** / **Thunder Strike**.
- **Ler o inimigo:** golpe pesado anunciado → **Stagger Blow / Provoke /
  Riposte Stance / Blinding Dust**.
- **Motor de Focus:** Coordinate / Rally → quem tem "aproveita" faz mais.
- **Tanque que bate:** Brace + Shield Wall → **Shield Slam**.

### 4.7 O que sai do catálogo atual

As skills que não estão nas tabelas fundem-se nas acima ou passam a só
existir para itens feitos no Admin: First Aid, Iron Skin, Oathkeeper, Holy
Light, Judgement, Lightning Bolt, Shadow Bolt, Ignite, Wildfire, Venom Strike,
Throw Rock, Berserk, Rushing Charge, Ground Slam, Hemorrhage, Shatterpoint,
Heal, Mass Heal (reescrita). **Quem já tinha** uma skill que sai recebe a que
a substitui, **no mesmo nível** (migração).

## 5. Como se aprende — Codex + treinadores

- **Codex** (separador novo do menu de skills): as **60 skills sempre
  visíveis**, mesmo as que não tens (em silhueta). Para cada uma: ícone,
  papel, o que faz, "brilha quando", combina com, atributos que pede, e
  **de onde vem** ("Trainer — qualquer capital" ou "Livro — reino Crystal,
  Elites e boss"). Filtros por papel e por origem.
- **Treinadores** (uma pessoa no People de cada capital): ensinam as **12
  skills "Trainer"** (2–3 por papel) por ouro + reputação mínima. Chegam para
  uma build simples de qualquer papel.
- **Livros dos reinos:** as outras 48 só caem como livro, **cada uma no seu
  reino** (tabelas acima), com as raridades do pedido #171 (Elite 2–10 %,
  boss 1–5 % por tier). O cartão do Rift (pedido #183) passa a mostrar os
  livros que o reino pode dar.
- Subir de nível continua como hoje (ler mais livros; o treinador **não**
  sobe níveis).

## 6. Fases (depois de aprovado)

1. **Motor** (`game-core`): recarga, condições ("brilha"), Staggered,
   golpes pesados com dano real nas intenções, COMBO, papéis e bónus de
   papel. Testes + simulação.
2. **Catálogo**: as 60 skills, origem por reino, migração das antigas.
   Reequilibrar com `pnpm sim` (metas D139/D164; e grupos com COMBO).
3. **Aprender**: treinadores no People, livros por reino, Codex (servidor).
4. **Menu de skills** (separador Abilities): maquetas primeiro para o dono
   escolher; depois construir.
5. **Ecrã de combate C7**: maquetas primeiro; intenções legíveis com dano
   real, menos movimento, ícones evidentes e centrados, cada herói com o seu
   grupo de skills e retrato.

**Princípio para 4 e 5 (e para o resto do jogo depois):** ícones grandes,
evidentes e centrados; números grandes onde importam; menos caixas e texto;
"como um jogo, não como um browser game".

## 7. Decisões para o dono

1. **Bónus de papel** (4+ skills do mesmo papel — §3.5): sim / não / outros
   valores?
2. **COMBO** +50 % e +1 Focus a ambos — parece bem?
3. **Golpe pesado** = ≥ 25 % da vida do alvo — parece bem?
4. **As 60 skills** (§4): alguma que não gostes, queiras trocar ou ideia tua
   para juntar?
5. **Treinadores**: preço (proposta: 200 ouro × nº de skills que já tens de
   treinador) e reputação mínima (proposta: nenhuma para a 1.ª de cada papel).
