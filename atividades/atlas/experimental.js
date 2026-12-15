const atlasExperimentReady = (async () => {
  const get = id => document.getElementById(id);
  const names = {severe: 'Grave', moderate: 'Moderada', 'not depression': 'Sem depressão'};
  const number = n => n.toLocaleString('pt-BR');
  const score = n => n.toLocaleString('pt-BR', {minimumFractionDigits: 3, maximumFractionDigits: 3});
  const points = n => Math.abs(n * 100).toLocaleString('pt-BR', {maximumFractionDigits: 1});
  const percent = n => n.toLocaleString('pt-BR', {style: 'percent', minimumFractionDigits: 1});

  // Ilustração de fundo, independente dos gráficos de desempenho.
  const waves = get('waves');
  for (let i = 0; waves && i < 22; i++) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M0 ${118-i*2} C95 ${140-i*6} 100 ${-65+i*9} 210 ${82+i*2} S304 ${-80+i*13} 420 ${84-i*2}`);
    waves.append(path);
  }

  function add(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }

  function metric(label, key, format, model, control) {
    const group = add(get('comparison'), 'div', '');
    add(group, 'strong', label);
    for (const result of [model, control]) {
      const row = add(group, 'div', '');
      const name = result === model ? 'Modelo próprio' : 'Controle';
      const track = add(row, 'span', '');
      add(track, 'i', '').style.width = result[key] * 100 + '%';
      add(row, 'b', format(result[key]));
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', name + ' ' + label + ' ' + format(result[key]));
    }
  }

  function matrix(model, labels) {
    get('columns').replaceChildren();
    get('matrix').replaceChildren();
    for (const header of ['Anotação', ...labels.map(key => names[key]), 'F1']) {
      add(get('columns'), 'th', header).scope = 'col';
    }
    labels.forEach((key, i) => {
      const row = add(get('matrix'), 'tr', '');
      add(row, 'th', names[key]).scope = 'row';
      const counts = model.confusion_matrix[i];
      counts.forEach((count, j) => {
        const cell = add(row, 'td', number(count));
        if (i === j) cell.className = 'correct';
      });
      add(row, 'td', score(model.f1_by_class[key]));
    });
  }

  try {
    const response = await fetch('../deproberta/baseline/results.json');
    if (!response.ok) throw new Error('Métricas indisponíveis');
    const {examples, results, label_order: labels} = await response.json();
    const buttons = get('split').querySelectorAll('button');

    function render(split) {
      const model = results.tfidf_logistic[split];
      const control = results.majority[split];
      const partition = split === 'test' ? 'teste' : 'desenvolvimento';
      get('sizes').textContent = `· ${number(examples.train_used)} textos de treino · ${number(examples[split])} de ${partition}`;
      get('comparison').replaceChildren();
      metric('Macro-F1', 'macro_f1', score, model, control);
      metric('Acurácia', 'accuracy', percent, model, control);
      matrix(model, labels);
      const difference = model.macro_f1 - control.macro_f1;
      const accuracy = model.accuracy - control.accuracy;
      const summary = `No ${partition}, em relação ao controle, o modelo teve ` +
        `macro-F1 ${score(Math.abs(difference))} ${difference > 0 ? 'maior' : 'menor'} e ` +
        `acurácia ${points(accuracy)} pontos percentuais ${accuracy > 0 ? 'maior' : 'menor'}.`;
      get('finding').textContent = summary + ' O controle prevê a classe moderada para todos os textos.';
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.split === split));
    }

    render('test');
    for (const button of buttons) button.addEventListener('click', () => render(button.dataset.split));
    get('fallback').hidden = true;
    get('dashboard').hidden = get('split').hidden = false;
  } catch {
    get('fallback').prepend('Não foi possível carregar o painel. ');
  }
})();
