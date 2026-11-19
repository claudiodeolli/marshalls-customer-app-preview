# Echo Lab

**Ditado, shadowing, POV stories e roleplay com o trecho exato de vídeos do
YouTube.**

O vídeo toca, pausa sozinho no intervalo que você escolheu e espera você
escrever o que entendeu. O campo de escrita **já fica disponível durante o
áudio** — você pode digitar enquanto ouve. Na pausa, a referência do trecho é
fechada e a correção libera. Ao corrigir, o app compara sua resposta com a
transcrição do corte real — palavra por palavra — e mostra acertos, erros,
palavras faltando/sobrando e a porcentagem.

Roda **100% no seu computador**, sem conta, sem banco de dados e sem enviar
áudio para lugar nenhum. A gravação da sua voz é local; o reconhecimento de fala
ao vivo é opcional e usa o serviço de fala do próprio navegador. A voz do
Kokoro é opcional: sem `npm install`, o app usa as vozes do sistema.

```
echo-lab/
  DESIGN.md        contrato visual (tokens, tipografia, proibições)
  start.cmd        duplo clique no Windows
  server.mjs       servidor local + provider de legendas
  public/          interface (HTML/CSS/JS puro)
    fonts/         Archivo + DM Mono locais (OFL)
  src/shared/      regras de corte, alinhamento e correção
  src/server/      YouTube, cache e servidor
  tests/           testes unitários com node:test
  scripts/         verificação ao vivo do provider
```

---

## Começar

Requisitos: **Node.js 20+** (testado em Node 24) e acesso ao YouTube.

No Windows, dê duplo clique em **`start.cmd`**. Ou:

```bash
cd echo-lab
node server.mjs --open
```

Abra `http://127.0.0.1:4317` se o navegador não abrir. Para usar outra porta:

```bash
node server.mjs --port 4318 --open
```

1. Na capa, clique em **Ditado**, **Lacunas**, **Shadowing** ou **Roleplay** — ou
   abra o **Anki**. Cada modo leva para a tela **Carregar vídeo** com o modo
   escolhido.
2. Cole o link do YouTube, ajuste o intervalo da pausa (menos no Roleplay) e, se
   quiser, onde começar.
3. Clique em **Carregar vídeo**. Confira a faixa de legenda e clique em **Começar sessão**.
4. No ditado: o campo já está aberto enquanto o vídeo toca. Escreva o que ouve;
   na pausa automática, pressione **Enter** para **enviar** a resposta (ou
   **Ouvir devagar** para repetir o trecho em 0,75×). Em **Lacunas**, a
   linha aparece com campos apenas nas palavras que faltam; você digita ali e
   corrige sem reescrever a linha inteira.
5. No shadowing: ao começar a sessão o app pede o microfone (se ainda não tiver
   permissão) e já entra com ele ligado. O vídeo segue contínuo, o texto avança
   por linha e a correção aparece em tempo real. Se quiser, grave sua voz para
   comparar depois. Use fones para o microfone não captar o vídeo.
6. No roleplay: o vídeo toca sem pausa automática. Pause quando quiser responder
   (**Pausar e responder** ou o play/pause). O app pega a última fala, você
   responde falando (reconhecimento do navegador) ou digitando, e recebe a
   conferência local + a correção da IA com sugestões. Sem chave de IA, o modo
   continua funcionando com a conferência local.
7. Em **Descobrir** (faixa na home ou “Ver recomendações” no resumo), o app usa o
   perfil de erros para sugerir vídeos e artigos; cada cartão abre uma busca
   pronta. “Gerar de novo” atualiza e “limpar perfil” apaga os dados locais.

O player fica sob controle do app: sem barra de seek e com as legendas do
YouTube escondidas durante o exercício.

## IA do roleplay (opcional)

O roleplay funciona sem IA: ele mostra a fala, sua resposta, a contagem de
palavras e avisos locais (resposta curta ou eco da linha). A correção de sentido,
gramática e as sugestões vêm de um provedor externo **através do servidor
local** — a chave nunca chega ao navegador.

O adapter é multi-provedor. Basta escolher o preset e a chave:

```bash
# PowerShell — exemplos
$env:ECHO_AI_PROVIDER="gemini"      # gemini | deepseek | qwen | groq | zen | openai | custom
$env:ECHO_AI_KEY="sua-chave"
$env:ECHO_AI_MODEL="gemini-3.5-flash-lite"  # opcional; obrigatório em qwen/zen
node server.mjs --port 4317
```

| Preset | Endpoint | Modelo padrão | Observação |
|---|---|---|---|
| `gemini` | `generativelanguage…/v1beta` | `gemini-3.5-flash-lite` | JSON com schema forçado; modelos 2.5 não estão mais disponíveis para chaves novas |
| `deepseek` | `https://api.deepseek.com` | `deepseek-flash` | Já envia `thinking: disabled` (senão os tokens de raciocínio são cobrados como saída) |
| `groq` | `https://api.groq.com/openai/v1` | `openai/gpt-oss-120b` | Free tier de 1.000 req/dia |
| `qwen` | `dashscope-intl.aliyuncs.com/compatible-mode/v1` | — | Exige `ECHO_AI_MODEL` (catálogo muda) |
| `zen` | `https://opencode.ai/zen/v1` | — | **Modelos free do Zen só funcionam dentro do OpenCode**; para apps use modelo pago do Zen ou o provedor direto |
| `openai` | `https://api.openai.com/v1` | `gpt-5-nano` | Alternativa |
| `custom` | `ECHO_AI_BASE_URL` | `ECHO_AI_MODEL` | Qualquer API OpenAI-compatível |

