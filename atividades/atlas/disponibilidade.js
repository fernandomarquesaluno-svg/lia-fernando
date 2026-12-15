(() => {
  const {studies} = JSON.parse(document.getElementById('studiesEmbedded').textContent);
  const labels = ['Código-fonte', 'Dataset', 'Instruções de reprodução'];
  const states = {available: 'Disponível', blocked: 'Indisponível', unknown: 'Não verificado'};
  const filters = document.getElementById('artifactFilters');
  const rows = document.getElementById('artifactRows');

  const records = studies.map(study => {
    const audit = study.datasetAudit;
    // A ficha 3 documenta o código dos autores. O roteiro é do Atlas.
    const depRoBERTa = study.id === 3 && audit.datasetUrl?.includes('/rafalposwiata/');
    const dataState = audit.accessStatus === 'publico' && audit.datasetUrl ? 'available'
      : ['restrito', 'controlado'].includes(audit.accessStatus) ? 'blocked' : 'unknown';
    return {study, resources: [
      depRoBERTa ? {state:'available', url:audit.datasetUrl} : {state:'unknown'},
      {state:dataState, url:audit.datasetUrl},
      depRoBERTa ? {state:'available', url:'../deproberta/#proximos-passos'} : {state:'unknown'}
    ]};
  });

  function add(parent, tag, text, url) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (url) el.href = url;
    parent.append(el);
    return el;
  }

  const selects = labels.map(label => {
    const field = add(filters, 'div', '');
    field.className = 'field';
    const select = add(add(field, 'label', label), 'select', '');
    select.add(new Option('Todos os estados', ''));
    for (const [value, name] of Object.entries(states)) select.add(new Option(name, value));
    return select;
  });

  function render() {
    const matches = records.filter(({resources}) =>
      selects.every((select, i) => !select.value || resources[i].state === select.value));
    const totals = labels.map((label, i) =>
      label + ' · ' + matches.filter(r => r.resources[i].state === 'available').length);
    document.getElementById('artifactCount').textContent =
      matches.length + ' de ' + records.length + ' referências' +
      (matches.length ? ' — Recursos disponíveis na seleção: ' + totals.join(' | ') : ' — Nenhuma combinação encontrada.');
    rows.replaceChildren();
    rows.scrollTop = 0;
    for (const {study, resources} of matches) {
      const article = add(rows, 'article', '');
      add(add(article, 'h3', ''), 'a', study.id + '. ' + study.title, study.url);
      resources.forEach(({state, url}, i) => {
        const cell = add(article, 'div', '');
        add(cell, 'b', labels[i]);
        if (state === 'available') {
          add(cell, 'a', states[state] + (i === 2 ? ' · roteiro do Atlas' : '') + ' ↗', url);
        } else {
          add(cell, 'span', states[state]).className = state;
          if (url) add(cell, 'a', ' · Consultar acesso', url);
        }
      });
      const audit = study.datasetAudit;
      const details = add(article, 'details', '');
      add(details, 'summary', audit.name);
      add(details, 'p', audit.accessEvidence);
      if (audit.evidenceUrl) add(details, 'a', 'Fonte da auditoria ↗', audit.evidenceUrl);
    }
  }
  filters.addEventListener('change', render);
  render();
})();
