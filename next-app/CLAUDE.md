# Regras do app (next-app)

O que está no ar foi revisado e aprovado pelo cliente, pedido por pedido. Cada
detalhe certo custou uma rodada de ida e volta com ele. Estas regras existem
para que nada aprovado seja desfeito e nada seja feito sem pedido.

## 1. Nenhuma mudança sem um pedido registrado

Antes de alterar qualquer arquivo do app:

1. Procure o pedido em `pedidos/registro/` (veja `pedidos/README.md`).
2. Se o pedido chegou agora (chat, vídeo, PDF, WhatsApp) e ainda não está lá,
   **registre-o primeiro**, com a frase exata e a fonte.
3. Mude **só o que o pedido nomeia**. Nada de "aproveitar para" ajustar o
   espaçamento ao lado, padronizar algo inconsistente ou renomear o que está
   perto.
4. Se outra coisa precisar mudar para o pedido funcionar, **pare e pergunte**.
   Diga o que vai mudar, em quais telas e por quê.
5. Uma sugestão sua só vira mudança depois que o Cláudio aprovar. Registre-a
   com origem `proposta` e as palavras da aprovação.

## 2. O que foi aprovado fica travado

Um pedido com status `aprovado` só muda com um pedido novo que diga
explicitamente que o substitui. Se o seu trabalho mexer em algo aprovado, é um
defeito seu, mesmo que pareça melhoria.

As travas são a memória automática disso:

- `tests/e2e/trava-telas.spec.js`: as 13 telas do cliente inteiras, no celular
  e no desktop, com foto e registro de estilos (arredondamento, cores, fonte,
  bordas, alturas de cada botão, campo, card e título).
- `tests/e2e/trava-estados.spec.js`: as modais e os estados abertos (reagendar,
  cancelar nos quatro casos, ajuda do fuso, escolher agora/depois, pagamento,
  teleconsulta, passos do atendimento, menu aberto).
- `tests/e2e/trava-visual.spec.js`: a parte visível ao abrir cada tela e as
  telas roladas.
- `tests/e2e/trava-android.spec.js`: as mesmas telas e estados na densidade de um
  celular Android, com o cabeçalho e a barra inferior quase sem tolerância.

**Um teste de trava que falha é algo aprovado sendo desfeito.** Atualize as fotos ou valores de referência só quando a mudança for
exatamente o que um pedido pede, e cite o pedido no commit.

## 3. Refatoração nunca vai junto com mudança visual

Foi assim que o "?" do fuso horário ficou quadrado: na conversão para
TypeScript, os estilos saíram do elemento e foram para uma classe, e uma regra
do tema passou a vencer. Refatoração (renomear, mover, converter, extrair
componente) é um commit só dela, e só sobe se as travas provarem que nenhuma
tela mudou.

## 4. Um pedido de desktop não é um pedido de celular

Confirme o alcance antes de mexer: desktop, celular ou os dois. Veja quais
breakpoints a regra alcança (os do tema Vuexy são `575.98`, `767.98`, `991.98`
e `1199.98`) e meça também a faixa que você não pretendia tocar.

## 5. Teste medindo, não olhando

Toda asserção de rolagem, geometria ou cor precisa de uma guarda que prove que
a medição vê o que deveria. Se o teste passaria com o defeito presente, ele não
é um teste.

Antes de subir, rode as travas e os testes da área mexida:

```
cd next-app && npx playwright test --project=app --workers=1
```

## 6. Commit detalhado, sempre ligado aos pedidos

Todo commit segue o modelo de `pedidos/MODELO-COMMIT.md`. Ele diz quais pedidos
atende, o que mudou em cada arquivo e o que foi verificado. Se o commit tiver
qualquer mudança sem pedido, ela aparece em "Fora de pedido", com o motivo e
quem autorizou.

## 7. Antes de subir: revisão do diff contra o registro

Leia o diff inteiro desde o último envio e confira, trecho por trecho, se cada
mudança tem um pedido. Liste os trechos que não têm e mostre ao Cláudio antes
do push.

## 8. Cada entrega ao cliente tem relatório

Toda entrega ao cliente gera um PDF em `evidencias/` com, para cada pedido,
antes e depois, a frase do cliente com a fonte e as medidas. No final vem a
lista de telas que mudaram sem pedido, que precisa estar vazia.

## Ambientes

- **GitHub Pages:** mock (`NEXT_PUBLIC_MOCK_MODE=1`). É o que o cliente usa.
- **Vercel:** API real.
- `main` publica sozinho nos dois ambientes.