Variáveis extras: `ECHO_AI_BASE_URL` (endpoint), `ECHO_AI_JSON_MODE=off` (para
provedores que recusam `response_format`; o adapter já tenta de novo sem ele em
um 400) e `ECHO_AI_EXTRA_JSON` (campos extras do provedor, ex.:
`{"reasoning_effort":"low"}`).

- `GET /api/ai` informa `enabled`, `provider` e `model` sem expor a chave;
  `GET /api/define?word=...` devolve `{ found, entry }` com `definition`,
  `partOfSpeech`, `phonetic` e `source` (Free Dictionary API, com cache de 7
  dias e sem chave);
  `POST /api/coach` recebe `{ line, reply }` e devolve
  `{ verdict, corrected, natural, suggestions, explanation, focus }`;
  `POST /api/recommend` recebe o resumo agregado do perfil e devolve
  `{ summary, items }`, com `url`, `resolved` e `thumbnail` quando consegue
  resolver o link exato.
- **Links exatos (Descobrir):**
  - **Artigos:** Wikipedia/Simple Wikipedia, via API pública (sem chave). O
    resolvedor tenta `simple.wikipedia.org` primeiro e cai para
    `en.wikipedia.org`; a URL final é a do verbete. Só consultas com **duas ou
    mais palavras** são resolvidas e páginas de desambiguação são ignoradas —
    assim uma palavra isolada não vira “artigo”. A IA também é instruída a
    sugerir temas e matérias, não verbetes de dicionário.
  - A precisão mostrada no resumo, no cabeçalho, nos recentes e nos vídeos
    salvos usa a **mesma conta**: palavras corretas ÷ total de palavras.
  - **Vídeos:** YouTube Data API v3 (`search.list`, 100 unidades por busca),
    usando `ECHO_YOUTUBE_KEY` (ou a chave da IA como fallback). Habilite
    **YouTube Data API v3** no projeto do Google Cloud e permita a API nas
    restrições da chave. Se a API falhar (por exemplo, 403) ou não houver chave,
    o servidor tenta a página de resultados do YouTube e extrai o primeiro
    `videoId`; é um fallback best-effort para o app local. Desligue com
    `ECHO_YOUTUBE_FALLBACK=off`. Se ambos falharem, o cartão cai para busca.
  - `POST /api/resolve` resolve links exatos sem chamar a IA; o cliente usa essa
    rota também para as sugestões locais e para preencher recomendações antigas.
  - Cache de 24 h por consulta, até 3 buscas de vídeo por geração e cota padrão
    de 10.000 unidades/dia (~33 gerações/dia). Se um item não resolver, o cartão
    mostra “· busca” e abre YouTube/DuckDuckGo em vez de um link quebrado.
  - Use uma chave separada se quiser manter a chave da IA restrita:
    `$env:ECHO_YOUTUBE_KEY="..."` e reinicie o servidor.
- **Perfil local:** erros de palavra, focos do roleplay e notas de trecho ficam
  em `echo.profile.v1` no navegador. Para a IA vai só
  `{ words: [{word, misses}], focus, segments, roleplay }` — sem frases,
  contextos, ids ou timestamps.
- Limites de segurança: corpo de até 8 KB, textos de até 600 caracteres, timeout
  de 9 s, limite de 20 correções por minuto por IP e cache de 1 h por par
  (fala + resposta), por provedor/modelo.
- **Privacidade:** só o texto da fala e da sua resposta é enviado; áudio nunca
  sai do navegador (a transcrição é a do `SpeechRecognition`). Free tiers podem
  usar o conteúdo para treino — para usuários reais, use tier pago. DeepSeek e
  Qwen são provedores chineses: para LGPD/contratos, avalie a transferência
  internacional; Gemini pago e Groq têm termos mais simples.
- **Custo por 1.000 correções** (≈750 tokens de entrada + 250 de saída, sem
  thinking; preços de 15/11/2026): Qwen3.7 Flash ≈ **US$ 0,06**; Groq
  gpt-oss-120b ≈ US$ 0,26; DeepSeek Flash ≈ **US$ 0,17–0,26** off-peak
  (US$ 0,35–0,53 no pico) e ~US$ 0,17 com cache; Gemini 3.5 Flash-Lite ≈
  **US$ 0,85**; Gemini 3.8 Flash ≈ US$ 1,50. O 2.5 Flash-Lite não está mais
  disponível para chaves novas; 3.5 Flash-Lite é o mais barato atual do Gemini.
  O gargalo é cota e privacidade, não preço. Cada geração de recomendações é uma
  chamada extra (saída de ~600 tokens) e fica em cache por 1 h por perfil.
- Sem chave (ou em hospedagem estática, sem `/api`), o painel mostra “IA
  desligada” e mantém a conferência local.

---

## Por que o corte é confiável

Este é o ponto central do projeto. A correção não usa um contador aproximado
nem "mais ou menos o trecho". O caminho é:

1. **O corte é lido do player.** O app controla o player via IFrame API. Quando
   o alvo chega, ele pausa e registra `getCurrentTime()` naquele instante — o
   tempo real do vídeo, não o tempo do `setInterval`.
2. **A transcrição é fatiada por esse tempo real.** Cada palavra tem uma marca
   de início e fim. A referência são as palavras cujo **ponto médio** cai dentro
   do intervalo ouvido.
3. **As marcas de tempo são por palavra.** O app busca a faixa automática do
   YouTube, cujo JSON3 traz `tOffsetMs` por palavra. Ela é a fonte de tempo.
