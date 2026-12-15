const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {setTimeout: wait} = require('node:timers/promises');
const {JSDOM, ResourceLoader, VirtualConsole} = require('jsdom');

const root = path.resolve(__dirname, '..');
const origin = 'https://atlas.test/lia-fernando/';
const fileFor = url => path.join(root, new URL(url).pathname.replace('/lia-fernando/', ''));
class LocalFiles extends ResourceLoader {
  fetch(url) {
    if (url.startsWith(origin)) return fs.promises.readFile(fileFor(url));
    return null;
  }
}
async function open(file) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  virtualConsole.on('error', (...error) => errors.push(error.join(' ')));
  const dom = new JSDOM(fs.readFileSync(path.join(root, file)), {
    url:new URL(file, origin).href, runScripts:'dangerously', resources:new LocalFiles(),
    virtualConsole, pretendToBeVisual:true,
    beforeParse(window) {
      window.matchMedia = () => ({matches:true});
      window.HTMLElement.prototype.scrollIntoView = () => {};
      window.fetch = async url => ({
        ok:true, json:async () => JSON.parse(await fs.promises.readFile(fileFor(new URL(url, window.location.href))))
      });
    }
  });
  if (dom.window.document.readyState !== 'complete') {
    await new Promise(resolve => dom.window.addEventListener('load', resolve, {once:true}));
  }
  const required = file.endsWith('experimental.html')
    ? ['#artifactRows article', '#dashboard:not([hidden])'] : ['[data-atlas-results] .result-metrics'];
  for (let retries = 0; retries < 25; retries++) {
    if (required.every(selector => dom.window.document.querySelector(selector))) break;
    await wait(10);
  }
  return {dom, errors};
}
const value = (dom, selector, next, type = 'change') => {
  const field = dom.window.document.querySelector(selector);
  field.value = next;
  field.dispatchEvent(new dom.window.Event(type, {bubbles:true}));
};
const click = (d, selector) => d.querySelector(selector).click();

