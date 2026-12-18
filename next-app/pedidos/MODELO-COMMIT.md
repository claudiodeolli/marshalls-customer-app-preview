# Modelo de mensagem de commit

Todo commit do app segue este modelo. O objetivo é que, meses depois, qualquer
pessoa consiga saber pela mensagem o que mudou, por que mudou e quem pediu.

```text
<Resumo em uma linha, em português, até 72 caracteres>

Pedidos atendidos:
- P-261217-03 (chamada 17/12, 1:54): sem borda dupla nos cantos do cabeçalho
- P-261217-W01 (WhatsApp 17/12): curva de baixo sem degrau

O que mudou:
- src/styles/_mobile-navigation.scss: cabeçalho do celular com altura fixa
  de 71px e raio 20px 22px, igual à curva da linha do canto direito; linha
  da borda em cor sólida #dadfe6; menu fechado sem sombra
- tests/e2e/ajustes-2611-curvas.spec.js: confere altura, raio, cor da linha
  e a sombra do menu fechado
- tests/e2e/trava-visual.spec.js-snapshots: fotos do celular atualizadas
  para os pedidos acima

Telas afetadas:
- Celular: todas as telas com cabeçalho e barra inferior
- Desktop: nenhuma

Fora de pedido:
- nenhum

Verificação:
- ajustes-2611-curvas e home-nav: 20 passaram
- trava visual: 26 passaram
- cantos medidos a 360, 384 e 393px: linha com o mesmo tom em toda a borda

Pedidos: P-261217-03, P-261217-W01
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

Regras:

- **Pedidos atendidos:** um item por pedido, com o ID, a fonte curta e o que
  foi feito para ele.
- **O que mudou:** um item por arquivo, dizendo o que mudou nele. Não basta o
  nome do arquivo.
- **Telas afetadas:** desktop e celular sempre aparecem. Se um dos dois não
  foi afetado, escreva "nenhuma".
- **Fora de pedido:** tudo que mudou sem pedido registrado, com o motivo e
  quem autorizou. Se não houver nada, escreva "nenhum". Um commit que só
  refatora diz aqui "refatoração, sem mudança visual" e cita as travas que
  provam isso.
- **Verificação:** os testes rodados, com os números, e as medições feitas.
- **Linha `Pedidos:`:** a lista de IDs no fim, para ser lida por ferramenta.