4. **O texto oficial é preservado.** Quando existe legenda humana, o app pega o
   texto oficial (com pontuação e grafia corretas) e **alinha palavra a palavra**
   com a faixa automática para transferir os tempos. Nos testes com uma palestra
   TED, 95% das palavras ficaram ancoradas em tempos do ASR.
5. **O corte evita o meio de palavras.** Por padrão, o alvo é ajustado para o
   início da próxima palavra com até 0,65 s de antecedência. A preferência é por
   palavras com tempo **estável** (alinhadas ao ASR); se não houver, usa a
   melhor estimativa.
6. **O tempo real manda.** Se o timer atrasar 20 ms, a referência usa o tempo
   atrasado — exatamente o que foi ouvido. O app mostra os timecodes de início e
   fim de cada trecho para você auditar.

Em medições no Chromium, `getCurrentTime()` teve resolução de ~16 ms e a pausa
ficou ~9 ms depois do alvo. Em um teste completo, o alvo era 6,072 s e o corte
real ficou em 6,089 s; a referência foi montada com 6,089 s.

### E quando só existe legenda humana?

Alguns vídeos não têm faixa automática. Nesse caso, o texto é dividido dentro de
cada frase por duração proporcional. O app avisa na tela que os tempos são
estimados. O texto continua sendo o oficial, mas o corte pode variar alguns
décimos de segundo. Para máxima precisão, prefira vídeos com as duas faixas
(ou escolha a faixa automática em **Faixa de legenda**).

A faixa automática pode ter pequenos erros de reconhecimento. Por isso o padrão
é usar o **texto oficial** com o **tempo do ASR**; você pode trocar para a
transcrição automática inteira quando fizer sentido.

---

## Como a nota é calculada

A comparação é por palavra, com normalização:

- maiúsculas/minúsculas, pontuação, apóstrofos e hífens são ignorados;
- `don't` e `dont` contam como a mesma palavra, assim como `well-known` e
  `well known`;
- cada palavra do trecho que você acertou vale 1;
- **palavras trocadas** (substituições), **faltando** e **extras** aparecem no
  diff e reduzem a porcentagem;
- a porcentagem principal é `acertos / (palavras do trecho + extras)`;
- o app também mostra "X de Y palavras" para você ver a base.

Exemplo: 10 palavras certas + 1 inventada = 90,9%. 12 certas, 1 trocada e 1
faltando em 14 = 85,7%.

O diff mostra:

- **Linha do vídeo** primeiro: verde = palavra que você trocou, faltou ou deixou
  de fora;
- **Sua tentativa** depois: vermelho ondulado = palavra trocada ou sobrando;
- o que está sem marca está certo;
- ao clicar em **Ouvir** (ou “ouvir” no TTS), a palavra falada acende na linha
  do vídeo em tempo real, como no shadowing.

A correção usa a transcrição do corte exibido no painel, com os timecodes ao
lado. Nada é comparado com o vídeo inteiro.

---

## Recursos

- **Ditado** com campo de escrita disponível enquanto o vídeo toca, pausa
  automática, Enter para corrigir e diff palavra por palavra. Ao repetir o
  trecho, o campo continua na tela e o áudio repete por baixo.
- **Lacunas** como terceiro modo: a linha aparece com campos apenas nas palavras
  ocultas. Preencha diretamente cada lacuna e corrija; a nota considera só as
  lacunas, sem reescrever a frase inteira.
- **Shadowing ao vivo** com o vídeo contínuo, microfone ligado por padrão,
  correção palavra por palavra em tempo real, nota que se atualiza sozinha e
  histórico por linha. Controles de atraso da fala (0 a 2,5 s), idioma do
  reconhecimento (inglês US/UK/AU), texto visível/oculto, **nota visível/oculta**,
  reinício do início e gravação local para comparar depois. Navegadores sem
  `SpeechRecognition` continuam funcionando no modo escuta + gravação.
- **Ritmo e fluência:** desvio médio em relação à fala do vídeo, palavras por
  minuto e pausas, com um selo separado da precisão.
- **Repetir linha, voltar uma linha e repetir devagar** sem sair do modo ao
  vivo; quando a linha está em 0,75×, aparece **voltar ao normal** para retomar
  a velocidade sem esperar o fim. No ditado/lacunas, **Ouvir de novo** e
  **Ouvir devagar** repetem o trecho pela velocidade escolhida e em 0,75×.
- **Roteiro guiado** com cinco passos (ouvir, ler, falar com texto, falar sem
  texto, comparar). Ele **controla o vídeo** e bloqueia os controles do player
  (play, velocidade, repetir, pular, microfone, atraso, idioma, esconder texto,
  nota e gravação) até você sair do roteiro. No passo “ler” não há ação do app:
  é leitura em voz alta. No passo “comparar”, nota e placar começam escondidos
  e só aparecem em **ver resultado**.
- **POV Stories:** a mesma história no presente, no passado e no futuro. Ouça e
  reescreva no tempo seguinte; o app corrige contra a versão modelo, mostra o diff
  e guarda a melhor nota. As mini-story questions são opcionais. Fica na home, ao
  lado das práticas com vídeo.
- **Ouvir com TTS local:** use “ouvir”/“devagar” na linha ou clique no cartão do
  Anki para escutar a pronúncia. A voz vem do **Kokoro-82M** rodando no próprio
  servidor local; quando ele não está disponível, o app usa as vozes do sistema.
  Na revisão, o TTS acende a palavra falada na linha do vídeo — com o Kokoro, o
  destaque é estimado pela duração do áudio.
- **Ouvir com destaque:** o botão **Ouvir** da revisão toca o trecho e acende,
  palavra por palavra, a linha do vídeo — o mesmo karaokê do shadowing.
