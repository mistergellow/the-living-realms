# Jobs importantes: NPCs artesãos e mercadores ambulantes (pedido #105)

> Proposta para o dono aprovar. **Nada daqui está implementado.** Números de
> exemplo. Liga-se a `docs/WORLD_VISION.md` (§1 casas, §4 guerra, §5 mundo
> vivo) e a `docs/PROFESSIONS_ARCHITECTURE.md` (mestria, 6 ranks).

## 0. O princípio

> **Tudo o que um jogador faz numa profissão, um NPC também faz — mas pior,
> mais caro e mais lento.** Um jogador com a profissão "upada" é sempre a
> melhor opção; o NPC é a rede de segurança para quem não tem a profissão.

Isto dá três coisas ao mesmo tempo:

1. Quem não faz crafting nunca fica bloqueado (pode sempre pagar a um NPC).
2. Os jogadores artesãos têm **procura real**: fazem melhor, mais barato e
   mais depressa do que qualquer NPC → vendem no mercado e por encomenda.
3. O mundo parece vivo: há ferreiros, alfaiates e alquimistas em aldeias,
   estradas e fronteiras, cada um com o seu nível.

## 1. NPCs artesãos (um por ofício, espalhados pelo mundo)

### Como funcionam

- Cada NPC tem **uma profissão e um rank** (Novice … Expert — **nunca Master
  nem Grandmaster**: só jogadores chegam lá). As receitas de Master e
  Grandmaster **só um jogador as faz**.
- **Encomenda:** escolhes a receita, entregas **os materiais + o ouro** e o
  NPC fica com o trabalho. **Demora tempo real** (ex.: 10 min a 8 h, pela
  complexidade). Voltas lá para levantar (ou recebes por correio — ver §4).
- **Pior do que um jogador:**
  - chance de sucesso de um jogador do **mesmo rank −10 %**, sem bónus de
    atributos nem de ferramentas; uma falha gasta os materiais (como num
    jogador);
  - **qualidade/grau máximo limitado** pelo rank (um Journeyman nunca faz um
    item de grau alto);
  - **sem o rendimento extra** que um jogador ganha acima do rank;
  - **fila**: cada NPC tem 1–3 encomendas ao mesmo tempo (de todos os
    jogadores); quando está cheio, espera-se.
- **Preço** = custo base da receita × rank do NPC × fator do sítio (a capital
  é mais barata, uma aldeia de fronteira mais cara; a guerra mexe nos preços,
  ver §5).

### Onde estão

| Sítio                        | Quem                                                  | Rank                     |
| ---------------------------- | ----------------------------------------------------- | ------------------------ |
| Capitais                     | todos os ofícios (ferreiro, alfaiate, alquimista, …)  | até Expert               |
| Aldeias (hexes de planície)  | 2–3 ofícios ligados ao terreno (moleiro, curtidor, …) | até Journeyman           |
| Minas, florestas, rios       | o ofício do terreno (fundidor, serração, peixeiro)    | até Journeyman           |
| Fronteiras / zonas de guerra | armeiros e curandeiros de campanha                    | Apprentice–Expert, caros |
| Riftlands                    | raros, só o essencial (reparar, poções), muito caros  | Apprentice               |

O mapa mostra um ícone por NPC; ao passar o rato, o ofício, o rank e a fila.

### Os NPCs também sobem (devagar)

- Cada encomenda dá-lhes um pouco de mestria; um NPC muito usado sobe de
  rank **até ao teto do seu sítio** (nunca acima de Expert). Uma aldeia onde
  os jogadores encomendam muito passa a ter um artesão melhor.

## 2. Recolha também tem NPCs

- **Lenhadores, mineiros, pescadores, caçadores, herbalistas NPC**: pagas e
  eles **vendem recursos básicos** (grau baixo, stock limitado que repõe com o
  tempo). Os recursos de grau alto e os temáticos (D140) **só os jogadores**
  os conseguem (recolha upada, Rifts).

## 3. Mercadores ambulantes

