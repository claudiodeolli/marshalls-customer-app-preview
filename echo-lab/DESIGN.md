# Echo Lab · design system

**Direção:** cartaz de estudo. Uma folha de exercício grande, impressa em cores
primárias, com tipografia preta e um cassette desenhado à mão. O produto é
barulhento na cor e direto no texto; não é uma landing page de SaaS.

**DNA estudado:** a escolha foi **02 Babbel + 06 My Dictionary + 10 Onboarding
color-block**. Nada de copiar pixels; o que veio foi a decisão gráfica.

| Referência | O que foi herdado | O que ficou de fora |
| --- | --- | --- |
| **Babbel** | laranja saturado, tipografia preta gigante, ilustração recortada, blocos de cor | o tom de campanha, a prova social, o app mobile |
| **My Dictionary** | amarelo otimista, flat-lay, traço simples, rótulos pequenos | o excesso de cartões, a nostalgia de papelaria |
| **Onboarding color-block** | blocos de cor primária, tipo preta, personagens lineares, botão preto | o formato de onboarding, o tom infantil |

O que foi rejeitado de propósito: pastel, creme com menta, cartões macios,
sombras difusas, gradiente, glass, glow, emoji, mascote genérico, gamificação,
elogio falso, três icon cards, passos decorativos.

## Princípios

1. **Cor é estrutura.** O fundo do exercício muda com a fase: amarelo para
   ouvir, laranja para a sua vez, lima para correção, periwinkle para shadowing.
2. **Preto carrega a hierarquia.** Título grande em Archivo 900, caixa alta,
   tracking apertado. O corpo é curto e específico.
3. **Borda de 2 px, não sombra.** Cards com raio de 16 a 18 px; controles com
   10 a 12 px; tags em pill. Sem sombra difusa, sem vidro, sem elevação.
4. **Tipografia é o desenho.** Nada de ícone em quadradinho colorido; o título,
   o número e a cor já resolvem.
5. **Um personagem, um gesto.** O Echo é um cassette com rosto. Aparece na capa,
   não em cada card.
6. **Movimento é resposta e entrada.** Entradas curtas de tela e card, nota
   contando, diff em cascata e um cassette que flutua e pisca. Tudo desligado em
   `prefers-reduced-motion`.

## Tokens

```css
--paper: #f4efe5;        /* papel quente, não creme pastel */
--paper-2: #faf6ed;
--ink: #34312c;          /* carvão quente, não preto puro */
--ink-soft: #47433c;
--muted: #625d53;
--line: #34312c;
--yellow: #f1d477;
--orange: #e69a76;
--blue: #5b6cae;
--focus: #3f4f8f;
--periwinkle: #d7d3ed;
--lime: #d5e5ad;
--red: #e99a8b;
--highlight: #c9e88a;
--olive: #5f7028;
--red-ink: #a84532;
```

Tipografia: **Archivo** 400 a 900 (variável, local) para tudo; **DM Mono**
400/500 apenas para timecodes, contadores e rótulos técnicos. Sem Inter, sem
Nunito, sem serif de display, sem itálico em título.

Cor por atividade (uma cor, um modo, do card ao cabeçalho da sessão):
**Ditado** amarelo `--yellow`; **Lacunas** periwinkle `--periwinkle`;
**Shadowing** laranja `--orange`; **Anki** lima `--lime`; **Roleplay** azul
`--blue` com texto em `--paper-2`. O progresso não é uma atividade: mora no
cartão de constância ("ver detalhes"). A cor é o único diferenciador; o texto
continua carvão (ou papel, no Roleplay).

Forma: cards com raio de 16 a 18 px; controles com 10 a 12 px; tags em pill de
999 px. Borda preta de 2 px. Sombra: nenhuma, exceto offsets duros de 5 px no
bloco de nota e de 8 px no diálogo.

Rolagem: barra fina desenhada com a paleta (trilho em `--paper-2`, polegar
carvão de 12 px com borda arredondada e hover oliva) no documento e nos
contêineres com rolagem interna (diálogos, listas, menu de seleção).

## Estrutura

- **Capa:** pôster amarelo com manchete em três linhas e uma linha de método.
  Ao lado, um hub com quatro cartões em grid 2×2 — Ditado, Lacunas, Shadowing e
  Anki —, cada um na sua cor e no mesmo formato de ferramenta, mais uma faixa
  larga de **Roleplay** em azul logo abaixo, seguida do cartão de constância com a
  grade de 84 dias. Sessão salva e recentes ficam nesta tela. Os modos abrem uma
  tela focada de **Carregar vídeo**, com o botão de voltar em linha própria para o
  cabeçalho alinhar com o formulário; no Roleplay o intervalo some, porque a pausa
  é manual.