- **Palavra para o Anki:** no ditado e nas lacunas, clique em qualquer palavra
  da linha do vídeo para abrir a janela de baralhos e salvar na hora — escolhendo
  um baralho existente ou criando um novo. No hover, a mesma palavra pode ser
  ouvida. **No shadowing as palavras não vão para o Anki** (o volume seria
  grande demais); ali o clique apenas ouve a palavra. As palavras erradas do
  ditado ainda são oferecidas no resumo.
- **Anki local:** baralhos, cartões, fila de revisão com etapas de aprendizado,
  botões “de novo/difícil/bom/fácil” com intervalos previstos, desfazer,
  suspender, editar, buscar, reiniciar, excluir, criar/renomear baralhos,
  estatísticas de retenção e importação/exportação JSON. Tudo no navegador. A
  revisão só mostra a primeira carta depois de **Começar revisão**.
- **Resposta da carta:** o verso mostra a **definição da palavra em inglês**
  (com classe gramatical e pronúncia) e, abaixo, **de onde veio** — a frase do
  vídeo que originou o cartão. A definição vem da Free Dictionary API
  (`dictionaryapi.dev`, sem chave) na primeira vez que o cartão é aberto e fica
  salva no próprio cartão; se a busca falhar, a carta mostra o contexto e um
  botão para tentar de novo. O campo **Resposta (definição)** no editor permite
  escrever ou corrigir a definição à mão.
- **Palavras ao finalizar:** ao concluir o exercício, o app pergunta se você
  quer adicionar as palavras erradas ao Anki e em qual baralho — inclusive
  criando um baralho novo na hora.
- **Treino de 10 minutos:** sessão com cronômetro que repete uma vez trechos
  com nota abaixo de 70%.
- **Finalizar antes:** o botão **Finalizar** encerra o exercício sem esperar o
  vídeo terminar e abre o resumo.
- **Início pausado:** ao abrir uma sessão (inclusive um vídeo salvo), o vídeo
  fica **pausado no primeiro trecho**. Dá para ajustar volume, velocidade,
  microfone e roteiro antes de apertar **Começar trecho**/play. No shadowing, os
  controles ao vivo já aparecem, mas o microfone e o vídeo só ligam quando você
  começa.
- **Resumo da sessão:** tempo, trechos, palavras, tentativas, precisão, melhor
  e mais difícil trecho, palavras pendentes e a grade de constância.
- **Revisão depois do exercício:** ao finalizar **ditado, lacunas ou shadowing**,
  o resumo lista os trechos/frases da sessão, filtrados por **Para revisar**
  (abaixo de 85%) ou **Todas**, com o tempo de cada um. A lista mostra 12 por vez
  e **mostrar mais**; as ações do resumo ficam acima dela, sem rolagem longa.
  No shadowing, tocar na frase já abre a prática daquela linha **pausada**, com
  vídeo, microfone, atraso, idioma e roteiro guiado — sem um passo extra de
  “praticar”. No ditado e nas lacunas, tocar abre a revisão e **Refazer este
  trecho** reabre o campo de resposta (ou as lacunas) e recalcula a nota. Sessões
  finalizadas antes do fim e treinos a partir de um trecho são parciais:
  atualizam o melhor resultado de cada trecho, mas não o recorde do vídeo
  inteiro.
- **Salvar trecho:** no resultado de cada trecho, **salvar trecho** guarda a
  frase, o vídeo, o tempo de início/fim e a sua nota em `echo.clips.v1`. A home
  ganha **Trechos salvos**, com **Revisar** para reabrir o vídeo pausado no ponto,
  ouvir o trecho e refazer a frase; **Remover** apaga só aquele trecho.
- **Seleção no texto:** arraste sobre a linha do vídeo no resultado e use
  **Ouvir seleção** para tocar apenas as palavras selecionadas (o tempo vem dos
  tempos de cada palavra).
- **Tentar falando:** uma faixa discreta no resultado permite falar a frase e
  ver a correção em tempo real, sem sair da tela. O seletor **com vídeo / sem
  vídeo** deixa claro se o trecho toca junto ou se você fala apenas com o texto
  na tela; o microfone é opcional e a tentativa não entra no histórico.
- **Vídeos salvos:** **Salvar vídeo** no resumo guarda o vídeo, o modo, o
  progresso por trecho e o histórico de tentativas neste navegador. O card
  aparece na home (“Vídeos salvos”) com o modo, o recorde, o número de
  tentativas e **Praticar** para começar de novo no mesmo modo. Ao terminar um
  vídeo salvo, o resumo compara a tentativa com o recorde anterior e marca
  **novo recorde**. Tudo fica em `echo.saved.v1`.
- **Progresso:** minutos, trechos, precisão, sequência e uma grade minimalista
  de 84 dias, com níveis de atividade e streak.
- **Modo foco:** esconde cabeçalho, métricas e rodapé para deixar só vídeo,
  linha e microfone. Atalho `F`.
- **Link de lição:** copia uma URL com vídeo, modo, intervalo, velocidade e
  início para reabrir ou compartilhar a mesma prática.
- **Diagnóstico de áudio:** contexto seguro, permissão, dispositivos,
  `MediaRecorder`, reconhecimento de fala, modo local e nível do microfone.
- **Pausa sem perder o microfone:** pausar e retomar o vídeo mantém o microfone
  como estava. O botão **Pausar/Retomar** no painel usa o mesmo estado do player.
- **Volume** no rodapé do player, de 0 a 100%, com o botão de mudo ao lado do
  transporte; o valor fica salvo no navegador.
