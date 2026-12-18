# Registro de pedidos

Este é o lugar onde todo pedido do cliente fica anotado, com a fonte exata e a
frase que ele usou. Serve para duas coisas:

1. **Responder "isso não foi pedido"**: cada mudança aponta para um pedido, e
   cada pedido aponta para o minuto do vídeo, a página do PDF ou a mensagem do
   WhatsApp de onde veio.
2. **Impedir mudança sem pedido**: antes de alterar o app, o Claude procura o
   pedido aqui. Se não achar, não muda: pergunta.

## Onde ficam as fontes

| Fonte | Pasta | O que tem |
|---|---|---|
| Chamadas gravadas (OBS) | `D:\Freela\videos` | o vídeo, a transcrição `.txt` com minutos e os quadros em `<nome>-quadros/` |
| PDFs e imagens do cliente | `D:\Freela\documents` | os arquivos como ele mandou |
| WhatsApp | `D:\Freela\whatsapp` | as mensagens do contato dele, com data, hora e anexos |

Para transcrever vídeos novos: `python next-app/pedidos/ferramentas/transcrever_videos.py`
(só processa os que ainda não têm `.txt`).

## Histórico por assunto

`historico-por-assunto.md` junta, por elemento da tela, todos os pedidos que
mexeram nele, em ordem de data, com a frase do cliente, o pedido e o commit. A
linha marcada **vigente** é a regra atual. Quando um pedido novo mudar algo que
já tinha sido pedido:

1. No pedido novo, preencha **Histórico** (a cadeia completa, com data, hora e
   frase de cada pedido anterior) e **Substitui**, **Complementa** ou **Ajusta**.
2. No pedido antigo, acrescente **Substituído por**, **Complementado por** ou
   **Ajustado por**, com o ID e a data do novo.
3. Acrescente a linha no assunto de `historico-por-assunto.md` e mova a marca
   de vigente para ela.

## Como um pedido é anotado

Um arquivo por fonte em `registro/`, com o nome `AAAA-MM-DD-tipo.md`
(`chamada`, `pdf`, `whatsapp` ou `claudio`). Dentro dele, um bloco por pedido:

```markdown
### P-261217-01 — Início volta ao tamanho anterior

- **Fonte:** chamada `2026-12-17 16-53-26`, 1:04–1:12 e 9:05–9:13
- **Origem:** cliente
- **Frase:** "eu acho que seria pra gente diminuir esse cara. Deixar o tamanho que tava aqui."
- **Interpretação:** o losango do Início volta ao tamanho de antes de 16/12, mantendo o formato novo.
- **Alcance:** celular, barra inferior
- **Status:** feito em `14bbd70`
- **Substitui:** P-261216-02 (tamanho)
```

Campos:

- **ID**: `P-AAMMDD-NN`, com a data da fonte e um número em ordem. Uma letra
  antes do número separa fontes do mesmo dia: `C` (pedido do Cláudio), `W`
  (WhatsApp) e `V` (chamada, quando o dia também tem um PDF).
- **Fonte**: vídeo e minuto, PDF e página, ou WhatsApp com data e hora. Precisa
  bastar para alguém abrir e achar a frase.
- **Origem**: quem pediu.
  - `cliente`: ele pediu.
  - `cláudio`: o Cláudio pediu diretamente ao Claude, sem vir do cliente.
  - `proposta`: o Claude sugeriu e o Cláudio aprovou. Diga quando e com que
    palavras ele aprovou.
- **Frase**: as palavras exatas, entre aspas. Nunca resuma aqui.
- **Interpretação**: o que vai ser feito, em termos de tela e elemento. Fica
  separada da frase porque a leitura pode estar errada, e é ela que se corrige.
- **Alcance**: desktop, celular ou os dois, e quais telas.
- **Status**: `pedido`, `em dúvida` (precisa confirmar com o Cláudio),
  `feito em <commit>` ou `aprovado` (o cliente viu e aceitou).
- **Substitui** e **Substituído por**: quando o cliente muda de ideia, o pedido
  novo aponta o antigo e o antigo aponta o novo. O antigo continua no registro,
  nunca é apagado: ele mostra quando aquilo foi pedido e por quem.

## O que já foi aprovado fica travado

Um pedido `aprovado` não pode ser desfeito nem alterado por outro trabalho. Só
um pedido novo que diga explicitamente que o substitui pode mudar aquele ponto.
As travas (`tests/e2e/trava-telas.spec.js`, `trava-estados.spec.js` e
`trava-visual.spec.js`) protegem isso automaticamente: se uma tela aprovada mudar, o teste falha.

## Ferramentas

Todas ficam em `ferramentas/` e rodam a partir da raiz do repositório.

| Quando | Comando | O que faz |
|---|---|---|
| A cada commit (automático) | hook `commit-msg` | Recusa commit que mexe no `next-app/` sem a linha `Pedidos:` ou com um ID que não está no registro. Instalado com `git config core.hooksPath next-app/pedidos/ferramentas/hooks`. |
| Antes de subir | `node next-app/pedidos/ferramentas/verificar-envio.mjs` | Lista cada commit que vai subir, os pedidos que ele cita e cada trecho de código alterado (linha, bloco e o que mudou), para conferir um a um. Termina com erro se algo não estiver ligado a um pedido. |
| A cada entrega ao cliente | `node next-app/pedidos/ferramentas/gerar-relatorio.mjs --desde <commit da última entrega>` | Gera o PDF em `next-app/evidencias/` com cada pedido, a frase do cliente, o quadro do vídeo, o antes e depois de cada tela travada que mudou e os valores medidos. No fim, as telas que mudaram sem pedido. |
| Vídeo novo em `D:\Freela\videos` | `python next-app/pedidos/ferramentas/transcrever_videos.py` | Transcreve com os minutos e salva um quadro a cada 5 segundos. |
| Mensagens novas do cliente | `npm --prefix whatsapp-triage run fetch` | Busca as mensagens novas e atualiza `D:\Freela\whatsapp`. |

## Relatório de cada envio

Toda entrega ao cliente gera um PDF em `evidencias/` com, para cada pedido:
antes e depois, a frase com a fonte e as medidas. No fim, a lista de telas que
mudaram sem pedido, que precisa estar vazia.
