# Mundo vivo — proposta (pedidos #102 e #104, D147)

> Proposta para o dono aprovar. **Nada daqui está implementado.** Os números
> são exemplos. A ideia: um mundo RPG "isekai" onde dá para fazer tudo, com
> muito grind e muito para fazer, que entretém meses — sozinho e com amigos.

## 0. O ciclo de jogo (o que faz voltar todos os dias)

```
 Rifts (combate, loot, materiais do tema)
   ↓ materiais, ouro, reputação
 Profissões (crafting) ──→ equipamento e consumíveis melhores ──→ Rifts mais altas
   ↓ produtos
 Mercado / casa / guild ──→ objetivos de grupo (guerra, território, missões)
   ↑                                              │
   └──────────── história e eventos do mundo ←────┘
```

Cada sistema novo tem de **alimentar outro** (o grind tem sempre um porquê).

## 1. Terrenos e casas

- **Terrenos à venda** nos hexes de cidade e nos hexes à volta (uma parcela
  por hex de cidade: pequena / média / grande, preço em ouro + taxa semanal).
- **Casa**: construída por fases (fundações → paredes → telhado → salas) com
  **materiais das profissões** (tábuas, pedra, ferro, tecido) — as profissões
  passam a ser necessárias.
- **Salas com função**: oficina (bónus de crafting), armazém extra, jardim
  (ervas), estábulo (montada = menos PA a viajar), sala de troféus (mostra
  bosses vencidos e armas com nome), altar (bónus diário pequeno).
- **Decoração** com drops raros e troféus das Rifts — coleção para mostrar
  aos amigos (visitar casas de outros jogadores).

## 2. Guild (conviver)

- **Salão da guild** num terreno da guild (construído em conjunto, como a
  casa, com doações de materiais).
- **Objetivos semanais da guild** (matar N monstros de um tema, fazer X
  itens, ganhar território) → moeda da guild → melhorias do salão e
  cosméticos.
- **Chat e quadro da guild**, cargos (líder, oficial, membro), pedidos de
  material entre membros ("preciso de 10 Bone Dust").
- **Rifts de guild** (tier alto, para 4–6) com loot partilhado (D144).

## 3. Missões e história

- **História principal** em capítulos: a origem das Rifts, o Coração da Rift,
  as três nações — contada por NPCs nas capitais e por **Rifts de história**
  (mapas feitos à mão, com diálogos e um boss próprio).
- **Missões das nações** (cada nação tem a sua linha: lealdade, conflitos).
- **Contratos diários/semanais** no quadro da cidade (caçar, recolher, fazer,
  escoltar) — o grind com objetivo e recompensa (reputação, ouro, receitas).
- **Missões de profissão** (o mestre ferreiro pede uma arma +5 → ensina uma
  receita rara).

## 4. Guerra pelos hexes entre cidades

Os hexes entre as capitais são **terra de ninguém disputada**. Proposta de
mecânica ("controlo de território" à Albion / Planetside, por turnos de PA):

- Cada hex de fronteira tem um **controlo** de 0–100 % por nação.
- **Ações de guerra** gastam PA no hex: atacar postos (combate PvE contra
  guardas da nação inimiga), **fortificar** (com materiais), **abastecer**
  (comida, poções), **sabotar** (Agilidade/Precisão).
- **Combate PvP** quando jogadores de nações inimigas estão no mesmo hex de
  guerra: desafio, e a luta usa o motor de PvP que já existe.
- **Cerco semanal**: ao fim de semana o hex com mais controlo muda de dono;
  o dono ganha **rendimento** (impostos do mercado, recursos do hex, acesso a
  uma Rift especial).
- **Rifts no meio da guerra**: abrem-se em hexes disputados e dão controlo a
  quem as limpar.
- Proteções para novos: só a partir de certa reputação; zonas seguras nas
  capitais.

## 5. Mundo vivo

- **Eventos do mundo** (já há world boss): invasões de uma Rift sobre uma
  cidade (defesa em conjunto), caravanas, estações com recursos diferentes.
- **NPCs com rotina** nas capitais (comerciantes que mudam de stock, mestres
  de profissão, guardas que reagem à guerra).
- **Economia ligada à guerra**: a nação com mais território tem impostos mais
  baixos; materiais raros só nos hexes de fronteira.

## 6. Progressão e grind (sem níveis de personagem: a progressão é a reputação)

- Reputação por nação e geral (já existe), **títulos** e **conquistas**,
  **bestiário** (matar N de cada monstro dá bónus contra a família),
  **mestria de arma** (usar uma arma desbloqueia variações dos seus poderes —
  liga com os níveis de skills, pedido #104).

## 7. Ordem sugerida

1. **Profissões necessárias + receitas de equipamento com materiais
   temáticos** (base de tudo o resto; `docs/GAME_GAPS.md` §2).
2. **Contratos diários e missões de profissão** (grind com objetivo).
3. **Terrenos e casa** (sumidouro de ouro e materiais).
4. **Guild: salão e objetivos semanais.**
5. **Guerra pelos hexes** (precisa de 1–4 para ter sentido).
6. **História** em capítulos, a par de tudo.

## 8. Perguntas para o dono

1. Aprovas o ciclo de jogo e a ordem da §7?
2. Terrenos: só nas cidades e à volta, ou em qualquer hex (com risco na
   fronteira)? Taxa semanal sim/não?
3. Guerra: PvP aberto nos hexes de guerra (com proteção para novos) ou só por
   desafio aceite?
4. História: tom (épico sério, ou com humor à isekai)? Uma personagem
   "do outro mundo" como protagonista do jogador?
5. Montadas e mascotes entram (menos PA a viajar, ajuda em combate)?