- **Dropdowns no tema:** velocidade, faixa de legenda, atraso e idioma usam um
  seletor próprio (papel, borda de carvão, sombra dura), não o menu nativo do
  sistema.
- **Reconhecimento no dispositivo** como alternativa: quando o serviço de fala
  do navegador não responde (Brave, Chromium, navegadores embutidos ou rede
  bloqueada), o app oferece baixar o pacote local de inglês e usa o
  reconhecimento on-device — sem enviar áudio para a nuvem.
- **Controle de velocidade** no rodapé do player: 1x, 0,85x, 0,75x, 0,6x e 0,5x.
  Vale para o ditado, o replay e o shadowing.
- **Intervalo de 4 a 60 segundos**, com ajuste para pausas naturais.
- **Início personalizado** (`mm:ss`) ou automático na primeira fala.
- **Escolha da faixa** de legenda (oficial ou automática) quando as duas existem.
- **Player controlado**: sem seek acidental, sem legenda do YouTube aparecendo
  por cima do exercício.
- **Histórico** em um painel aberto pelo botão de trechos, com nota, tempos e
  diff; **exportação/importação JSON** e **relatório para imprimir**.
- **Retomada**: ao reabrir, você pode continuar a sessão salva.
- **Aviso sonoro** opcional ao pausar e chime ao acertar tudo.
- **Tela inicial em cards:** Ditado, Lacunas, Shadowing e Anki ocupam um grid
  2×2 (dois por linha), no mesmo formato de ferramenta e sem check, cada um com a
  sua cor (amarelo, periwinkle, laranja e lima); o **Roleplay** ocupa uma faixa
  larga abaixo, em azul, seguido da faixa **Descobrir conteúdos**. Clicar em um
  modo abre a tela **Carregar vídeo** com o modo já escolhido e a tag na cor da
  atividade; o card Anki abre a tela própria. O progresso fica no cartão de
  constância, pelo **ver detalhes**. A sessão salva e as sessões recentes
  continuam na home.
- **Roleplay:** o vídeo toca sem pausa automática; ao pausar, o app recorta a
  última fala (até 18 palavras, preferindo começar depois de um ponto), mostra a
  linha com o mesmo karaokê do shadowing e abre a resposta. No modo **falar**, o
  campo de texto dá lugar a uma animação com o microfone no centro (anéis
  pulsando e barras de áudio); a fala reconhecida aparece abaixo como texto e
  você envia ou fala de novo. “Prefiro digitar” devolve o campo de texto com o
  que já foi dito. A conferência local aponta resposta curta, eco da linha e
  contagem; com IA configurada, vêm correção, versão mais natural, até três
  sugestões e uma explicação curta. Dá para ouvir a linha, tentar de novo e
  continuar o vídeo de onde parou.
- **Perfil de dificuldades:** cada palavra errada no ditado, lacunas ou
  shadowing entra num perfil local (`echo.profile.v1`) com número de erros; o
  roleplay acrescenta turnos, veredito da IA e focos de erro (gramática, grafia,
  vocabulário, ordem, naturalidade); cada trecho guarda total, trechos fracos e
  última nota. Nada de frase ou contexto é armazenado no perfil.
- **Descobrir:** tela própria (home e resumo) que cruza o perfil com a IA e
  sugere **4 a 6 vídeos e artigos**. Cada cartão abre um **link exato** quando o
  servidor consegue resolver: vídeo pelo YouTube Data API (watch?v=…) ou pela
  página de resultados como fallback, e artigo pela Wikipedia/Simple Wikipedia.
  As sugestões locais também passam por `/api/resolve`. Se a resolução falhar, o
  cartão mostra “· busca” e abre uma busca pronta (YouTube/DuckDuckGo) em vez de
  um link quebrado. Sem IA, o app monta sugestões locais com as palavras e focos mais
  frequentes. Só o resumo agregado do perfil é enviado; nenhuma frase sua sai do
  navegador.
- **Tela do Anki:** baralhos, revisão, cartões e estatísticas em uma página
  dedicada, com botão de voltar; não é mais um diálogo sobre a home. Ocupa a
  largura inteira da página, com tipografia maior nos rótulos técnicos, faixa de
  três números do dia, barra de progresso da sessão e um cartão com cabeçalho
  (frente/verso, baralho e posição), corpo e rodapé de ações com atalhos de
  teclado. A aba **Cartões** usa a rolagem da página (sem caixa interna que corta
  os cartões), busca com contador, chips de estado, metadados da revisão e ações
  compactas por cartão; a lista vazia e o editor têm estados próprios, e a aba
  **Estatísticas** separa os totais dos números por estado em blocos com
  respiro. Marcar cartões abre uma **barra flutuante de ações em massa** —
  selecionar todos, suspender, reativar, reiniciar e excluir — e as ações
  destrutivas usam um **diálogo do próprio app** em vez do `confirm` do
  navegador.
- **Grade de constância na home:** quadradinhos minimalistas dos últimos 84
  dias, sequência e totais, além do acesso ao progresso completo.
- **Interface de cartaz**: papel quente, amarelo, periwinkle, laranja e lima;
  Archivo + DM Mono locais; blocos de cor com borda de carvão e um cassette
  desenhado para o app.
- **Movimento e rolagem**: troca de view animada, cartões e listas em cascata,
  cartão do Anki entrando a cada troca, verso e notas com entrada própria, e uma
  barra de rolagem fina desenhada com a paleta em todo o projeto; respeita
  `prefers-reduced-motion`.
