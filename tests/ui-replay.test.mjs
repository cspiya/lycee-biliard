import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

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
  querySelector(selector) { return this.children.find(child => selector === `[value="${child.value}"]`); }
  querySelectorAll() { return []; }
  insertRow() { const row = new Element(); this.append(row); return row; }
  insertCell() { const cell = new Element(); this.append(cell); return cell; }
  getContext() { return {}; }
  getBoundingClientRect() { return { width: 0, height: 0 }; }
}

test('simulator controls publish replay results, restore invalid coordinates and load worked shots', async () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  const elements = new Map(Array.from(html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g), ([tag, id]) => {
    const element = new Element();
    element.value = tag.match(/\bvalue="([^"]+)"/)?.[1] ?? '';
    element.max = tag.match(/\bmax="([^"]+)"/)?.[1];
    return [id, element];
  }));
  const get = id => elements.get(id);
  for (const value of ['solvable', 'impossible', 'custom']) {
    get('preset').add(Object.assign(new Element(), { value }));
  }
  const coordinates = Array.from(html.matchAll(/data-ball="([^"]+)" data-axis="([^"]+)"/g),
    ([, ball, axis]) => Object.assign(new Element(), { dataset: { ball, axis } }));
  const examples = Array.from(html.matchAll(/data-example="([^"]+)"/g),
    ([, example]) => Object.assign(new Element(), { dataset: { example } }));
  globalThis.document = {
    createElement: () => new Element(),
    createElementNS: () => new Element(),
    createDocumentFragment: () => new Element(),
    documentElement: new Element(),
    getElementById: get,
    querySelector: selector => selector === '.views' ? new Element() : get(selector.slice(1)),
    querySelectorAll: selector => ({ '[data-axis]': coordinates, '[data-example]': examples,
      '.coordinate-error': ['cue', 'b1', 'b2'].map(ball => get(ball + '-coordinate-error')) })[selector] ?? [],
  };
  globalThis.location = new URL('https://example.test/web/?lang=en&example=slides');
  globalThis.window = { matchMedia: () => new EventTarget() };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.Option = class extends Element {
    constructor(label, value) { super(); this.textContent = label; this.value = value; }
  };
  let pendingFrame;
  globalThis.requestAnimationFrame = callback => { pendingFrame = callback; return 1; };
  globalThis.cancelAnimationFrame = () => { pendingFrame = undefined; };
  await import('../web/js/ui.js');

  const send = (id, event, value) => {
    const element = typeof id === 'string' ? get(id) : id;
    if (value !== undefined) element.value = String(value);
    element.dispatchEvent(new Event(event));
  };
  const status = () => get('verdict').textContent;
  const scrub = value => send('timeline', 'input', value);
  const end = () => get('timeline').max;

  assert.doesNotMatch(html.slice(html.indexOf('aria-labelledby="results-title"')), /id="(?:timeline|play-pause|step-back|step-forward)"/);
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
  send(examples.find(button => button.dataset.example === 'guide'), 'click');
  assert.equal(get('table-type').value, 'pool-9');
  assert.equal(+get('mu').value, .015);
  assert.equal(+get('ball-restitution').value, 1);
  assert.equal(+get('angle-number').value, 315);
  send('shoot', 'click');
  scrub(end());
  assert.match(status(), /Successful shot/);

  send('preset', 'change', 'solvable');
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
    send('preset', 'change', 'solvable');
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
