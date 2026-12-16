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

## Atividade 19 · atualização de 16/12/2026

Implementação e avaliação de um baseline clássico baseado em TF-IDF e regressão logística sobre o dataset DepSign, utilizado no estudo do DepRoBERTa. Reexecutar este baseline verifica o resultado do Atlas. Reproduzir o trabalho publicado exigiria executar o treinamento e a avaliação dos Transformers conforme o protocolo dos autores.

### IA generativa e autoria

O registro de 06/12/2026 ([commit d7b2a9e](https://github.com/fernandomarquesaluno-svg/lia-fernando/commit/d7b2a9eccabeddfc32ba635f57c6bf94d56cd452)) situa a publicação do código. A descrição do experimento atribui ao Codex a escrita e a execução do script Python. Em 16/12/2026, Fernando Marques informou que usou o modelo **GPT Astra 6.3** com **esforço de raciocínio alto** para gerar o código do baseline no Codex. A identificação vem do relato do autor. Os registros técnicos disponíveis não permitem verificar a configuração de forma independente nem recuperar a versão do cliente Codex, o identificador interno do modelo ou o horário exato da geração.

As versões de bibliotecas no JSON descrevem a execução científica. A participação humana documentada inclui a apresentação e interpretação por Fernando Marques. Não há registro de revisão manual linha a linha. Na revisão assistida de 16/12, reexecutamos o script com os três CSVs fixados, conferimos os hashes e comparamos o JSON completo, inclusive matrizes e escores por classe.

### Verificação e inferência

Use Python 3.12.16 e o ambiente acima. O controle é constante e o ajuste lbfgs é determinístico neste fluxo. Salve a saída do último comando em /tmp/atlas-result.json por redirecionamento para fazer a primeira comparação. Para reanalisar as matrizes sem baixar textos, bastam os três últimos comandos após entrar no diretório.

```sh
. /tmp/liaa-baseline-venv/bin/activate
cd atividades/deproberta/baseline
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python run.py /tmp/liaa-depsign/data/preprocessed_dataset > /tmp/atlas-result.json
diff -u results.json /tmp/atlas-result.json
python paired.py > /tmp/atlas-paired.json
diff -u paired.json /tmp/atlas-paired.json
python -m unittest -v test_paired
```

O script lê [results.json](results.json) sem alterá-lo e registra seu SHA-256 em [paired.json](paired.json). Cada célula (i,j) conta triplas de classe real i, previsão lexical j e previsão constante moderada. A execução confirmou essa constante e 1.491 previsões discordantes. Assim, podemos agrupar pares idênticos sem perder informação para os testes abaixo. Duas matrizes de classificadores arbitrários não bastariam.

- **Desfecho principal.** Diferença de macro-F1 (baseline menos controle) nas 3.245 postagens de teste, com as três classes fixas e F1 zero para denominador nulo. H₀ admite troca das previsões dentro de cada par sem mudar a distribuição conjunta. H₁ prevê diferença em qualquer direção. Sob H₀, o número de trocas por célula de tamanho m segue Binomial(m, 0,5). Teste bilateral a 5%, comparando valores absolutos com tolerância de 1e-14.
- **Incerteza.** Gerador NumPy PCG64, semente 20261216. Primeiro, 20.000 amostras bootstrap de n pares com reposição por multinomial das nove células, IC percentil 2,5%–97,5%. Em seguida, 20.000 permutações, para resolução mínima de 1/20.001 a baixo custo. A diferença calculada antes do arredondamento foi +0,25546 (IC 95% de +0,23337 a +0,27699). Nenhuma permutação tão extrema quanto a observada. Com correção de Monte Carlo, p = (0+1)/(20.000+1) ≈ 0,000050. Rejeitamos H₀ em favor de uma diferença, com sinal observado positivo.
- **Acurácia, análise complementar.** McNemar exato bilateral condiciona nos pares com acerto exclusivo. H₀ atribui igual probabilidade às duas direções, H₁ admite probabilidades diferentes. Foram 593 acertos exclusivos do baseline e 814 do controle. A diferença de −6,81 pontos percentuais favorece o controle (p ≈ 4,18 × 10⁻⁹). Esse teste não avalia macro-F1.
- **Limites.** Inferência exploratória condicional aos modelos treinados. Reamostrar postagens não mede variação entre treinos. O teste contém 3.233 textos únicos após normalização em 3.245 linhas. Repetições e possível dependência por autor podem estreitar o intervalo. Mantivemos a partição original. A verificação de sobreposição usou textos do teste, sem otimização pelos rótulos. Nenhuma inferência contra o ensemble sem pares comparáveis.

### Comparação descritiva

As tabelas 1 e 4 de [Poświata e Perełkiewicz (2022)](https://aclanthology.org/2022.ltedi-1.40.pdf) e o README dos autores descrevem remoção de duplicatas e transferência de parte do desenvolvimento ao treino. Usamos a divisão publicada e a mesma definição de macro-F1, com a exclusão adicional de três textos no treino do Atlas. O artigo não documenta essa mesma exclusão. Os autores fizeram cinco ajustes por modelo com validação, enquanto o Atlas fixou os parâmetros. O ensemble combina saídas de RoBERTa-large e DepRoBERTa. O contraste entre 0,583 e 0,523 é de 0,060 (6 pontos percentuais, valores exibidos). Representações contextuais, pré-treinamento adicional, ajuste fino, combinação e protocolo são hipóteses para a diferença. Isolá-las exige ablações controladas.

[Plano de reprodução futura](future.md) · [Descrição do DepSign](https://doi.org/10.1007/978-3-031-16364-7_11) · [Permutações de Monte Carlo](https://doi.org/10.2202/1544-6115.1585) · [Testes em PLN](https://aclanthology.org/P18-1128/)