- **Responsivo** e com atalhos de teclado.
- **Sem dependências npm**, sem build e sem telemetria. As fontes Archivo e
  DM Mono são arquivos locais sob SIL OFL
  (`public/fonts/OFL-Archivo.txt` e `public/fonts/OFL-DMMono.txt`).

### Atalhos

| Tecla | Ação |
| --- | --- |
| `Enter` | corrige a resposta quando o vídeo já pausou; durante o áudio, avisa que a pausa ainda não chegou |
| `Shift` + `Enter` | nova linha |
| `Espaço` | reproduz/pausa (fora do campo de texto) |
| `R` | repete o trecho |
| `N` | próximo trecho |
| `M` | liga/desliga o microfone no shadowing ao vivo |
| `F` | liga/desliga o modo foco |
| `?` | ajuda |
| `Esc` | fecha diálogos |

---

## Configurações e persistência

- O intervalo e o modo são salvos no seu navegador (`localStorage`).
- A velocidade e o volume do player também ficam salvos.
- O Anki, o progresso e o link de lição ficam no seu navegador.
- As versões concluídas do POV ficam em `echo.pov.v1` no seu navegador.
- Cada sessão guarda respostas, tempos e notas em `localStorage`.
- A sessão mais recente aparece em **Continuar** na tela inicial.
- Se você sair da aba, a sessão pausa para não cortar enquanto você não está
  ouvindo. Ao voltar, o trecho recomeça do início.
- A gravação de voz fica em memória no navegador e é descartada ao trocar de
  trecho. Use fones para o microfone não captar o vídeo.

> A sessão é local ao navegador e à pasta do app. Limpar os dados do site apaga
> o histórico.

---

## Testes e verificação

```bash
cd echo-lab
npm test              # 162 testes unitários (node:test)
npm run check         # consulta real ao YouTube (precisa de internet)
```

Os testes cobrem:

- normalização de texto, entidades HTML e anotações (`[Music]`, `(Audience)`);
- parsing de JSON3 manual e ASR, incluindo offsets por palavra, fillers e
  listas monotônicas;
- alinhamento manual ↔ ASR (exato, aproximado, lacunas, ordem);
- escolha de corte, preferência por tempos estáveis, início sem cortar palavra
  e fatiamento por ponto médio;
- correção: 100%, faltando, trocada, extra, resposta vazia, ordem, apóstrofos;
- provider: extração de ID de URLs, validação de faixas, snapshot do player,
  montagem da transcrição, fallback para ASR e erros;
- ritmo de shadowing, lacunas, agendamento Anki, exportação/importação e
  agregação diária de progresso;
- roleplay: recorte da última fala (com pausa de frase e tempos), conferência
  local, validação do payload e normalização/limites da resposta da IA;
- coach: configuração por ambiente, cache, mapeamento de erros do provedor,
  retry de 5xx e rejeição de respostas malformadas;
- perfil: palavras difíceis (stopwords ignoradas, limite, ordenação), notas de
  trecho, turnos/focos do roleplay, resumo enviado à IA e normalização das
  sugestões;
- recomendações: schema/prompt, provedores Gemini e OpenAI-compatible, cache por
  perfil, links de busca e fallback local;
- resolução de links: YouTube `watch?v=` com cache e 403, Wikipedia simples →
  Wikipédia, cota de buscas de vídeo e itens não resolvidos;
- POV stories: integridade das histórias e versões, divisão em frases/trechos de
  fala, normalização do progresso, contagem de versões concluídas, reescrita
  (alvo, melhor nota) e renderização (escape, abas, texto oculto, resposta e diff);
- voz: configuração do Kokoro, cache, fallback de voz e prioridade do áudio sob
  demanda sobre o prefetch em segundo plano.

A verificação ao vivo (`npm run check`) usa os vídeos padrão `jNQXAC9IVRw`
(só legenda humana) e `iG9CE55wbtY` (TED, manual + ASR). Ela confere ordem,
durações e mostra um exemplo de corte de 5 s.

O fluxo completo também foi exercitado em Chromium headless com Playwright
(fora do repositório): campo de escrita disponível e digitável durante a
reprodução, Enter bloqueado antes da pausa, texto preservado no corte e também
após pausa/retomada da sessão, campo e rascunho mantidos ao repetir o trecho
(com o áudio repetindo por baixo), resultado da correção mantido ao repetir a
partir da revisão, pausa automática, legenda do YouTube oculta, resposta 100%,
continuidade do próximo trecho a partir do corte real, extra detectado,
shadowing ao vivo com `SpeechRecognition` simulado (fala reconhecida, nota ao
vivo, troca de atraso, avanço de linha e histórico), retomada de sessão, troca
de faixa, layout mobile sem overflow e erros de link/vídeo.

---

## Voz (Kokoro-82M)

“Ouvir”, “devagar”, a linha do shadowing, o cartão do Anki e o “tentar falando”
usam o **Kokoro-82M** (Apache 2.0) para gerar a voz no próprio computador. A
síntese roda no servidor Node via `kokoro-js` + ONNX Runtime, em CPU, com o
modelo quantizado (`q8`).

- Nada de áudio ou texto sai da máquina: o navegador chama `POST /api/tts` em
  `127.0.0.1` e recebe um WAV. Não há conta, chave ou serviço de voz externo.
- O modelo (~88 MB) fica em `echo-lab/.cache/huggingface/` e os WAVs gerados em
  `echo-lab/.cache/tts/` (ambos ignorados pelo git). A primeira carga leva cerca
  de 11 s; cada frase leva alguns segundos na primeira vez (depende do tamanho) e
  fica instantânea depois, por cache em disco e em memória no navegador.