- **Caravanas** que viajam entre as capitais **pelos hexes do mapa** (vê-se a
  caravana a andar, um hex por X minutos).
- **Stock próprio e rotativo**: coisas que não há nas lojas fixas — receitas
  raras, materiais de outra região, livros de skill, cosméticos, mapas de
  Rifts especiais.
- **Compram** o que é raro na região deles (preço melhor do que a loja da
  cidade) → dá aos jogadores uma razão para ir ao encontro da caravana.
- **Tipos:**
  - **Caravana de comércio** (grande, lenta, muito stock);
  - **Mercador errante** (sozinho, aparece em hexes ao acaso por algumas
    horas — "evento");
  - **Contrabandista** (só nas fronteiras/zonas de guerra, coisas proibidas
    pela nação, preços altos);
  - **Mercador das Rifts** (aparece à porta de uma Rift depois de muitas
    vitórias, compra materiais temáticos).
- **Escolta:** uma caravana pode pedir escolta numa zona de guerra
  (missão/contrato: protegê-la de emboscadas → recompensa e desconto).
  Se for atacada e não defendida, perde stock (e os preços sobem nessa
  rota).

## 4. Serviços à volta (para tudo ligar)

- **Correio**: entregar uma encomenda ou uma compra noutra cidade custa ouro
  e demora tempo (distância em hexes).
- **Quadro de encomendas entre jogadores**: um jogador pede "1 Brigandine +5,
  pago X" e um jogador artesão aceita — a versão "jogador" do NPC, sempre
  melhor. Os NPCs servem de **teto de preço**: ninguém paga a um jogador mais
  do que o NPC cobraria por pior.
- **Selo do artesão**: itens feitos por jogadores levam o nome de quem os fez
  (reputação de artesão, como em "Albion"/"EVE").

## 5. Ligação à guerra e ao mundo vivo

- A **nação que controla uma região** paga menos aos NPCs dessa região e
  tem caravanas mais seguras; perder território encarece tudo.
- **Raids a caravanas inimigas** como ação de guerra (§4 de `WORLD_VISION.md`).
- **Eventos**: "a forja da aldeia ardeu" (o NPC fecha uns dias), "festival"
  (descontos), "peste" (o alquimista só faz curas).

## 6. O que tem de ser verdade nos números (para os jogadores serem sempre melhores)

| Regra                 | NPC                | Jogador com o mesmo rank      | Jogador Grandmaster |
| --------------------- | ------------------ | ----------------------------- | ------------------- |
| Rank máximo           | Expert             | —                             | Grandmaster         |
| Chance de sucesso     | −10 %              | normal + atributos/ferramenta | a mais alta         |
| Grau/qualidade máxima | limitado pelo rank | sem limite extra              | o melhor            |
| Rendimento extra      | nenhum             | +15 %/rank acima              | o maior             |
| Tempo                 | 10 min – 8 h       | instantâneo (gasta PA)        | instantâneo         |
| Custo                 | materiais + ouro   | materiais + PA                | materiais + PA      |

## 7. Por onde começar (proposta)

1. **NPCs artesãos nas capitais** (encomenda com materiais + ouro + tempo,
   teto Expert, regras da §6) — usa as receitas que já existem.
2. **NPCs de recolha** (vendem recursos básicos com stock que repõe).
3. **Mercador errante** (evento simples: aparece num hex por algumas horas).
4. **Caravanas que andam no mapa** e **correio**.
5. **Quadro de encomendas entre jogadores** e **selo do artesão**.
6. Ligação à guerra (preços por região, escoltas, raids).

## 8. Perguntas para o dono

1. Aprovas o princípio da §0 e as regras da §6 (teto Expert, −10 %, grau
   limitado, demora)?
2. As encomendas aos NPCs levantam-se **no sítio** (tens de voltar) ou
   chegam **por correio** (pago)?
3. Os NPCs sobem de rank com o uso (até ao teto do sítio)?
4. Caravanas: só PvE (emboscadas de monstros) ou também podem ser atacadas
   por jogadores de nações inimigas?
5. Por onde queres começar — a ordem da §7?
