const atlasArtifactsReady = (async () => {
  const labels = ['Código-fonte', 'Dataset', 'Instruções de reprodução'];
  const filters = document.getElementById('artifactFilters');
  const rows = document.getElementById('artifactRows');

  // Somente arquivos e roteiros conferidos. Fixar a revisão evita que os
  // links mudem quando os autores atualizarem a branch padrão.
  const evidence = {
    1: {
      repo: 'kharrigian/emnlp-2020-mental-health-generalization',
      revision: '1d99c941f728a8edf483a3ea7ddd389c111d9806',
      code: ['mhlib/model', 'Modelos e validação'],
      guide: ['#pipeline', 'Etapas do experimento']
    },
    3: {
      repo: 'rafalposwiata/depression-detection-lt-edi-2022',
      revision: 'f3d923bc7b0d25137c90d9839c5266c250183747',
      code: ['models', 'DepRoBERTa · treino e avaliação'],
      data: ['data/preprocessed_dataset', 'DepSign · treino, desenvolvimento e teste'],
      guide: ['experimental.html#roteiro-artigo', 'Roteiro do Atlas']
    },
    5: {
      repo: 'SteveKGYang/MentalLLaMA',
      revision: '42cd29dfb91092843daae53ec162c75605d753ff',
      code: ['src', 'Scripts de avaliação'],
      guide: ['#model-evaluation', 'Comandos de avaliação']
    },
    11: {
      repo: 'agircc/agir-dreaddit-experiments',
      revision: 'f0a995d43efcc2d13be825cbe6ce295a48b40a67',
      data: ['dataset', 'Dreaddit · cópia pública dos CSVs']
    }
  };
  const setembroBR = 'https://drive.google.com/drive/folders/1MXFRs0u8iF1RNUWABTA0Oz8_Ix1skqZT';

  function confirmed(study) {
    const url = study.datasetAudit?.datasetUrl;
    if ([6, 7].includes(study.id) && url === setembroBR) {
      return [null, [url, 'SetembroBR · anxiety.zip e depression.zip'], null];
    }
    const source = evidence[study.id];
    if (!source || url !== 'https://github.com/' + source.repo) return [];
    const base = url + '/tree/' + source.revision;
    const folder = entry => entry && [base + '/' + entry[0], entry[1]];
    const guide = source.guide;
    return [folder(source.code), folder(source.data), guide && [
      guide[0].startsWith('#') ? base + guide[0] : guide[0], guide[1]
    ]];
  }

  const embedded = document.getElementById('studiesEmbedded');
  let studies;
  try {
    const data = embedded ? JSON.parse(embedded.textContent) : await fetch(rows.dataset.source || 'estudos.json').then(response => {
      if (!response.ok) throw new Error('Catálogo indisponível');
      return response.json();
    });
    studies = data.studies;
  } catch {
    document.getElementById('artifactCount').textContent = 'Não foi possível carregar os estudos. Consulte a seção Artefatos no Atlas.';
    return;
  }
  const records = studies.map(study => ({study, resources: confirmed(study)}))
    .filter(record => record.resources.some(Boolean));

  function add(parent, tag, text, url) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (url) el.href = url;
    parent.append(el);
    return el;
  }

  const checks = labels.map(label => {
    const field = add(filters, 'label', '');
    const input = add(field, 'input', '');
    input.type = 'checkbox';
    field.append(label);
    return input;
  });

  const search = document.getElementById('artifactSearch');
  const clear = document.getElementById('artifactClear');
  const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

  function render() {
    const query = normalize(search?.value || '');
    const matches = records.filter(({study, resources}) => {
      if (!checks.every((check, i) => !check.checked || resources[i])) return false;
      const terms = resources.map((r, i) => r ? labels[i] + ' ' + r[1] : '');
      return !query || normalize([study.title, ...terms].join(' ')).includes(query);
    });
    const totals = labels.map((label, i) =>
      label + ' · ' + matches.filter(r => r.resources[i]).length);
    const count = matches.length + ' de ' + records.length;
    document.getElementById('artifactCount').textContent = matches.length
      ? count + ' estudos com recursos confirmados — ' + totals.join(' | ')
      : 'Nenhum estudo encontrado. Tente remover um filtro ou alterar a busca.';
    if (clear) clear.disabled = !search.value && !checks.some(check => check.checked);
    rows.replaceChildren();
    rows.scrollTop = 0;
    for (const {study, resources} of matches) {
      const article = add(rows, 'article', '');
      add(add(article, 'h3', ''), 'a', study.id + '. ' + study.title, study.url);
      resources.forEach((resource, i) => {
        if (!resource) return;
        const cell = add(article, 'div', '');
        cell.style.setProperty('--column', i + 1);
        add(cell, 'b', labels[i]);
        add(cell, 'a', resource[1] + ' →', resource[0]);
      });
    }
  }
  filters.addEventListener('change', render);
  search?.addEventListener('input', render);
  clear?.addEventListener('click', () => {
    checks.forEach(check => { check.checked = false; });
    search.value = '';
    search.focus();
    render();
  });
  render();
})();