- O app pré-gera a voz do trecho em revisão e das frases do POV assim que a
  história abre, para o primeiro “ouvir” sair na hora. No servidor, um pedido de
  reprodução tem prioridade sobre esses prefetches. Frases acima de 420 caracteres
  usam as vozes do sistema, porque o modelo local é limitado a frases curtas.
- O `npm start`/`npm run dev` aquece o modelo no início. Se o `kokoro-js` não
  estiver instalado, o modelo não carregar ou o servidor estiver com
  `ECHO_TTS=off`, o app cai automaticamente para as vozes do navegador/sistema.
- Na revisão, o karaokê do Kokoro estima o limite de cada palavra pela duração
  do áudio; as vozes do sistema continuam usando o limite real informado pelo
  navegador.

Variáveis opcionais:

| Variável | Padrão | Para quê |
| --- | --- | --- |
| `ECHO_TTS` | ligado | `off` ou `0` desliga o Kokoro e força o fallback |
| `ECHO_TTS_VOICE` | `af_heart` | voz do Kokoro (ex.: `am_michael`, `bf_emma`) |
| `ECHO_TTS_DTYPE` | `q8` | precisão do modelo (`q8`, `q4`, `fp32`) |
| `ECHO_TTS_DEVICE` | `cpu` | dispositivo do ONNX Runtime |
| `ECHO_TTS_MODEL` | `onnx-community/Kokoro-82M-v1.0-ONNX` | repositório do modelo |
| `ECHO_TTS_CACHE` | `echo-lab/.cache/tts` | pasta dos WAVs |
| `HF_HOME` | `echo-lab/.cache/huggingface` | pasta do modelo |

O modelo Kokoro é Apache 2.0; as vozes têm licenças próprias — confira a licença
da voz escolhida antes de usar o áudio comercialmente.

---

## POV Stories (método A.J. Hoge)

Um quinto caminho, sem vídeo: a **mesma mini-história** é contada no presente, no
passado e no futuro. Você ouve uma versão e **reescreve a mesma história no tempo
seguinte**; o app compara sua reescrita com a versão modelo e mostra a nota e o
diff palavra por palavra. É a técnica de POV stories popularizada por **A.J.
Hoge** no Effortless English; as histórias do app são originais, escritas para
este projeto.

- Três histórias (A1, A2, B1) × três versões. A biblioteca mostra quantas versões
  foram concluídas; cada versão concluída é uma reescrita terminada.
- **Reescrever é o núcleo:** presente → passado → futuro → presente. A história
  base fica visível para a transformação; a correção usa o mesmo diff por palavra
  do ditado e guarda a melhor nota.
- **Mini-story (opcional):** perguntas com 5 segundos para responder em voz alta
  antes da resposta modelo. Serve como aquecimento e não conclui a versão.
- **Ouvir esta versão** toca frase por frase, com uma pausa curta. Ao abrir a
  história, o Kokoro já gera as primeiras frases em segundo plano; um pedido de
  reprodução tem prioridade sobre esse prefetch no servidor. Toque em qualquer
  frase para ouvi-la de novo, e oculte o texto para treinar só a escuta.
- O progresso fica em `echo.pov.v1` no navegador (versões concluídas, perguntas
  respondidas e melhor nota de cada reescrita). Não entra nas estatísticas de
  minutos/trechos do vídeo.
- A reescrita é corrigida contra a versão modelo: sinônimos e ordens diferentes
  contam como diferença. Sem o Kokoro, o navegador lê o texto; a primeira frase
  pode levar alguns segundos para ser gerada.

---

## Requisitos e limitações

- **Só vídeos com legenda em inglês.** Sem legenda (humana ou automática) não há
  referência confiável. O app mostra o motivo e a lista de idiomas disponível.
- **Vídeos com incorporação bloqueada** não tocam no app. Use outro vídeo.
- **Serviço de fala do navegador:** em algumas builds (Brave, Chromium,
  navegadores embutidos) ou redes bloqueadas, o reconhecimento falha com
  `network`. O app tenta de novo, oferece o reconhecimento local quando o
  navegador suporta e, se não houver, mantém a gravação local como alternativa.
- **Anúncios e buffering** podem atrasar o corte; o app mostra "Anúncio ou
  carregando…" e espera. O tempo registrado continua sendo o tempo real do
  vídeo, e a referência é montada a partir dele.
- **A extração de legendas depende do YouTube.** O provider usa o endpoint do
  player no cliente iOS, que em 2026 entrega as faixas com URLs utilizáveis. Se
  o YouTube mudar isso, o app falha de forma explícita (com mensagem), e o
  provider pode precisar de ajuste. O endpoint público `timedtext` e o
  `get_transcript` estão bloqueados por BotGuard para requisições fora do
  navegador; por isso a escolha do cliente iOS.
- **Legenda humana sem ASR** tem tempos estimados dentro da frase (o app avisa).
- **Cache local** em `echo-lab/.cache/` (ignorado pelo git): respostas do player
  por 6 h e legendas por 30 dias, para não sobrecarregar o YouTube.
- **Uma instância local** na porta 4317, ligada a `127.0.0.1`. Não há deploy
  público nem multiusuário.
- **Uso pessoal/educacional.** O app lê legendas públicas e incorpora o player;
  não baixa vídeo nem áudio. Respeite os termos do YouTube e os direitos dos
  vídeos que usar.
- **POV stories** não gravam nem avaliam a sua pronúncia: você responde em voz
  alta no seu ritmo e compara com a resposta modelo. O progresso guardado é só
  “versão concluída” e número de perguntas.
