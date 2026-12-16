# Atividade 19 · DepSign

## Narração de abertura

O que dá pra testar com os dados dos artigos? No Atlas de Evidências, reuni os recursos confirmados de seis estudos. Com os filtros, encontro código, dados e instruções de reprodução. Para o meu experimento, usei postagens em inglês do Reddit. Retirei do treino três textos que apareciam no teste. Em Python, transformei palavras em números com TF-IDF e treinei uma regressão logística. No teste, a macro-F1 chegou a 0,523, contra 0,267 do controle. O controle acertou mais no total, mas só previu a classe moderada. Na matriz, vemos que o meu modelo acertou exemplos das três classes. O código e o protocolo estão disponíveis no Atlas.

## Leitura visual a partir de 00:42,8 · texto para locução opcional

### O que foi avaliado?

DepSign  /  3.245 textos de teste.

TF-IDF + regressão logística — Baseline do Atlas.
Classe moderada em todos os casos — Controle.

Implementei um baseline no conjunto usado pelo DepRoBERTa. A reprodução dos Transformers continua em aberto.

### Macro-F1 no teste

Mesma escala de 0 a 1  /  comparação descritiva.

Controle majoritário — 0,267.
Baseline do Atlas — 0,523.
Ensemble do artigo — 0,583.

O ensemble ficou 0,060 acima do baseline nos valores exibidos. São 6 pontos percentuais. Faltam previsões pareadas do artigo.

### O que pode explicar a diferença?

Hipóteses que exigem testes controlados.

Atlas — Palavras e pares de palavras.
Artigo — Dois Transformers combinados.

Contexto, pré-treinamento e ajuste fino podem contribuir. Também variam a seleção dos modelos e a limpeza do treino.

### O ganho em macro-F1

Baseline menos controle  /  20 mil permutações e 20 mil reamostragens.

Diferença observada — +0,25546.
IC de 95% por bootstrap — +0,23337 a +0,27699.

Na permutação pareada, p ≈ 0,000050. Há evidência de ganho em macro-F1, que dá o mesmo peso a cada classe.

### Por que a acurácia cai?

McNemar exato  /  p < 0,0001.

Só o controle acertou — 814 textos.
Só o baseline acertou — 593 textos.

O controle acerta toda a classe moderada, 66,8% do teste. O baseline acerta 60,0% no total e alcança as três classes.

### O próximo experimento

Limites  /  postagens em inglês com repetições.

Dependência entre textos — Pode reduzir a precisão do IC.
Reprodução futura — Ajustar RoBERTa no DepSign.

Vou seguir o código dos autores e registrar as divergências. Os resultados atuais descrevem anotações, sem uso diagnóstico.
