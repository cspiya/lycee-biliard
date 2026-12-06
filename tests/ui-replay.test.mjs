import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { solve } from '../web/js/solver.js';

class Element extends EventTarget {
  attributes = new Map();
  children = [];
  dataset = {};
  style = {};
  validity = { valid: true, stepMismatch: false };
  value = '';
  get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); }
  get textContent() { return this.text ?? this.children.map(child => child.textContent).join(''); }
  set textContent(text) { this.text = text; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.text = undefined; this.children = children; }
  add(option) { this.append(option); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  toggleAttribute(name, force) {
    if (force) this.setAttribute(name, '');
    else this.removeAttribute(name);
  }
  getAttribute(name) { return this.attributes.get(name); }
  removeAttribute(name) { this.attributes.delete(name); }
  focus() { document.activeElement = this; }
  querySelectorAll(selector) {
    return selector === 'button' ? this.children.flatMap(child =>
      child.type === 'button' ? [child] : child.querySelectorAll(selector)) : [];
  }
  insertRow() { const row = new Element(); this.append(row); return row; }
  insertCell() { const cell = new Element(); this.append(cell); return cell; }
  scrollIntoView() { this.scrolled = true; }
  getContext() { return {}; }
  getBoundingClientRect() { return { width: 0, height: 0 }; }
}