- **Para comercializar**, o desenho atual não basta: a consulta de legendas ao
  YouTube precisa de uma solução licenciada/própria, a IA precisa de backend com
  autenticação e cotas (a chave não pode ir ao navegador), e o Roleplay precisa de
  consentimento/LGPD para o texto enviado ao provedor. Veja a seção da IA para o
  recorte de custo e privacidade.

### Se algo falhar

- **"Não consegui falar com o servidor local"** → rode `node server.mjs` dentro
  de `echo-lab/` e abra `http://127.0.0.1:4317`.
- **"O YouTube limitou temporariamente as requisições"** → aguarde alguns
  minutos. O cache evita novas consultas para o mesmo vídeo.
- **"Este vídeo não tem legenda em inglês"** → escolha outro vídeo ou confira a
  faixa no menu **Faixa de legenda**.
- **Legenda expirou** → clique em **Carregar vídeo** de novo; o app renova o
  player e tenta uma vez.
- **Acentos/português estranhos no terminal** → é só a codificação do console do
  Windows; a interface no navegador está em UTF-8.

---

## Arquitetura

O contrato visual está em [`DESIGN.md`](DESIGN.md): direção, tokens, tipografia,
regras de layout e proibições. Qualquer componente novo usa esses tokens.

```
Navegador
  public/js/player.js      wrapper do IFrame API; controla pausa, seek,
                           esconde legendas do YouTube, mede o tempo real
  public/js/app.js         máquina de estados da sessão, timer de 30 ms,
                           persistência, retomada, gravação
  public/js/ui.js          templates e diff (tudo escapado)
  public/js/speech.js      TTS Kokoro no servidor, cache e fallback do navegador
  src/shared/segments.mjs  escolha do corte, início, fatiamento por midpoint
  src/shared/scoring.mjs   normalização + Levenshtein por palavra
  src/shared/roleplay.mjs  prompt do roleplay, conferência local e validação da IA
  src/shared/pov.mjs       histórias POV, versões, divisão em frases e progresso
  src/shared/profile.mjs   perfil de dificuldades e sugestões de conteúdo
  src/shared/focus.mjs     categorias de erro compartilhadas
  src/shared/captions.mjs  JSON3 → palavras com tempo; alinhamento manual/ASR
  src/shared/alignment.mjs Needleman-Wunsch monotônico para ancorar tempos
  src/shared/liveShadowing.mjs linhas do shadowing; palavras devidas
  src/shared/cloze.mjs     lacunas determinísticas do modo Lacunas
  src/shared/rhythm.mjs    desvio, WPM e pausas do shadowing
  src/shared/anki.mjs      baralhos, cartões e agendador SM-2 simplificado
  src/shared/stats.mjs     agregação diária de prática e revisões

Servidor local (Node)
  server.mjs               static + API + cache + erros
  src/server/youtube.mjs   cliente iOS do player, faixas en, JSON3,
                           alinhamento e fallback
  src/server/cache.mjs     cache JSON em disco
  src/server/ai.mjs        adapter dos provedores, prompt, schema, timeout e cache
  src/server/resolve.mjs   link exato: YouTube Data API e Wikipedia
  src/server/tts.mjs       Kokoro-82M (ONNX/CPU), cache em disco e fallback
```

O navegador nunca fala com o YouTube para legendas: o servidor local faz a
consulta, valida a URL `youtube.com/api/timedtext`, guarda o JSON3 bruto e
entrega apenas as palavras. Isso evita CORS e mantém a chave/ordem do alinhamento
em um lugar testável. O mesmo servidor guarda a chave da IA e responde
`/api/coach`; o navegador só vê texto.

Variável opcional: `YT_CLIENT_VERSION` (padrão `20.10.4`) para atualizar a
versão do cliente iOS caso o YouTube exija uma nova.

---

## Privacidade

- Nenhuma conta, analytics ou chamada para servidor de terceiros além do
  YouTube (player e legendas) e, na primeira execução sem cache, do Hugging Face
  para baixar o modelo Kokoro.
- **Gravação de voz:** o áudio do microfone vira um `Blob` local no navegador e
  é descartado ao trocar de trecho. Nada é enviado pelo app.
- **Reconhecimento ao vivo:** usa `SpeechRecognition`/`webkitSpeechRecognition`
  do navegador. Em Chrome e Edge, o padrão é o serviço de fala do fornecedor, que
  normalmente processa o áudio na nuvem; o Echo Lab não recebe nem armazena esse
  áudio. Quando o navegador oferece (ou depois de baixar o pacote local), o app
  usa o reconhecimento **no dispositivo** e o áudio não sai do navegador. Se
  nada disso estiver disponível, deixe o microfone desligado e use a gravação
  local.
- **Permissão do microfone:** é pedida antes de o vídeo começar. Se você negar,
  a sessão continua sem correção ao vivo e o botão de gravação fica indisponível
  até liberar o microfone no navegador.
- **Ouvir palavras** usa o Kokoro-82M no servidor local; o texto vai apenas para
  `127.0.0.1` e o áudio é gerado e cacheado na sua máquina. Se o Kokoro estiver
  desligado, o app usa a síntese de voz do navegador/sistema.
- Respostas e notas ficam no `localStorage` do seu navegador.
- O Anki, o progresso e o link de lição também são locais.
- **POV stories:** sua resposta falada não é gravada nem enviada. O app guarda
  apenas quais versões você concluiu, quantas perguntas respondeu e a melhor nota
  da reescrita.
- O servidor escuta apenas `127.0.0.1`.

Projeto isolado em `echo-lab/`; não altera os demais projetos do repositório.
