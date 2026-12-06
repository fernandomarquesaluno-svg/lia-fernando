# Baseline textual no DepSign LT-EDI 2022

Execução de 06/12/2026 para o estudo de caso do Atlas de Evidências. A tarefa usa as três classes de sinais textuais anotadas para postagens em inglês.

## Protocolo

- **Dados.** CSVs pré-processados publicados pelos [autores](https://github.com/rafalposwiata/depression-detection-lt-edi-2022/tree/f3d923bc7b0d25137c90d9839c5266c250183747/data/preprocessed_dataset). O commit fixa a revisão dos dados. Os hashes SHA-256 estão em [results.json](results.json). Os 3.245 IDs, textos e rótulos de teste conferem com o TSV correspondente na mesma revisão. A distribuição das três classes confere com a [Tabela 1 do relatório da tarefa](https://aclanthology.org/2022.ltedi-1.51/).
- **Treino.** Dos 6.006 exemplos publicados, 6.003 foram usados. Excluímos três textos que também aparecem no teste após normalizar espaços e caixa. A verificação também compara os IDs entre treino e avaliação. Vocabulário e pesos de TF-IDF foram ajustados somente no treino.
- **Avaliação.** Desenvolvimento com 1.000 exemplos e teste com 3.245, mantendo as linhas publicadas nas duas partições. Há um texto em comum entre desenvolvimento e teste após normalização. Os hiperparâmetros foram fixados sem seleção pelo desenvolvimento ou ajuste pelo teste.
- **Modelos.** O controle sempre prevê a classe majoritária do treino. O baseline usa TF-IDF de palavras, com unigramas e bigramas, frequência mínima de dois documentos e TF sublinear. O classificador é uma regressão logística com `C=1`, pesos balanceados por classe, solver `lbfgs` e até 1.000 iterações.
- **Métrica.** Macro-F1 é a média do F1 das três classes. O JSON contém também acurácia, F1 por classe e matrizes de confusão com rótulos verdadeiros nas linhas e previsões nas colunas, na ordem de `label_order`.

| Modelo | Macro-F1 no desenvolvimento | Macro-F1 no teste |
| --- | ---: | ---: |
| Classe majoritária | 0,225 | 0,267 |
| TF-IDF + regressão logística | **0,571** | **0,523** |

No teste, a classe grave teve o menor F1 do baseline (0,389). A classe majoritária teve acurácia de 66,8%, acima dos 60,0% da regressão logística. O macro-F1 favoreceu a regressão logística por levar em conta o desempenho nas três classes.

O resultado é uma referência lexical complementar. O [artigo do DepRoBERTa](https://aclanthology.org/2022.ltedi-1.40/) descreve um protocolo de ajuste e seleção diferente. Os números do Atlas caracterizam desempenho nas anotações em inglês deste conjunto. Seu uso clínico e a generalização para outros idiomas ou fontes exigiriam avaliações próprias.

## Como repetir

Com Python 3.12, execute na raiz do Atlas. O script gera apenas métricas agregadas em JSON.

```sh
python3 -m venv /tmp/liaa-baseline-venv
/tmp/liaa-baseline-venv/bin/python -m pip install -r atividades/deproberta/baseline/requirements.txt
git clone https://github.com/rafalposwiata/depression-detection-lt-edi-2022.git /tmp/liaa-depsign
git -C /tmp/liaa-depsign checkout --detach f3d923bc7b0d25137c90d9839c5266c250183747
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 /tmp/liaa-baseline-venv/bin/python \
  atividades/deproberta/baseline/run.py /tmp/liaa-depsign/data/preprocessed_dataset
```