test('I01: a página inicial apresenta objetivo, links diretos e contagens dinâmicas', async () => {
  const {dom, errors} = await open('index.html');
  try {
    const d = dom.window.document;
    assert.match(d.querySelector('h1').textContent, /Atlas de Evidências/);
    assert.match(d.querySelector('.project-question').textContent, /Pergunta orientadora/);
    const context = new JSDOM(fs.readFileSync(path.join(root, 'contexto.html'), 'utf8'));
    try {
      assert.equal(
        d.querySelector('#pergunta-orientadora').textContent,
        context.window.document.querySelector('#pergunta-orientadora').textContent
      );
    } finally { context.window.close(); }
    assert.deepEqual([...d.querySelectorAll('[data-atlas-results] .result-metrics dd')].map(el => el.textContent), ['33', '25/33', '8', '16']);
    for (const href of ['atividades/atlas/#conexoes','atividades/atlas/#comparar','atividades/deproberta/#video','evolucao.html']) {
      assert(d.querySelector('a[href="' + href + '"]'));
    }
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});

test('I02: mapa, fichas, filtros, ranking, comparação e gráfico no DOM', async () => {
  const {dom, errors} = await open('atividades/atlas/index.html');
  try {
    const d = dom.window.document;
    const text = selector => d.querySelector(selector).textContent;
    assert.equal(d.querySelectorAll('.c-link').length, 16);
    const depression = d.querySelector('.c-hub[data-c="Depressão"]');
    depression.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Enter',bubbles:true}));
    assert.equal(text('#edgeCount'), '16 estudos');
    assert.equal(d.querySelectorAll('.c-link.active').length, 6);
    click(d, '[data-network-study]');
    assert.equal(d.querySelector('#modal').getAttribute('aria-hidden'), 'false');
    d.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape'}));
    assert.equal(d.querySelector('#modal').getAttribute('aria-hidden'), 'true');
    click(d, '#edgeJump');
    assert.match(text('#countResults'), /^16 de 33/);
    click(d, '#clearConnectionSelection');
    assert.equal(text('#edgeTitle'), 'Visão geral');
    assert.equal(d.querySelectorAll('.c-link.dim').length, 0);
    click(d, '#networkZoomIn');
    assert.equal(d.querySelector('#conexaoViz').style.getPropertyValue('--network-zoom'), '1.25');
    click(d, '#networkZoomOut');
    assert.equal(d.querySelector('#conexaoViz').style.getPropertyValue('--network-zoom'), '1');
    click(d, '#clearFilters');
    value(dom, '#langFilter', 'PT-BR');
    value(dom, '#kindFilter', 'Pesquisa empírica');
    value(dom, '#query', '  nagamatu  ', 'input');
    assert.match(text('#countResults'), /^1 de 33/);
    value(dom, '#query', 'uma string sem correspondência', 'input');
    assert.match(text('#countResults'), /^0 de 33/);
    click(d, '#clearFilters');
    assert.match(text('#countResults'), /^33 de 33/);
    assert.equal(d.querySelector('.rank-card').dataset.study, '7');
    click(d, '#rankTransformers');
    assert.equal(d.querySelector('.rank-card').dataset.study, '8');
    value(dom, '#weight-transformers', '0', 'input');
    assert.equal(text('#rankSummary'), '33 referências · 8 pontos de peso selecionado');
    click(d, '#rankClear');
    assert.equal(d.querySelectorAll('.rank-card').length, 0);
    click(d, '#rankExample');
    click(d, '[data-rank-compare="7"]');
    click(d, '[data-rank-compare="20"]');
    assert.match(text('#slotA'), /Nagamatu/);
    assert.match(text('#slotB'), /Santos/);
    assert(d.querySelector('#comparisonFields').children.length > 0);
    click(d, '#clearComparison');
    assert.equal(d.querySelector('[data-rank-compare="7"]').getAttribute('aria-pressed'), 'false');
    value(dom, '#result-dimension', '3');
    assert.match(text('#result-chart'), /Transformers14/);
    assert.match(text('#result-chart'), /25 referências/);
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});

test('I04: o gráfico do baseline corresponde às métricas registradas', () => {
  const study = 'atividades/deproberta';
  const {results} = JSON.parse(fs.readFileSync(path.join(root, study, 'baseline/results.json'), 'utf8'));
  const dom = new JSDOM(fs.readFileSync(path.join(root, study, 'index.html'), 'utf8'));
  try {
    const scores = dom.window.document.querySelectorAll('#baseline [data-baseline-score]');
    assert.equal(scores.length, 4);
    for (const output of scores) {
      const [model, split] = output.dataset.baselineScore.split('.');
      const score = results[model][split].macro_f1;
      assert.equal(output.textContent, score.toFixed(3).replace('.', ','));
      assert.equal(output.previousElementSibling.firstElementChild.style.width, `${(score * 100).toFixed(1)}%`);
    }
  } finally { dom.window.close(); }
});

test('I03: rotas do portal, âncoras e filtro da evolução', async () => {
  const pages = ['index.html','contexto.html','metodologia.html','trabalhos.html','evolucao.html','apresentacao.html',
    'atividades/atlas/index.html','atividades/deproberta/index.html','atividades/kallstenius/index.html',
    'atividades/levantamento/index.html','atividades/atlas/experimental.html'];
  assert(!fs.existsSync(path.join(root, 'atividades/experimentos/index.html')));
  assert(!fs.existsSync(path.join(root, 'experimentos.html')));
  const markup = new Map(pages.map(page => [page, new JSDOM(fs.readFileSync(path.join(root, page), 'utf8')).window]));
  try {
    for (const page of pages) {
      const d = markup.get(page).document;
      const menu = d.querySelector('#main-nav');
      if (menu) {
        const link = menu.querySelector('a[href$="atlas/experimental.html"]');
        assert.equal(link?.textContent, 'Experimentos', page);
        assert(!menu.querySelector('a[href$="deproberta/"]'));
      }
      const ids = [...d.querySelectorAll('[id]')].map(el => el.id);
      assert.equal(new Set(ids).size, ids.length);
      const internal = [...d.querySelectorAll('a[href]')].filter(el => !/^(https?:|mailto:|tel:|javascript:)/.test(el.getAttribute('href')));
      for (const a of internal) {
        const url = new URL(a.getAttribute('href'), new URL(page, origin));
        if (!url.href.startsWith(origin)) continue;
        const file = fileFor(url);
        const target = fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file;
        assert(fs.existsSync(target), page + ' → ' + a.getAttribute('href'));
        const doc = markup.get(path.relative(root, target))?.document;
        if (doc && url.hash) assert(doc.getElementById(decodeURIComponent(url.hash.slice(1))), url.href);
      }
    }
  } finally { for (const window of markup.values()) window.close(); }

  const {dom, errors} = await open('evolucao.html');
  try {
    const d = dom.window.document;
    const before = d.querySelectorAll('.event').length;
    click(d, '[data-filter="site"]');
    assert(d.querySelectorAll('.event:not([hidden])').length < before);
    assert(d.querySelector('.event:not([hidden]) a[href="atividades/deproberta/#video"]'));
    click(d, '[data-filter="todos"]');
    assert.equal(d.querySelectorAll('.event:not([hidden])').length, before);
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});

test('Disponibilidade experimental mostra apenas recursos confirmados e combina filtros', async () => {
  const {dom, errors} = await open('atividades/atlas/index.html');
  try {
    const d = dom.window.document;
    const count = () => d.querySelectorAll('#artifactRows article').length;
    const category = d.querySelector('.bar-nav .experimental-category');
    const trigger = category.querySelector('summary');
    assert.equal(trigger.textContent, 'Experimentos');
    for (const container of [category, d.querySelector('#disponibilidade .experimental-links')]) {
      assert.deepEqual([...container.querySelectorAll('a')].map(a => a.getAttribute('href')),
        ['experimental.html#experimento', 'experimental.html#artefatos']);
    }
    trigger.click();
    assert(category.open);
    category.querySelector('a').dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
    assert(!category.open);
    assert.equal(d.activeElement, trigger);
    trigger.click();
    click(d, '#experimentalTitle');
    assert(!category.open);
    const [code, data, guide] = d.querySelectorAll('#artifactFilters input');
    assert.equal(count(), 6);
    assert.equal(d.querySelectorAll('#artifactRows article div a').length, 10);
    assert.doesNotMatch(d.querySelector('#artifactRows').textContent, /não verificado|indisponível/i);
    data.click();
    assert.equal(count(), 4);
    code.click();
    guide.click();
    assert.equal(count(), 1);
    assert.match(d.querySelector('#artifactRows').textContent, /DepRoBERTa/);
    data.click();
    assert.equal(count(), 3);
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});

test('Página experimental separa as métricas próprias dos artefatos filtráveis', async () => {
  const {dom, errors} = await open('atividades/atlas/experimental.html');
  try {
    const d = dom.window.document;
    assert.equal(d.querySelector('h1').textContent, 'Experimentos');
    const video = d.querySelector('#video video');
    for (const file of [video.poster, video.querySelector('source').src, video.querySelector('track').src]) {
      assert(fs.statSync(fileFor(file)).size > 0);
    }
    const {results, examples, label_order} = require('../atividades/deproberta/baseline/results.json');
    const number = n => n.toLocaleString('pt-BR');
    const score = n => n.toFixed(3).replace('.', ',');
    const percent = n => (100 * n).toFixed(1).replace('.', ',') + '%';
    const texts = selector => [...d.querySelectorAll(selector)].map(el => el.textContent);

    function checkPartition(split) {
      const model = results.tfidf_logistic[split];
      const control = results.majority[split];
      assert.equal(d.querySelector('#split [aria-pressed=true]').dataset.split, split);
      assert.deepEqual(texts('#comparison b'), [score(model.macro_f1), score(control.macro_f1),
        percent(model.accuracy), percent(control.accuracy)]);
      const sizes = d.querySelector('#sizes').textContent;
      assert(sizes.includes(number(examples.train_used)) && sizes.includes(number(examples[split])));
      assert.deepEqual(texts('#matrix td'), model.confusion_matrix.flatMap((row, i) =>
        [...row.map(number), score(model.f1_by_class[label_order[i]])]));
    }

    checkPartition('test');
    click(d, '[data-split=dev]');
    checkPartition('dev');
    const count = () => d.querySelectorAll('#artifactRows article').length;
    assert.equal(count(), 6);
    value(dom, '#artifactSearch', 'SETEMBROBR', 'input');
    assert.equal(count(), 2);
    click(d, '#artifactFilters input');
    assert.equal(count(), 0);
    assert.match(d.querySelector('#artifactCount').textContent, /Nenhum estudo/);
    click(d, '#artifactClear');
    assert.equal(count(), 6);
    assert.equal(d.querySelector('#artifactSearch').value, '');
    d.querySelectorAll('#artifactFilters input').forEach(input => input.click());
    assert.equal(count(), 1);
    checkPartition('dev');
    click(d, '[data-split=test]');
    checkPartition('test');
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});

test('DepRoBERTa integra recursos, painel independente e slides experimentais', async () => {
  const {dom, errors} = await open('atividades/deproberta/index.html');
  try {
    const d = dom.window.document;
    const {results} = require('../atividades/deproberta/baseline/results.json');
    assert.equal(d.querySelectorAll('#artifactRows article').length, 6);
    d.querySelectorAll('#artifactFilters input').forEach(box => box.click());
    assert.equal(d.querySelectorAll('#artifactRows article').length, 1);
    assert.match(d.querySelector('#artifactRows').textContent, /DepRoBERTa/);
    const articleSplit = () => d.querySelector('#resultados [data-split][aria-pressed=true]').dataset.split;
    const before = articleSplit();
    click(d, '#split [data-split=dev]');
    assert.equal(articleSplit(), before);
    click(d, '#resultados [data-split=test]');
    assert.equal(d.querySelector('#split [aria-pressed=true]').dataset.split, 'dev');
    click(d, '#split [data-split=test]');
    const values = selector => [...d.querySelectorAll(selector)].map(el => el.textContent);
    assert.deepEqual(values('#matrix tr:first-child td').slice(0, 3), results.tfidf_logistic.test.confusion_matrix[0].map(String));
    click(d, '#experimentOpen');
    assert(!d.querySelector('#experimentSlide').hidden);
    assert.equal(d.querySelector('#deckCount').textContent, '01 / 05');
    assert(d.querySelector('#deckPrev').disabled);
    click(d, '#deckNext');
    click(d, '#deckNext');
    assert.deepEqual(values('.deck-slide:not([hidden]) strong').slice(0, 2),
      [results.tfidf_logistic, results.majority].map(row => row.test.macro_f1.toFixed(3).replace('.', ',')));
    click(d, '#deckNext');
    assert.deepEqual(values('.deck-slide:not([hidden]) strong'), results.tfidf_logistic.test.confusion_matrix[0].map(String));
    click(d, '#deckClose');
    assert.equal(d.activeElement.id, 'experimentOpen');
    click(d, '#presentationOpen');
    assert(!d.querySelector('.deck-slide').hidden);
    assert.equal(d.querySelector('#deckCount').textContent, '01 / 13');
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
});
