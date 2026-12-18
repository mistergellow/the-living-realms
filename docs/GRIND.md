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

Para um jogador sozinho, **as skills quase não sobem**. Com comércio, a
conta é a de todo o servidor (ver G1).

## 2. Propostas

### G1 — Livros pelo comércio; sozinho é possível, mas mais lento (revisto)

O dono esclareceu (pedido #188): **os livros são raros de propósito, para
haver comércio entre jogadores.** Sozinho deve ser possível, mas mais difícil.
O número da secção 1 é o custo **de um jogador sozinho**. Num servidor cheio,
os livros que caem a todos vão parar ao mercado.

**Via principal: comércio.**

- Os livros continuam a cair como hoje: raros, só de Elites e bosses, do
  reino da Rift.
- Já se podem vender no mercado e trocar cara a cara.
- **Pedidos de compra no mercado ("Wanted").** Quem quer o livro de uma skill
  publica um pedido com preço e quantidade, e o ouro fica reservado. Quem
  apanha esse livro leva-o à cidade do pedido e vende-o lá com um clique
  (sem venda a partir do saque da Rift: D177).
  Assim, um livro que não serve a quem o apanha vale sempre ouro.
- **O ecrã de skills mostra o mercado.** Cada skill mostra quantos livros há à
  venda e o preço mais baixo, e tem um botão para publicar um pedido. Aprender
  uma skill passa a mostrar "comprar ou procurar", sem ter de ir ao mercado.
- O mesmo vale para os materiais do reino (G4): quem joga noutro reino vende a
  quem precisa.

**Via a solo, lenta: Páginas de Tomo.**

- Cada vitória dá páginas do reino: o Elite dá 1, o boss 3, e multiplica-se
  pelo tier.
- **20 páginas = 1 livro de uma skill à escolha desse reino.**
- As páginas ficam **presas ao herói** (não se vendem). Assim não competem
  com o comércio, só garantem que quem joga sozinho progride.

Contas a solo, sem comércio:

- nível 5 em ~85 vitórias T1;
- nível 10 em ~370 vitórias T1 (~120 no T5).

Com o mercado, é muito mais rápido.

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