- **Anki:** tela própria com o mesmo cabeçalho de página do “Carregar vídeo”,
  abas Revisar/Baralhos/Cartões/Estatísticas, fila do dia e cartão de revisão
  estruturado; não é um diálogo. Ocupa a largura inteira do `.page` (sem coluna
  central) e usa uma escala tipográfica própria: 11 px nas abas e cabeçalhos
  técnicos, 9,5–10 px nos metadados e 40 px no termo.
- **Preparação:** ficha enxuta: thumbnail, título, fonte e tempos em uma linha,
  faixa de legenda e bloco amarelo de “começa em”.
- **Sessão:** título e duas métricas. Vídeo em moldura preta, com controle de
  velocidade no rodapé; o próprio bloco do exercício muda de cor conforme a
  fase, sem faixa de estado extra.
- **Shadowing ao vivo:** bloco periwinkle contínuo. Cabeçalho com nota ao vivo,
  barra de microfone/atraso/idioma, estado com ponto pulsante, duas linhas de
  diff (linha do vídeo e o que você disse), barra de progresso da linha e
  gravação opcional. O vídeo não pausa entre linhas. O microfone é pedido antes
  do play e entra ligado; se o serviço de fala do navegador falhar, a barra
  oferece o reconhecimento local. Texto e nota podem ser ocultados; a gravação
  fica como um link discreto, não como ação principal.
- **Correção:** nota em bloco arredondado, chips de erro e diff em duas linhas:
  referência com verde nos pontos problemáticos e tentativa com vermelho
  ondulado nas trocas/sobras. Sem barra de nota redundante.
- **Roleplay:** três fases com cor própria — ouvir (papel), responder (laranja) e
  correção (lima). A fala vira um bloco de papel com o karaokê do shadowing. A
  resposta tem dois modos: **digitar** (textarea de borda de carvão) e **falar**,
  onde o campo some e entra um palco de papel com botão redondo de microfone,
  anéis pulsando e barras de áudio; a transcrição fica abaixo como texto, não
  como campo. O pill “prefiro digitar” devolve o textarea com o mesmo conteúdo.
  A correção mostra a conferência local, um bloco de IA com selo de veredito
  (lima/amarelo/laranja), “corrigido”, “mais natural”, sugestões e explicação
  curta, e um bloco pontilhado quando a IA está desligada.
- **Descobrir:** tela com o mesmo cabeçalho de página, um cartão de perfil
  (chips de palavras com contagem, chips de foco e três números: trechos fracos,
  última nota e roleplay) e uma grade 2×2 de cartões de conteúdo. Cada cartão tem
  selo **vídeo/artigo**, título, fonte, motivo e “abrir”; o servidor resolve o
  link exato (YouTube `watch?v=` e Wikipedia) e, quando não consegue, o cartão
  mostra “· busca” e abre a busca no YouTube/DuckDuckGo. Abaixo do Roleplay, uma
  faixa de papel “Descobrir conteúdos” leva à tela.
- **Histórico:** livro-caixa em diálogo, aberto pelo botão de trechos no
  cabeçalho. Uma linha por trecho, nota em bloco.

## Componentes

- **Botão primário:** carvão sólido, texto papel, caixa alta, raio 10 px.
- **Botão secundário:** papel com borda preta de 2 px.
- **Campo:** papel, borda preta de 2 px, foco azul de 3 px.
- **Mode block:** amarelo quando selecionado, papel quando não; check preto.
- **Score:** bloco de carvão arredondado de 116 px, número em Archivo 900 e `%` em
  laranja.
- **Velocidade:** select compacto no rodapé do player, de 1× a 0,5×; vale para
  ditado, replay e shadowing.
- **Volume:** slider compacto no rodapé, de 0 a 100%, ao lado da velocidade; o
  botão de mudo continua no transporte.
- **Dropdown:** gatilho com valor + chevron e menu papel com borda de carvão,
  sombra dura de 6 px, opção ativa em amarelo e check à direita. Substitui o
  menu nativo em velocidade, faixa, atraso e idioma.
- **Histórico:** ícone com contador no cabeçalho abre um diálogo com os trechos,
  o resumo e a exportação.
- **Diff:** referência primeiro, com verde nos pontos problemáticos; tentativa
  depois, com vermelho ondulado nas trocas/sobras; acerto sem marca.
- **Shadowing ao vivo:** palavra pendente em cinza, correta em verde, a corrigir
  em vermelho; palavra ativa em amarelo com sublinhado duro. Nota em bloco de
  carvão que atualiza sem animação de contagem.
