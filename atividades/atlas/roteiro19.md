# Atividade 19 · DepSign

## Narração

O que dá pra testar com os dados dos artigos? No Atlas de Evidências, reuni os recursos confirmados de seis estudos. Com os filtros, encontro código, dados e instruções de reprodução. Para o meu experimento, usei postagens em inglês do Reddit. Retirei do treino três textos que apareciam no teste. Em Python, transformei palavras em números com TF-IDF e treinei uma regressão logística. No teste, a macro-F1 chegou a 0,523, contra 0,267 do controle. O controle acertou mais no total, mas só previu a classe moderada. Na matriz, vemos que o meu modelo acertou exemplos das três classes. O código e o protocolo estão disponíveis no Atlas.

## Destaques na tela

- 00:12 · Baseline clássico no DepSign, conjunto usado no estudo do DepRoBERTa.
- 00:25 · Macro-F1 de 0,523 no Atlas e 0,583 no ensemble do artigo. Diferença de 0,060, equivalente a 6 pontos percentuais.
- 00:32 · O ensemble combina dois Transformers ajustados ao DepSign. Representação contextual, pré-treinamento e protocolo podem contribuir para a diferença. A comparação é descritiva.
