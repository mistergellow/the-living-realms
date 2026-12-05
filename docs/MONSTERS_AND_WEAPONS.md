# Monstros com identidade e 2 ataques bem diferentes por arma (pedido #95)

> **Aprovado pelo dono (D143, pedido #99).** Implementado até agora: a
> escalada geral (A150), os drops temáticos da §3 (pedido #97, A154), e no
> pedido #183 (D170, A196) a regra e os sabores por tema, as identidades dos
> monstros (§2) — cada tema é agora um reino com pasta própria em
> `content/realms/` — e os pares da Espada (Riposte) e da Besta (Reload &
> Pin). Por fazer: os pares das outras armas (§1). Os números são exemplos; os
> finais saem da simulação (`pnpm sim` + `scripts/balance/tune.ts`).

## 0. O problema hoje

- **Armas:** em quase todas, o ataque 2 é "o ataque 1 com outro número".
  Ex.: espada _Slash_ (2 Focus, 13–15 numa coluna) vs _Cleave_ (2 Focus, 7–9 a
  dois) — a escolha é sempre óbvia. Machadinha _Hack_ vs _Throw Axe_: quase o
  mesmo dano, um chega mais longe — usa-se sempre o _Throw_.
- **Monstros:** 36 monstros, mas a maioria é "dano X a alguém" com nome
  diferente. As mecânicas existem (marcar, provocar, curar, invocar), mas não
  mudam a forma como se joga a luta.

## 1. Regra para os 2 ataques de cada arma

Os dois ataques têm de diferir em **pelo menos duas** destas coisas:

1. **Alvo:** um / coluna / todos.
2. **Quando compensa:** já (dano agora) vs preparação (estado, combo, controlo).
3. **Tipo de efeito:** dano vs controlo vs apoio.
4. **Custo:** barato e repetível vs caro e decisivo.

E cada arma tem um ataque **"pão"** (fiável, bom a solo) e uma **"jogada"**
(situacional, brilha em grupo ou num momento certo). Como pediste, umas armas
ficam mais de solo e outras mais de grupo — mas **nenhuma inútil a solo**.

| Arma            | Ataque 1 — "pão"                            | Ataque 2 — "jogada"                                                                          | Melhor em |
| --------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------- | --------- |
| Espada          | _Slash_: dano médio, 2 F                    | **Riposte**: fica em guarda; o próximo inimigo que lhe bater leva o dobro de volta           | Solo      |
| Machado         | _Chop_: golpe forte, 3 F                    | **Sunder**: tira armadura ao alvo para o resto da luta (acumula)                             | Grupo     |
| Adagas          | _Stab_: 1 F, rápido, muitas vezes por ronda | **Backstab**: enorme contra quem sangra ou está marcado, fraco sem isso                      | Grupo     |
| Lança           | _Thrust_: chega à 2.ª posição               | **Skewer & Pull**: puxa um inimigo de trás para a frente (C2)                                | Grupo     |
| Maça            | _Crush_: golpe forte                        | **Stagger**: o alvo perde a próxima intenção de dano (cancela um ataque anunciado)           | Solo      |
| Arco            | _Aimed Shot_: dano a qualquer posição       | **Marking Shot**: marca (todos batem +50 % no alvo) — barato, para o grupo                   | Grupo     |
| Cajado          | _Staff Bolt_: magia forte, 2 F              | **Firebolt**: queimadura que passa ao vizinho (C4)                                           | Ambos     |
| Varinha         | _Wand Bolt_: 1 F, barata                    | **Focused Bolt**: carrega 1 ronda, depois dano enorme (vê-se na barra)                       | Solo      |
| Tomo            | _Spark_: faísca barata                      | **Hex**: Vulnerável + Fraco no alvo durante 3 rondas                                         | Grupo     |
| Montante        | _Great Swing_: atinge os 2 da frente        | **Executioner**: mata logo um inimigo abaixo de 25 % de vida                                 | Ambos     |
| Machado duplo   | _Great Chop_: o maior golpe único           | **Rampage**: cada inimigo que matares na ronda dá +1 Focus                                   | Solo      |
| Machadinhas     | _Hack_: 2 golpes leves (2 × metade)         | **Throw Axe**: a qualquer posição, mas a machadinha fica lá até à próxima ronda (só 1 golpe) | Ambos     |
| Martelo         | _Hammer Blow_: golpe forte                  | **Concuss**: atordoa 1 ronda (o alvo fica imune a atordoar na seguinte)                      | Solo      |
| Marreta         | _Great Smash_: golpe forte                  | **Earthshaker**: todos os inimigos perdem o Dodge/Block que têm                              | Grupo     |
| Maça-estrela    | _Spiked Blow_: dano + sangra                | **Flail Spin**: atinge todos os da frente; dano extra por cada estado de sangramento         | Ambos     |
| Lança cavalaria | _Lance Thrust_: chega à 2.ª posição         | **Charge**: só da posição da frente; dano triplo se o herói não se mexeu na ronda anterior   | Solo      |
| Besta           | _Bolt Shot_: 3 F, forte, ignora Dodge       | **Reload & Pin**: prende o alvo (não pode trocar de posição nem fugir) e recarrega +1 Focus  | Grupo     |
| Cetro           | _Smite_: magia sagrada                      | **Radiance**: cura todo o grupo (fraco a solo, decisivo em grupo)                            | Grupo     |
| Chakram         | _Chakram Throw_: barato, a qualquer posição | **Ricochet**: salta por todos os inimigos, menos dano a cada salto                           | Ambos     |
| Foice           | _Reap_: os 2 da frente                      | **Soul Harvest**: cura o herói pelo dano; o dobro se o alvo morrer                           | Solo      |
| Funda           | _Sling Stone_: 1 F, barato                  | **Stunning Shot**: atordoa um inimigo de trás (os conjuradores)                              | Grupo     |

Alguns ataques precisam das fases C2 (posições/movimento) e C4 (estados
novos) — ficam marcados nessas fases.

## 2. Identidade dos monstros

Cada **tema** de Rift tem uma regra própria, visível no ecrã, e cada monstro
tem **uma** coisa que obriga a jogar de maneira diferente. A **escalada**
(A150: repetir o mesmo ataque dá +20 % de dano) passa a ter **sabores** por
tema, para não ser sempre "mais dano":

| Tema                      | Regra do tema ("relógio" visível)                                                             | Sabor da escalada                                 |
| ------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Hollow** (mortos-vivos) | **Decadência:** cada ronda, os heróis perdem 1 de Dodge máximo; acabar depressa é tudo        | mais **dano** (como hoje)                         |
| **Crystal** (cristais)    | **Refração:** cada golpe que um cristal leva dá-lhe +1 de armadura (até partir com impacto)   | mais **armadura/Block** em vez de dano            |
| **Cult** (culto)          | **Sacrifício:** quando um cultista morre, os outros ganham Strength; matar pela ordem certa   | mais **Strength** (ritual)                        |
| **Drowned** (afogados)    | **Maré:** um contador sobe cada ronda; a 5 vem uma onda que bate em todos e Chilla (reinicia) | mais **Chill** (rouba Focus)                      |
| **Heart** (coração)       | **Instabilidade:** a cada 3 rondas, as posições dos heróis trocam ao acaso                    | mais **alvos** (o ataque passa a atingir mais um) |

### Hollow — "a horda que não para"

| Monstro          | Identidade (o que muda no teu jogo)                                                        |
| ---------------- | ------------------------------------------------------------------------------------------ |
| Rift Husk        | Fraco sozinho; **+1 de dano por cada Husk vivo** — mata-os primeiro ou leva com a horda    |
| Hollow Hound     | **Caça os feridos:** ataca sempre o herói com menos vida; sangra                           |
| Grave Crawler    | **Escava:** fica intocável 1 ronda e reaparece atrás, a atacar a última posição            |
| Bone Archer      | **Marca** um herói; os outros esqueletos atacam esse                                       |
| Husk Abomination | (mini-boss) **Come os mortos:** cura-se e cresce cada vez que um Husk morre                |
| Rift Warden      | (boss) **Selos:** 3 selos; cada selo partido abre uma fase nova (husks → fogo → terramoto) |

### Crystal — "partir antes que endureça"

| Monstro           | Identidade                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Prism Sentinel    | **Espelho:** devolve a magia; só se mata bem com físico                                        |
| Geode Crusher     | **Parte guardas:** dano a dobrar contra Dodge; o Chill rouba Focus                             |
| Shard Spitter     | **Estilhaços:** quando morre, explode e fere os heróis da frente                               |
| Volatile Mite     | **Rastilho:** explode em 2 rondas; matá-lo antes cancela                                       |
| Geode Titan       | (mini-boss) **Muralha:** provoca e ganha armadura a cada golpe; impacto parte tudo             |
| Crystal Matriarch | (boss) **Ninho:** invoca mites; prende heróis em cristal (atordoa até alguém partir o cristal) |

### Cult — "a ordem certa de matar"

| Monstro         | Identidade                                                                  |
| --------------- | --------------------------------------------------------------------------- |
| Cult Fanatic    | **Mártir:** quando morre, dá Strength aos outros cultistas                  |
| Flagellant      | **Ritual:** fica mais forte todas as rondas; e tem espinhos                 |
| Blood Priest    | **Curandeiro:** cura todos e enfraquece-te — mata-o primeiro                |
| Cult Assassin   | **Sombra:** ataca as costas e desaparece; protege os teus magos             |
| Rift Zealot     | **Fanático:** ritual + magia a qualquer posição                             |
| High Inquisitor | (mini-boss) **Sentença:** marca e atordoa; castiga quem se esconde no Dodge |
| Bleeding Saint  | (boss) **Comunhão:** todos sangram; ela cura-se com o sangue derramado      |

### Drowned — "contra a maré"

| Monstro        | Identidade                                                                               |
| -------------- | ---------------------------------------------------------------------------------------- |
| Drowned Thrall | **Muro:** provoca; o toque frio rouba Focus                                              |
| Tide Lurker    | **Arrasta:** puxa o herói de trás para a frente (C2)                                     |
| Drowned Siren  | **Canto:** cega e enfraquece o grupo todo; cala-se se levar dano                         |
| Drowned Knight | (mini-boss) **Maré alta:** regenera enquanto a maré sobe; castiga o Dodge                |
| Leviathan Maw  | (boss) **Engolir:** engole um herói (fora da luta até matarem a "língua"); inunda a sala |

### Heart — "a realidade a desfazer-se"

| Monstro       | Identidade                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------- |
| Void Horror   | **Olhar:** marca o grupo todo e fica intocável                                              |
| Phase Stalker | **Fase:** alterna sólido/intocável; bater só quando está sólido                             |
| Rift Knight   | **Linha:** provoca; triplo contra Dodge                                                     |
| Unmaker       | **Desfaz:** rouba 2 Focus por golpe                                                         |
| Void Herald   | (mini-boss) **Comandante:** dá Strength aos aliados e chama Stalkers                        |
| Rift Heart    | (boss) **3 batimentos:** cada fase acelera a escalada (+20 % → +30 % → +40 % por repetição) |

### Sem tema (aparecem em vários)

| Monstro      | Identidade                                          |
| ------------ | --------------------------------------------------- |
| Rift Leech   | **Sanguessuga:** cura-se pelo dano                  |
| Thornback    | **Espinhos:** quem lhe bate corpo a corpo leva dano |
| Void Shaman  | **Xamã:** dá Strength e cura — prioridade           |
| Brood Mother | **Ninhada:** invoca mites                           |
| Rift Bulwark | **Escudo:** protege a coluna inteira com Dodge      |

## 3. Drops temáticos (pedido #96, D140)

Hoje o tema só muda **quem** se combate; o loot vem do modelo da Rift e os
6 materiais do ferreiro (para +4…+10) caem em qualquer Rift. Proposta: **cada
tema tem os seus materiais**, e **cada monstro** pode deixar cair o material
do seu tema ao morrer (normal ~10 %, elite ~35 %, mini-boss/boss garantido).
Assim, quem quer subir um machado vai às Rifts Hollow; quem faz pergaminhos
vai ao Cult.

| Tema    | Material de arma (ferreiro, já existe)      | Material novo do tema (profissões)                                   |
| ------- | ------------------------------------------- | -------------------------------------------------------------------- |
| Hollow  | `axe_iron` (Axes) + `sinew_string` (Ranged) | **Bone Dust** — alquimia/poções, tinta escura para pergaminhos       |
| Crystal | `heavy_core` (Blunt)                        | **Rift Crystal** — engastes/runas (joalharia), substitui gemas raras |
| Cult    | `blade_shard` (Blades)                      | **Blood Ink** — pergaminhos e livros de skill (scribe)               |
| Drowned | `polearm_haft` (Polearms)                   | **Abyssal Pearl** — acessórios, isco raro para pesca                 |
| Heart   | `arcane_focus` (Arcane)                     | **Void Essence** — melhorias +8…+10 de qualquer família              |

Os drops do boss continuam (equipamento, livros), agora com peso maior no
que combina com o tema (ex.: Crystal → maças/martelos, escudos).

## 4. Decisões para o dono

1. **Armas:** aprovas a regra (diferem em 2 de 4 coisas; "pão" + "jogada") e
   a tabela da secção 1? Alguma arma que queiras diferente?
2. **Temas:** aprovas uma **regra de tema** visível por Rift (Decadência,
   Refração, Sacrifício, Maré, Instabilidade)?
3. **Escalada com sabores** por tema (dano / armadura / Strength / Chill /
   mais alvos) em vez de ser sempre dano?
4. **Monstros:** aprovas as identidades da secção 2? (as que precisam de
   posições entram no C2; as de estados novos no C4).
5. **Ordem:** fazer isto antes do C2 (posições) ou junto com o C2?
6. **Drops temáticos (§3):** aprovas o mapa tema → materiais, os 5
   materiais novos e as chances (10 % / 35 % / garantido)? Os materiais de
   família deixam de cair nas Rifts de outros temas?