test('simulator controls synchronize replay, solver families, coordinates and example presets', async () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="table-3d"[^>]*><\/div>\s*<\/section>\s*<\/div>\s*<section class="card results"/);
  assert.match(html, /<section class="card probability" id="probability"[^>]*>(?:(?!<section\b)[\s\S])*<\/section>\s*<\/main>/);
  const elements = new Map(Array.from(html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g), ([tag, id]) => {
    const element = new Element();
    element.value = tag.match(/\bvalue="([^"]+)"/)?.[1] ?? '';
    element.max = tag.match(/\bmax="([^"]+)"/)?.[1];
    return [id, element];
  }));
  const get = id => elements.get(id);
  const coordinates = Array.from(html.matchAll(/data-ball="([^"]+)" data-axis="([^"]+)"/g),
    ([, ball, axis]) => Object.assign(new Element(), { dataset: { ball, axis } }));
  const translated = [];
  const tooltips = [];
  const menus = ['table-examples', 'toolbar-examples'].map(id => {
    const menu = get(id);
    const markup = html.match(new RegExp(`<details id="${id}"[^>]*>([\\s\\S]*?)</details>`))[1];
    const summary = Object.assign(new Element(), { dataset: { i18n: 'examples' } });
    assert.match(markup, /<summary data-i18n="examples">/);
    translated.push(summary);
    menu.querySelector = selector => selector === 'summary' ? summary : undefined;
    const buttons = new Map(Array.from(markup.matchAll(/data-example="([^"]+)"(?: data-i18n="([^"]+)")? data-i18n-title="([^"]+)"/g),
      ([, example, i18n, i18nTitle]) => {
        const button = Object.assign(new Element(), { dataset: { example, i18n, i18nTitle } });
        if (i18n) translated.push(button);
        tooltips.push(button);
        return [example, button];
      }));
    assert.deepEqual([...buttons.keys()], ['guide', 'slides', 'solvable', 'impossible']);
    menu.querySelectorAll = selector => selector === '[data-example]' ? [...buttons.values()] : [];
    return { menu, summary, buttons };
  });
  const [tableExamples, toolbarExamples] = menus;
  const languageButtons = ['fr', 'en'].map(language =>
    Object.assign(new Element(), { dataset: { language } }));
  const views = new Element();
  globalThis.document = {
    createElement: () => new Element(),
    createElementNS: () => new Element(),
    createDocumentFragment: () => new Element(),
    documentElement: new Element(),
    getElementById: get,
    querySelector: selector => selector === '.views' ? views : get(selector.slice(1)),
    querySelectorAll: selector => ({ '[data-axis]': coordinates, '[data-i18n]': translated,
      'button[data-language]': languageButtons,
      '[data-i18n-title]': tooltips,
      '.coordinate-error': ['cue', 'b1', 'b2'].map(ball => get(ball + '-coordinate-error')) })[selector] ?? [],
  };
  globalThis.location = new URL('https://example.test/web/?lang=en&example=slides');
  globalThis.history = { replaceState: (_state, _title, url) => { globalThis.location = url; } };
  globalThis.window = { matchMedia: () => Object.assign(new EventTarget(), { matches: true }) };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.Option = class extends Element {
    constructor(label, value) { super(); this.textContent = label; this.value = value; }
  };
  let pendingFrame;
  globalThis.requestAnimationFrame = callback => { pendingFrame = callback; return 1; };
  globalThis.cancelAnimationFrame = () => { pendingFrame = undefined; };
  globalThis.Worker = class {
    postMessage({ state, maxSpeed }) { this.onmessage({ data: { result: solve(state, { maxSpeed }) } }); }
    terminate() {}
  };
  await import('../web/js/ui.js');
  assert.equal(views.dataset.active, 'both', 'The simulator starts with both views on a narrow screen');

  const send = (id, event, value) => {
    const element = typeof id === 'string' ? get(id) : id;
    if (value !== undefined) element.value = String(value);
    element.dispatchEvent(new Event(event));
  };
  const status = () => get('verdict').textContent;
  const scrub = value => send('timeline', 'input', value);
  const end = () => get('timeline').max;

  assert.doesNotMatch(html.slice(html.indexOf('aria-labelledby="results-title"')), /id="(?:timeline|play-pause|step-back|step-forward)"/);
  assert.equal(Array.from(html.matchAll(/id="random-layout"/g)).length, 1);
  assert.match(html.match(/<section class="action-bar[\s\S]*?<\/section>/)[0], /<button[^>]*id="random-layout"[^>]*><svg/);
  for (const { summary, buttons } of menus) {
    assert.equal(summary.textContent, 'Examples');
    assert.equal(buttons.get('guide').textContent, 'Worked example from the documentation');
    assert.equal(buttons.get('slides').textContent, 'Example from the presentation');
    assert.match(buttons.get('impossible').textContent, /Very hard layout/);
    for (const name of ['guide', 'slides']) {
      assert.match(buttons.get(name).title, /exact coordinates.*computed angle and speed.*Press Shoot/);
    }
  }
  assert.equal(+get('speed-number').value, 1.0112813653973853);
  send('shoot', 'click');
  assert.equal(get('play-pause').getAttribute('aria-label'), 'Pause');
  const [first, ...later] = get('events').children[0].children;
  const last = later.at(-1);
  assert.equal(first.getAttribute('aria-current'), undefined);
  send(first, 'click');
  assert.equal(pendingFrame, undefined);
  assert.equal(get('play-pause').getAttribute('aria-label'), 'Play');
  assert.equal(get('time').textContent, (+get('timeline').value).toFixed(3) + ' s');
  assert.equal(first.getAttribute('aria-current'), 'true');
  const firstKinematics = get('kinematics').textContent;
  scrub(end());
  assert.equal(first.getAttribute('aria-current'), undefined);
  assert.equal(last.getAttribute('aria-current'), 'true');
  assert.notEqual(get('kinematics').textContent, firstKinematics);
  send(first, 'click');
  assert.equal(get('kinematics').textContent, firstKinematics);
  scrub(end());
  assert.match(status(), /Successful shot/);
  send('step-back', 'click');
  assert.match(status(), /Shot in progress/);
  send('step-forward', 'click');
  assert.match(status(), /Successful shot/);
  scrub(0);
  assert.match(status(), /Shot in progress/);
  send('play-pause', 'click');
  pendingFrame(performance.now() + 30000);
  assert.match(status(), /Successful shot/);

  const field = coordinates[0];
  const restored = field.value;
  send(field, 'input', -1);
  assert.equal(field.getAttribute('aria-invalid'), 'true');
  const error = get('cue-coordinate-error');
  assert.equal(error.hidden, false);
  send(field, 'blur');
  assert.equal(field.value, restored);
  assert.equal(field.getAttribute('aria-invalid'), undefined);
  assert.equal(error.hidden, true);
  assert.equal(error.textContent, '');

  send('table-type', 'change', 'pool-7');
  send('mu', 'input', .005);
  send('ball-restitution', 'input', .8);
  assert.equal(get('ball-restitution-value').textContent, '0.80');
  tableExamples.menu.open = true;
  send(tableExamples.buttons.get('guide'), 'click');
  assert.equal(tableExamples.menu.open, false);
  assert.equal(document.activeElement, tableExamples.summary);
  assert.equal(get('table-type').value, 'pool-9');
  assert.equal(+get('mu').value, .015);
  assert.equal(+get('ball-restitution').value, 1);
  assert.equal(+get('angle-number').value, 315);
  send('shoot', 'click');
  scrub(end());
  assert.match(status(), /Successful shot/);

  toolbarExamples.menu.open = true;
  send(toolbarExamples.buttons.get('slides'), 'click');
  assert.equal(toolbarExamples.menu.open, false);
  assert.equal(document.activeElement, toolbarExamples.summary);
  assert.equal(+get('speed-number').value, 1.0112813653973853);
  send(toolbarExamples.buttons.get('impossible'), 'click');
  assert.equal(+get('speed-number').max, 6);
  assert.equal(get('no-solution-note').hidden, false);
  assert.match(get('no-solution-note').textContent, /seed 37, 0\.5 to 6 m\/s.*95% Wilson interval/);
  send(languageButtons[0], 'click');
  assert.match(get('no-solution-note').textContent, /graine 37, de 0,5 à 6 m\/s.*Wilson à 95 %/);
  assert.equal(toolbarExamples.buttons.get('impossible').textContent, 'Disposition très difficile');
  send(languageButtons[1], 'click');
  assert.equal(coordinates.find(input => input.dataset.ball === 'cue' && input.dataset.axis === 'y').value, '0.046');
  assert.equal(get('tab-probability'), undefined);
  assert.equal(get('probability-progress').hidden, true);
  send('probability-link', 'click');
  assert.equal(document.activeElement, get('probability-title'));
  assert.equal(get('probability').scrolled, true);
  assert.equal(get('probability-progress').hidden, true);
  const countInput = html.match(/<input name="count"[^>]*>/)[0];
  assert.match(countInput, /\bmax="100000"/);
  const probabilityInputs = { count: 100000, minSpeed: .5, maxSpeed: 6, seed: 37 };
  get('probability-form').elements = {
    namedItem: name => ({ valueAsNumber: probabilityInputs[name] }),
  };
  send('probability-form', 'submit');
  assert.equal(get('probability-progress').max, 100000);
  assert.equal(get('probability-cancel').hidden, false);
  assert.match(get('probability-timing').textContent, /0 \/ 100,000 shots · Elapsed .* · Estimated remaining calculating/);
  send('probability-cancel', 'click');
  await delay(20);
  assert.equal(get('probability-progress').hidden, true);
  assert.equal(get('probability-plots').hidden, true);
  assert.equal(get('probability-status').textContent, 'Run cancelled.');
  probabilityInputs.count = 100;
  send('probability-form', 'submit');
  assert.equal(get('probability-progress').hidden, false);
  assert.equal(get('probability-run').disabled, true);
  for (let attempt = 0; get('probability-run').disabled && attempt < 100; attempt++) {
    await delay(20);
  }
  assert.equal(get('probability-run').disabled, false);
  assert.equal(get('probability-progress').value, 100);
  assert.equal(get('probability-estimate').textContent, '1%');
  assert.match(get('probability-ci').textContent, /95% Wilson CI · 0\.177% to 5\.449%/);
  assert.match(get('probability-status').textContent, /Out of 100 random shots, 1 legally potted both balls/);
  const plot = get('probability-convergence').children.find(child => child.getAttribute('overflow') === 'hidden');
  assert.ok(plot.children[0].getAttribute('points'));
  assert.match(get('probability-checkpoint-detail').textContent, /Shots: 100. Successes: 1/);
  const checkpoint = get('probability-checkpoint');
  checkpoint.value = '0';
  checkpoint.oninput();
  assert.match(checkpoint.getAttribute('aria-valuetext'), /Shots: 1\./);
  get('probability-log-x').checked = true;
  get('probability-log-x').onchange();
  assert.equal(Number(checkpoint.value), 0);
  assert.match(get('probability-direction-scale').textContent, /maximum of 1 successes per sector/);
  const sector = get('probability-sector');
  sector.value = '4';
  sector.oninput();
  assert.match(sector.getAttribute('aria-valuetext'), /Direction from 40° to 50°/);
  const speedBars = get('probability-speeds').children;
  assert.equal(speedBars.length, 11);
  speedBars[0].onfocus();
  assert.equal(speedBars[0].getAttribute('aria-pressed'), 'true');
  assert.match(get('probability-speed-detail').textContent, /From 0.5 to 1 m\/s/);
  assert.equal(get('probability-plots').hidden, false);
  probabilityInputs.maxSpeed = .5;
  send('probability-form', 'input');
  assert.equal(get('probability-plots').hidden, true);
  assert.equal(get('probability-estimate').hidden, true);
  assert.equal(get('probability-status').textContent, '');
  send('probability-form', 'submit');
  assert.equal(get('probability-progress').hidden, false);
  probabilityInputs.seed = 38;
  send('probability-form', 'input');
  await delay(20);
  assert.equal(get('probability-progress').hidden, true);
  assert.equal(get('probability-run').disabled, false);
  assert.equal(get('probability-plots').hidden, true);
  assert.equal(get('probability-status').textContent, '');
  send('random-layout', 'click');
  assert.equal(+get('speed-number').max, 6);
  assert.equal(get('no-solution-note').hidden, true);
  assert.equal(get('probability-plots').hidden, true);

  for (const { buttons } of menus) {
    send('mu', 'input', .02);
    send('restitution', 'input', .8);
    send('ball-restitution', 'input', .9);
    send(buttons.get('solvable'), 'click');
    for (const [id, value] of [['mu', '0.015'], ['restitution', '0.90'], ['ball-restitution', '1.00']]) {
      assert.equal(+get(id).value, +value);
      assert.equal(get(id + '-value').textContent, value);
    }
    send('shoot', 'click');
    scrub(end());
    assert.match(status(), /Successful shot/);
  }

  send('solve', 'click');
  const [firstFamily, secondFamily] = get('family-list').querySelectorAll('button');
  assert.equal(firstFamily.getAttribute('aria-pressed'), 'true');
  assert.match(status(), /most tolerant shot is selected/);
  send('shoot', 'click');
  scrub(end());
  assert.match(status(), /Successful shot/);
  const firstFamilyEvents = get('events').textContent;
  send(secondFamily, 'click');
  assert.equal(+end(), 0);
  assert.equal(+get('timeline').value, 0);
  assert.equal(firstFamily.getAttribute('aria-pressed'), 'false');
  assert.equal(secondFamily.getAttribute('aria-pressed'), 'true');
  assert.notEqual(get('events').textContent, firstFamilyEvents);
  assert.match(status(), /^The representative shot for the chosen family is selected\./);
  assert.doesNotMatch(status(), /Successful shot|most tolerant/);

  send(languageButtons[0], 'click');
  assert.match(status(), /^Le tir représentatif de la famille choisie est sélectionné\./);
  send('shoot', 'click');
  assert.ok(pendingFrame);
  assert.equal(get('verdict').children.length, 2);
  const [firstFamilyInFrench] = get('family-list').querySelectorAll('button');
  send(firstFamilyInFrench, 'click');
  assert.equal(pendingFrame, undefined);
  assert.equal(+end(), 0);
  assert.match(status(), /Le tir le plus tolérant est sélectionné/);
  assert.equal(get('verdict').children.length, 1);
  assert.equal(firstFamilyInFrench.getAttribute('aria-pressed'), 'true');
  send(languageButtons[1], 'click');

  send(tableExamples.buttons.get('solvable'), 'click');
  send('mu', 'input', .005);
  send('restitution', 'input', 1);
  send('angle-number', 'input', 44.960);
  send('speed-number', 'input', 2.650);
  send('shoot', 'click');
  assert.ok(end() > 20);
  scrub(end());
  assert.match(status(), /Successful shot/);

  for (const { positions, angle, speed } of [
    { positions: [.987, .783, 1.270, .443, 2.042, .461], angle: 315.020, speed: 1.150 },
    { positions: [.997, .631, 1.270, .450, 1.840, .548], angle: 335.596, speed: 1.011281365 },
  ]) {
    send('reset-physics', 'click');
    send(tableExamples.buttons.get('solvable'), 'click');
    for (const [index, input] of coordinates.entries()) {
      send(input, 'input', positions[index]);
      assert.equal(input.getAttribute('aria-invalid'), undefined);
      send(input, 'blur');
    }
    send('angle-number', 'input', angle);
    send('speed-number', 'input', speed);
    send('shoot', 'click');
    scrub(end());
    assert.match(status(), /Successful shot/);
  }
});