- **Ritmo:** selo em pill (verde/amarelo/vermelho) ao lado de desvio médio,
  palavras por minuto e pausas; todos em DM Mono, sem competir com a nota.
- **Roteiro guiado:** faixa de papel com cinco passos numerados, passo atual em
  amarelo e um botão de ação por etapa (o passo “ler” não tem ação: é leitura em
  voz alta, e mostra só “próximo passo”). Controla o vídeo: pausa para ler e
  comparar, toca apenas a linha nos passos de fala e **desabilita** play,
  velocidade, repetir, pular, microfone, atraso, idioma, esconder texto/nota e
  gravação enquanto está ativo. No último passo, nota e placar começam ocultos
  e aparecem em **ver resultado**, com opção de esconder de novo.
- **Repetir devagar:** quando a linha está mais lenta, um “voltar ao normal”
  aparece na mesma faixa e restaura a velocidade na hora. No ditado, **Ouvir
  devagar** repete o trecho em 0,75× e o corte seguinte volta à velocidade das
  configurações.
- **Lacunas:** bloco de papel com campos inline sublinhados nas palavras
  ocultas; palavras visíveis são clicáveis para ouvir. A correção considera só
  as lacunas. Na revisão, **Ouvir** (vídeo) e “ouvir” (TTS com limites de
  palavra) acendem a palavra falada na linha do vídeo com o mesmo tratamento do
  karaokê do shadowing: amarelo e traço inferior de carvão.
- **Anki:** tela com cabeçalho compartilhado de página (voltar em linha própria,
  tag, título e descrição alinhados à esquerda), abas em controle segmentado do
  tamanho do conteúdo, faixa de três números do dia (para revisar/novos/cartões),
  barra fina de progresso da fila que cresce a cada cartão e cartão com cabeçalho
  (frente/verso, baralho e posição), corpo com o termo grande e rodapé de ações
  com atalhos em `kbd`. Usa os mesmos tokens de livro-caixa do app e ocupa a
  largura inteira da página, sem coluna central.
- **Progresso/finalização:** cartões de resumo, grade de constância de 84 dias
  em 7 linhas, com quatro tons quentes (periwinkle, amarelo, laranja, terracota)
  e legenda mínima. O resumo final usa o bloco verde-lima.
- **Cassette:** corpo de carvão, etiqueta laranja, dois carretéis e um rosto. Traço
  grosso, sem gradiente.

## Movimento

- Entrada de tela e card: 320–420 ms; headline 520 ms; sem bounce exagerado.
  A troca de view (home ↔ sessão ↔ Anki) entra com `view-in` de 340 ms; a home
  escalona os cards de modo em 45 ms e o card Anki em 130 ms.
- Formulário, modo, checkbox, slider e botões: 120–220 ms.
- Nota: pop de 220 ms + contagem de 520 ms.
- Diff: palavras em cascata de 12 ms, com no máximo 12 passos.
- Anki: cartão entra com `card-in` (300 ms) a cada troca, o verso desce com
  `detail-in` (240 ms), as quatro notas entram em cascata de 30 ms, a barra da
  fila cresce em 460 ms, abas/chips/linhas reagem em 140–160 ms e as listas
  escalonam de 35 ms. Nada disso atrasa o clique.
- Roleplay: o painel entra como qualquer exercício, a fala aparece em bloco com o
  karaokê do shadowing ao ouvir, e a correção da IA entra quando chega (sem
  spinner infinito, com bloco de erro e nova tentativa). No modo falar, os anéis
  do microfone pulsam a 1,7 s e as barras a 900 ms; parados quando não está
  ouvindo.
- Shadowing ao vivo: ponto de escuta pulsando a 1,4 s; troca de linha com flash
  curto e progresso linear; sem animação na nota para não competir com a fala.
- Cassette: flutuação de 6 s e piscada de 5,8 s; ondas com pulso de 3,2 s.
- Diálogos/backdrop: 220–240 ms; toast: 220 ms.
- `prefers-reduced-motion`: animações e transições instantâneas; a contagem da
  nota é desligada no JS.

## Voz

Verbos diretos, frases curtas, segunda pessoa. “Sua vez.”, “Pode escrever.”,
“Ouça de novo.”, “Quase lá.” Sem “eleve”, “desbloqueie”, “seamless”, sem prova
social inventada e sem número sem fonte.

## Proibições

Sem gradiente, glow, glass, pastel, sombra difusa, card flutuante, pill em todo
texto, emoji, mascote genérico, três icon cards, passo 01/02/03 decorativo,
borda colorida lateral, botão morto, placeholder no ar ou métrica sem fonte.
