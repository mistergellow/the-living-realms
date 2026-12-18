# Grind de equipamento e skills (pedido #187)

> Proposta para o dono aprovar. **Nada daqui está implementado.** Os números
> são de exemplo. Direção dada pelo dono (D173): **MMORPG**. O grind serve
> para fazer conteúdo mais difícil e ficar mais forte em PvP. **A derrota não
> dá nada.** Não há recompensas à escolha nem eventos com trocas.

## 0. O princípio

O herói fica mais forte por duas escadas, e as duas sobem nas Rifts:

| Escada          | Já existe                                                                                                                     | O que falta                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Equipamento** | upgrades +1…+10 com materiais de grau mínimo (D162); grau dos drops sobe com o tier; peças feitas com efeitos bónus pelo grau | ver o próximo passo; ligar cada tier ao upgrade que exige |
| **Skills**      | níveis 1…P (21); ler livros sobe o nível; livros só de Elites e bosses, do reino da Rift                                      | **os números tornam a escada impossível** (abaixo)        |

Cada vitória deve deixar o jogador **visivelmente mais perto** do próximo
degrau. O jogador deve **ver sempre o degrau seguinte**: o tier seguinte, o
upgrade seguinte e o nível de skill seguinte.

## 1. O problema das skills, em números

Hoje, para ter um livro de uma skill **escolhida**:

- um Elite dá livro em 2% das vezes no tier 1 (10% no tier 5) e um boss em 1%
  (5% no tier 5);
- o livro é um dos ~10 do reino;
- é preciso **1 livro para aprender**, **2 para o nível 2** … **21 para P**,
  e a leitura pode falhar.

| Objetivo (uma skill) | Livros (com falhas) | Vitórias T1 (≈0,3%/vitória) | Vitórias T5 (≈1,5%/vitória) |
| -------------------- | ------------------- | --------------------------- | --------------------------- |
| Nível 2              | 3                   | ~1 000                      | ~200                        |
| Nível 10             | ~74                 | ~25 000                     | ~5 000                      |
| P (21)               | ~600                | impossível                  | ~40 000                     |

Nem um MMORPG pede isto. Na prática, **as skills não sobem**.

## 2. Propostas

### G1 — Páginas de Tomo (skills)

- Cada **vitória** numa Rift dá **páginas do reino** dessa Rift (ex.: "Heart
  Pages"): o Elite dá 1, o boss 3, e multiplica-se pelo tier (T1 ×1 … T5 ×3).
- **5 páginas = 1 livro de uma skill à escolha desse reino.** O jogador
  escolhe a skill, e o grind passa a ter alvo.
- O livro raro inteiro continua a cair como prémio, tal como hoje.
- As páginas podem vender-se no mercado. Isto liga ao crafting e à economia.

Com isto, uma skill escolhida chega:

- ao **nível 5** em ~20 vitórias T1;
- ao **nível 10** em ~90 vitórias T1 (~30 T5);
- a **P** em ~750 vitórias T1 (~250 T5). É o endgame de MMORPG.

### G2 — Escada de tiers desbloqueada

- O tier N+1 de um reino só abre depois de vencer o tier N desse reino (solo
  ou em grupo).
- A Rift mostra **"Poder recomendado"** (G3) e os materiais que dá: o grau e
  para que upgrade servem.

### G3 — Poder do herói (gear score)

Um número único no herói e no topo do ecrã.

- Soma o tier dos upgrades, o grau das peças e os níveis das skills
  equipadas.
- Cada Rift e a arena PvP mostram o poder recomendado ou o do adversário.

O jogador vê que fica mais forte. É o "item level" dos MMORPG.

### G4 — Materiais do reino nos upgrades

- Os upgrades **+4 em diante** pedem, além do grau mínimo (D162), um
  **material do reino** ligado ao tipo de dano da arma. Exemplo: armas de gelo
  pedem materiais do Drowned.
- Isto dá razão para fazer Rifts de reinos diferentes, e não sempre a mesma.
- Não há falha no upgrade. O custo em ouro e materiais sobe a cada nível.

### G5 — Primeira vitória do dia

- A primeira vitória de cada tier por dia dá **páginas e materiais ×2**.
- É o ritmo diário do MMORPG sem castigar quem joga muito: as vitórias
  seguintes continuam a dar o normal.

### G6 — PvP com o poder do PvE

A arena (hoje de teste) passa a ranked por temporadas.

- **Não há normalização**: o equipamento e as skills ganhos no PvE contam
  inteiros. É o que o dono quer ("ficar mais forte em PvP").
- Emparelhamento por rating.
- No fim da temporada há título e cosmético, mas **nada de poder exclusivo do
  PvP**. Quem joga PvP também tem de fazer grind no PvE.

## 3. O ciclo completo

```
Rift do tier N ──vitória──▶ páginas + materiais (grau do tier) + ouro
      ▲                               │
      │                     upgrades (+N) e níveis de skill
      │                               │
      └──── Poder sobe ◀──────────────┘──▶ tier N+1 abre ──▶ PvP ranked
```

## 4. O que não muda

- A derrota não dá nada e desgasta o equipamento (DEFEAT_QUALITY_LOSS).
- Não há recompensas à escolha dentro da Rift nem eventos com trocas.
- As skills de treinador continuam a não cair (pedido #184).
