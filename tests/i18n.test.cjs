const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const decode = value => value.replace(/&(amp|lt|gt|quot|#39);/g, (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[entity]);

// A small DOM supports real menu builders and their event handlers without a browser.
// It deliberately does not pretend to measure CSS layout or render canvas pixels.
class Element {
  constructor(tagName = 'div') {
    this.tagName = tagName.toLowerCase();
    this.attributes = {};
    this.childNodes = [];
    this.listeners = new Map();
    this.style = { setProperty() {} };
    this.hidden = false;
    this.disabled = false;
    this.width = this.clientWidth = 900;
    this.height = this.clientHeight = 500;
    this.classList = {
      add: (...names) => this.setAttribute('class', [...new Set([...this.classes, ...names])].join(' ')),
      remove: (...names) => this.setAttribute('class', this.classes.filter(name => !names.includes(name)).join(' ')),
      contains: name => this.classes.includes(name),
      toggle: (name, force) => {
        const active = force ?? !this.classes.includes(name);
        this.classList[active ? 'add' : 'remove'](name);
        return active;
      },
    };
  }
  get classes() { return (this.attributes.class || '').split(/\s+/).filter(Boolean); }
  get children() { return this.childNodes.filter(node => node instanceof Element); }
  get firstChild() { return this.childNodes[0] || null; }
  get className() { return this.attributes.class || ''; }
  set className(value) { this.setAttribute('class', value); }
  get dataset() {
    return Object.fromEntries(Object.entries(this.attributes).filter(([name]) => name.startsWith('data-'))
      .map(([name, value]) => [name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), value]));
  }
  get textContent() { return this.childNodes.map(node => node instanceof Element ? node.textContent : node.nodeValue).join(''); }
  set textContent(value) { this.childNodes = [{ nodeValue: String(value) }]; }
  get innerHTML() { return this.childNodes.map(node => node instanceof Element ? node.outerHTML : node.nodeValue).join(''); }
  set innerHTML(html) {
    this.childNodes = [];
    const stack = [this];
    for (const token of String(html).match(/<[^>]*>|[^<]+/g) || []) {
      if (token.startsWith('</')) { stack.pop(); continue; }
      if (token.startsWith('<!')) continue;
      if (!token.startsWith('<')) { stack.at(-1).append(decode(token)); continue; }
      const tag = token.match(/^<([^\s/>]+)/)?.[1];
      if (!tag) continue;
      const child = new Element(tag);
      const attributes = token.slice(tag.length + 1, token.endsWith('/>') ? -2 : -1);
      for (const match of attributes.matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g)) {
        child.setAttribute(match[1], decode(match[2] ?? match[3] ?? match[4] ?? ''));
      }
      stack.at(-1).append(child);
      if (!token.endsWith('/>') && !['input', 'img', 'br', 'hr', 'meta', 'link'].includes(tag)) stack.push(child);
    }
  }
  get outerHTML() { return `<${this.tagName} ${Object.entries(this.attributes).map(([key, value]) => `${key}="${value}"`).join(' ')}>${this.innerHTML}</${this.tagName}>`; }
  get value() {
    if (this._value !== undefined) return this._value;
    if (this.tagName === 'select') return (this.querySelector('option[selected]') || this.querySelector('option'))?.value || '';
    return this.attributes.value || '';
  }
  set value(value) { this._value = String(value); }
  get isConnected() { return true; }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === 'hidden') this.hidden = true;
    if (name === 'disabled') this.disabled = true;
    if (name === 'type') this.type = String(value);
    if (name === 'checked') this.checked = true;
  }
  getAttribute(name) { return this.attributes[name] ?? null; }
  append(...nodes) { for (const node of nodes) { if (node instanceof Element) node.parentElement = this; this.childNodes.push(typeof node === 'string' ? { nodeValue: node } : node); } }
  replaceChildren(...nodes) { this.childNodes = []; this.append(...nodes); }
  remove() { if (this.parentElement) this.parentElement.childNodes = this.parentElement.childNodes.filter(node => node !== this); }
  contains(node) { return node === this || this.children.some(child => child.contains(node)); }
  matches(selector) {
    const tag = selector.match(/^[a-z][\w-]*/i)?.[0];
    if (tag && tag.toLowerCase() !== this.tagName) return false;
    for (const [, id] of selector.matchAll(/#([\w-]+)/g)) if (this.attributes.id !== id) return false;
    for (const [, name] of selector.matchAll(/\.([\w-]+)/g)) if (!this.classes.includes(name)) return false;
    for (const [, name, value] of selector.matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
      if (!(name in this.attributes) || (value !== undefined && this.attributes[name] !== value)) return false;
    }
    return true;
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; }
  querySelectorAll(selector) {
    const [first, ...rest] = selector.trim().split(/\s+(?=[.#\w\[])/);
    const descendants = [];
    const walk = element => { for (const child of element.children) { descendants.push(child); walk(child); } };
    walk(this);
    const matches = descendants.filter(node => node.matches(first));
    return rest.length ? [...new Set(matches.flatMap(node => node.querySelectorAll(rest.join(' '))))] : matches;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  addEventListener(type, listener) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(listener); }
  removeEventListener(type, listener) { this.listeners.set(type, (this.listeners.get(type) || []).filter(candidate => candidate !== listener)); }
  dispatch(type) {
    const event = { target: this, preventDefault() {}, stopPropagation() { this.stopped = true; } };
    for (let element = this; element && !event.stopped; element = element.parentElement) {
      for (const listener of element.listeners.get(type) || []) listener(event);
    }
  }
  click() { if (!this.disabled) this.dispatch('click'); }
  focus() {}
  getBoundingClientRect() { return { width: 900, height: 500 }; }
  getContext() {
    if (!this.context) {
      const values = {
        calls: 0,
        createPattern: () => ({}),
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        measureText: text => ({ width: String(text).length * 8 }),
      };
      this.context = new Proxy(values, {
        get: (target, name) => name in target ? target[name] : (...args) => { target.calls++; },
        set: (target, name, value) => { target[name] = value; return true; },
      });
    }
    return this.context;
  }
}

function boot({ saved, browserLanguage = 'en-US', browserLanguages = [browserLanguage], game = true, seed = 12345 } = {}) {
  let stored = saved === undefined ? null : JSON.stringify(saved);
  let timerId = 0;
  let now = 1000;
  const timers = new Map(), frames = new Map();
  const app = new Element('main');
  app.setAttribute('id', 'app');
  const body = new Element('body');
  body.append(app);
  const document = new Element('document');
  document.body = body;
  document.documentElement = new Element('html');
  document.append(body);
  document.createElement = tag => new Element(tag);
  document.hidden = false;
  const window = new Element('window');
  window.devicePixelRatio = 1;
  window.matchMedia = () => ({ matches: true });
  let reloads = 0;
  window.location = { reload() { reloads++; } };
  const seededMath = Object.create(Math);
  seededMath.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const context = vm.createContext({
    window, document, navigator: { language: browserLanguage, languages: browserLanguages },
    localStorage: { getItem: () => stored, setItem: (_, value) => { stored = value; } },
    structuredClone, performance: { now: () => now },
    setTimeout: (callback, delay) => { const id = ++timerId; timers.set(id, { callback, at: now + Number(delay) }); return id; },
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: callback => { const id = ++timerId; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    ResizeObserver: class { observe() {} disconnect() {} }, Math: seededMath, console,
  });
  vm.runInContext(read('i18n.js'), context, { filename: 'i18n.js' });
  if (game) {
    const source = read('game.js').replace(/  showHome\(\);\s*\}\)\(\);\s*$/, `  window.testApi = { showHome, showSettings, showIcons, showAchievements, claimAchievement, startGame, pauseGame, endGame, stopGame, startResumeCountdown, updatePhysics, syncAchievements, setLanguage, getSave: () => save, getGame: () => game }; })();`);
    assert.notEqual(source, read('game.js'), 'Test seam found at game bootstrap');
    vm.runInContext(source, context, { filename: 'game.js' });
  }
  const catalog = window.InfinityWaveI18n;
  const advance = milliseconds => {
    const target = now + milliseconds;
    let count = 0;
    while (true) {
      const next = [...timers].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      assert.ok(count++ < 10000, 'timer loop makes progress');
      now = next[1].at;
      timers.delete(next[0]);
      next[1].callback();
    }
    now = target;
  };
  const frame = () => {
    const pending = [...frames.values()]; frames.clear();
    for (const callback of pending) callback(now);
  };
  const key = (type, value, repeat = false) => {
    let prevented = false;
    const event = { key: value, code: value === ' ' ? 'Space' : '', repeat, timeStamp: now, preventDefault() { prevented = true; } };
    for (const listener of document.listeners.get(type) || []) listener(event);
    return prevented;
  };
  return { app, body, document, catalog, api: window.testApi, advance, frame, key, frames, timers, now: () => now, saved: () => JSON.parse(stored), reloads: () => reloads };
}

test('four complete catalogs have matching interpolation parameters and regional locale resolution', () => {
  const { catalog } = boot({ game: false });
  assert.deepEqual(clone(catalog.languages).map(item => item.code).sort(), ['en', 'ja', 'ko', 'zh']);
  for (const [locale, expected] of Object.entries({ 'ko-KR': 'ko', 'EN-us': 'en', 'ja_JP': 'ja', 'zh-CN': 'zh', 'zh-TW': 'zh', fr: null, '': null })) {
    assert.equal(catalog.resolveLanguage(locale), expected);
  }
  const keys = Object.keys(catalog.messages.en).sort();
  for (const [, key] of read('game.js').matchAll(/\bt\(['"]([^'"]+)['"]/g)) {
    assert.ok(keys.includes(key), `UI translation key exists: ${key}`);
  }
  const placeholders = message => [...message.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
  for (const language of ['ko', 'en', 'ja', 'zh']) {
    assert.deepEqual(Object.keys(catalog.messages[language]).sort(), keys, `${language} key coverage`);
    for (const key of keys) {
      const message = catalog.messages[language][key];
      assert.equal(typeof message, 'string', `${language}.${key}`);
      assert.ok(message.trim(), `${language}.${key} must not be empty`);
      assert.deepEqual(placeholders(message), placeholders(catalog.messages.en[key]), `${language}.${key} parameters`);
    }
    assert.ok(catalog.translate(language, 'balance', { count: 123 }).includes('123'));
  }
  assert.equal(catalog.translate('unsupported', 'settings'), catalog.translate('en', 'settings'));
});

test('first visit detects supported browser languages and falls back to English', () => {
  for (const [browserLanguage, expected] of Object.entries({ 'ko-KR': 'ko', 'en-GB': 'en', 'ja-JP': 'ja', 'zh-CN': 'zh', 'zh-TW': 'zh', 'de-DE': 'en' })) {
    const h = boot({ browserLanguage });
    assert.equal(h.api.getSave().language, expected);
    assert.equal(h.saved().language, expected);
    assert.equal(h.document.documentElement.lang, expected);
  }
  const preferred = boot({ browserLanguage: 'en-US', browserLanguages: ['ja-JP', 'en-US'] });
  assert.equal(preferred.saved().language, 'ja', 'preferred browser language takes precedence');
});

test('legacy save migrates language without resetting records, purchases or options', () => {
  const saved = { bestDistance: 4321, hardBestDistance: 987, coins: 131, icon: 14, ownedIcons: [14], ownedColors: ['snow', 'ink', 'cyan'], mainColor: 'cyan', secondaryColor: 'ink', ownedTrails: ['snow', 'cyan'], trailStyle: 'cyan', controls: { riseKeys: [' ', 'w', 'q'] }, restartDelay: false, resumeCountdown: false, fpsLimit: 144, showCps: true };
  const h = boot({ saved, browserLanguage: 'ja-JP' });
  assert.equal(h.saved().language, 'ja');
  for (const key of Object.keys(saved).filter(key => !['ownedIcons', 'ownedColors', 'ownedTrails'].includes(key))) assert.deepEqual(clone(h.saved()[key]), saved[key], `preserve ${key}`);
  for (const key of ['ownedIcons', 'ownedColors', 'ownedTrails']) for (const value of saved[key]) assert.ok(h.saved()[key].includes(value));
  h.api.setLanguage('zh');
  const again = boot({ saved: h.saved(), browserLanguage: 'ko-KR' });
  assert.equal(again.saved().language, 'zh', 'explicit selection overrides browser on reconnect');
  assert.equal(again.saved().bestDistance, 4321);
  assert.equal(again.saved().hardBestDistance, 987);
  assert.equal(again.saved().coins, 131);
});

for (const language of ['ko', 'en', 'ja', 'zh']) {
  test(`${language}: changing the settings selector applies instantly and persists across all tabs`, () => {
    const h = boot({ browserLanguage: language === 'ko' ? 'en-US' : 'ko-KR' });
    h.api.showSettings();
    const selector = h.app.querySelector('#language-select');
    assert.ok(selector, 'language selector rendered');
    assert.equal(selector.querySelectorAll('option').length, 4);
    selector.value = language;
    selector.dispatch('change');
    const t = (key, params) => h.catalog.translate(language, key, params);
    assert.equal(h.saved().language, language);
    assert.equal(h.document.documentElement.lang, language);
    assert.equal(h.app.querySelector('.screen-title').textContent, t('settings'));
    assert.equal(h.reloads(), 0);
    for (const tab of ['sound', 'display', 'keys']) {
      h.app.querySelector(`[data-tab="${tab}"]`).click();
      assert.equal(h.app.querySelector('#language-select').value, language);
      assert.ok(h.app.textContent.includes(t(tab === 'keys' ? 'controls' : tab)));
    }
    h.api.getSave().achievementStats.distance = 100;
    h.api.syncAchievements(true);
    const changed = language === 'ja' ? 'zh' : 'ja';
    h.app.querySelector('#language-select').value = changed;
    h.app.querySelector('#language-select').dispatch('change');
    assert.ok(h.body.querySelector('.achievement-toast').textContent.includes(h.catalog.translate(changed, 'achievementUnlocked')), 'active notification immediately changes language');
  });

  test(`${language}: home, shop, achievements, pause, death and achievement notices use the selected language`, async () => {
    const h = boot({ saved: { language, coins: 0, bestDistance: 0, hardBestDistance: 0, decorations: false } });
    const t = (key, params) => h.catalog.translate(language, key, params);
    h.api.showHome();
    for (const key of ['normalMode', 'hardMode', 'highscore', 'start', 'skin', 'settings', 'achievements', 'tagline']) assert.ok(h.app.textContent.includes(t(key)), `home ${key}`);
    h.api.showIcons();
    assert.equal(h.app.querySelector('.screen-title').textContent, t('customize'));
    h.app.querySelector('[data-shop-icon="14"]').click();
    assert.equal(h.app.querySelector('#custom-feedback').textContent, t('insufficientCoins'));
    h.app.querySelector('[data-shop-icon="1"]').click();
    assert.equal(h.saved().icon, 1, 'owned icon still applies and saves immediately');
    h.app.querySelector('[data-custom-category="COLOR"]').click();
    assert.ok(h.app.textContent.includes(t('color.red')), 'palette family translated');
    h.app.querySelector('[data-custom-category="TRAIL"]').click();
    assert.ok(h.app.querySelector('.color-palette').getAttribute('aria-label').includes(t('trail')));
    h.api.showAchievements();
    assert.equal(h.app.querySelector('.screen-title').textContent, t('achievements'));
    assert.ok(h.app.textContent.includes(t('achievement.first-flight')));
    assert.ok(h.app.textContent.includes(t('distanceCondition', { count: '100' })));
    h.api.getSave().achievementStats.distance = 100;
    h.api.syncAchievements(true);
    assert.ok(h.body.querySelector('.achievement-toast').textContent.includes(t('achievementUnlocked')));
    assert.ok(h.body.querySelector('.achievement-toast').textContent.includes(t('achievement.first-flight')));
    h.api.showAchievements();
    await h.api.claimAchievement('first-flight');
    assert.ok(h.app.querySelector('#achievement-feedback').textContent.includes(t('coinClaimed', { count: '10' })));
    assert.equal(h.saved().coins, 10);
    await h.api.claimAchievement('first-flight');
    assert.equal(h.saved().coins, 10, 'localized claim cannot duplicate rewards');
    for (const mode of ['normal', 'hard']) {
      h.api.startGame(mode);
      h.advance(3600);
      h.api.pauseGame();
      assert.equal(h.app.querySelector('#overlay-title').textContent, t('pause'));
      for (const key of ['home', 'restart', 'resume']) assert.ok(h.app.querySelector('#overlay-actions').textContent.includes(t(key)));
      h.api.endGame();
      assert.equal(h.app.querySelector('#overlay-title').textContent, t('gameOver'));
      assert.ok(h.app.querySelector('#overlay-actions').textContent.includes(t('restart')));
    }
  });
}

test('language choice preserves normal and hard initial state, records and assigned input behavior', () => {
  const snapshots = new Map();
  for (const mode of ['normal', 'hard']) for (const language of ['ko', 'en', 'ja', 'zh']) {
    const h = boot({ saved: { language, bestDistance: 4321, hardBestDistance: 987, controls: { riseKeys: ['q', 'w', ' '] } }, seed: 8675309 });
    h.api.startGame(mode);
    const game = h.api.getGame();
    assert.equal(game.mini, mode === 'hard');
    assert.equal(game.speedTier, mode === 'hard' ? 4 : 1);
    assert.equal(game.speedMultiplier, mode === 'hard' ? 1.849 : 1);
    assert.equal(game.gravityInverted, false);
    assert.equal(h.saved().bestDistance, 4321);
    assert.equal(h.saved().hardBestDistance, 987);
    const snapshot = clone({ distance: game.distance, y: game.y, angle: game.angle, cameraY: game.cameraY, cameraZoom: game.cameraZoom, terrain: game.terrainNodes, route: game.routeSegments, portalState: game.portalStateAtStart, nextPortal: game.nextPortalX });
    if (snapshots.has(mode)) assert.deepEqual(snapshot, snapshots.get(mode), `${mode} starts identically in ${language}`);
    else snapshots.set(mode, snapshot);
    h.advance(3600);
    const keyEvent = { key: 'q', code: 'KeyQ', repeat: false, timeStamp: 1000, preventDefault() {} };
    for (const listener of h.document.listeners.get('keydown')) listener(keyEvent);
    assert.ok(game.heldKeys.has('q'), 'assigned rise key is accepted');
    assert.equal(game.clickCount, 1);
    for (const listener of h.document.listeners.get('keydown')) listener({ ...keyEvent, repeat: true });
    assert.equal(game.clickCount, 1, 'holding a key does not add repeated clicks');
    for (const listener of h.document.listeners.get('keyup')) listener(keyEvent);
    assert.ok(!game.heldKeys.has('q'), 'rise key releases normally');
    assert.deepEqual(clone(h.saved().controls.riseKeys), ['q', 'w', ' ']);
  }
});

test('new games freeze for 3, 2, 1 then show the translated start word in both modes', () => {
  for (const mode of ['normal', 'hard']) for (const language of ['ko', 'en', 'ja', 'zh']) {
    const h = boot({ saved: { language, decorations: false, coins: 37, resumeCountdown: false }, seed: 2468 });
    h.api.startGame(mode);
    const game = h.api.getGame(), element = h.app.querySelector('#resume-countdown');
    const stable = () => clone({ distance: game.distance, y: game.y, angle: game.angle, cameraY: game.cameraY, cameraZoom: game.cameraZoom, worldTime: game.worldTime, trailCount: game.trailCount, speedTier: game.speedTier, mini: game.mini, gravityInverted: game.gravityInverted });
    const original = stable();
    assert.equal(game.paused, true);
    assert.equal(element.textContent, '3');
    assert.equal(element.hidden, false);
    assert.ok(game.terrainNodes.length > 2, 'initial terrain is ready behind the countdown');
    h.key('keydown', 'w');
    assert.equal(game.clickCount, 0, 'pre-start held input is not counted as a click');
    h.frame();
    const canvas = h.app.querySelector('#game-canvas'), drawingCalls = canvas.getContext().calls;
    for (const [wait, digit] of [[999, '3'], [1, '2'], [1000, '1'], [999, '1']]) {
      h.advance(wait);
      h.api.updatePhysics(1 / 60, canvas);
      h.frame();
      assert.equal(game.paused, true);
      assert.equal(element.textContent, digit);
      assert.deepEqual(stable(), original, 'world and camera remain frozen');
      assert.equal(h.saved().coins, 37, 'countdown awards no coins');
      assert.equal(canvas.getContext().calls, drawingCalls, 'countdown does not continuously redraw the game');
    }
    h.advance(1);
    assert.equal(game.paused, false);
    assert.equal(game.physicsHeld, true, 'held rise input is buffered until gameplay begins');
    assert.equal(element.textContent, h.catalog.translate(language, 'startNow'));
    assert.equal(h.frames.size, 1, 'gameplay is scheduled once');
    assert.deepEqual(stable(), original, 'starting does not teleport or advance time');
    h.advance(599);
    assert.equal(element.hidden, false);
    h.advance(1);
    assert.equal(element.hidden, true);
    assert.equal(game.startCountdown, null);
    assert.equal(game.paused, false, 'word cleanup does not pause the game');
    assert.equal(h.frames.size, 1, 'word cleanup cannot duplicate the game loop');
  }
});

test('pre-start input cannot skip or repeatedly restart countdowns and TAB safely opens pause', () => {
  for (const resumeCountdown of [false, true]) {
    const h = boot({ saved: { decorations: false, resumeCountdown, controls: { riseKeys: [' ', 'q'] } } });
    h.api.showHome();
    assert.equal(h.key('keydown', ' '), true, 'start Space blocks scrolling');
    const game = h.api.getGame(), countdown = game.startCountdown;
    h.key('keyup', ' ');
    assert.equal(h.key('keydown', ' '), true, 'countdown Space blocks scrolling');
    h.key('keydown', ' ', true);
    h.key('keydown', 'r');
    h.key('keydown', 'q');
    assert.equal(h.api.getGame(), game, 'input keeps the same run');
    assert.equal(game.startCountdown, countdown, 'input keeps one countdown');
    assert.equal(game.clickCount, 0, 'pre-start input does not count CPS');
    assert.equal(game.paused, true);
    h.key('keyup', ' ');
    h.key('keyup', 'q');
    h.advance(250);
    assert.equal(h.key('keydown', 'Tab'), true);
    assert.equal(game.startCountdown, null);
    assert.equal(game.paused, true);
    assert.equal(h.app.querySelector('#overlay').hidden, false);
    h.advance(4000);
    assert.equal(game.paused, true, 'cancelled start timer cannot resume');
    h.key('keydown', ' ');
    if (resumeCountdown) {
      assert.equal(game.paused, true);
      assert.equal(h.app.querySelector('#resume-countdown').textContent, '3');
      h.advance(2999);
      assert.equal(game.paused, true);
      h.advance(1);
    }
    assert.equal(game.paused, false, 'existing resume option still controls pause resume');
    assert.equal(game.startCountdown, null);
  }
});

test('death retry uses the start countdown while preserving the independent restart delay', () => {
  for (const mode of ['normal', 'hard']) for (const restartDelay of [false, true]) {
    const h = boot({ saved: { decorations: false, restartDelay, resumeCountdown: false } });
    h.api.startGame(mode);
    h.advance(3600);
    const dead = h.api.getGame();
    h.api.endGame();
    const button = h.app.querySelector('.overlay-restart');
    assert.equal(button.disabled, restartDelay);
    if (restartDelay) {
      h.advance(999);
      button.click();
      assert.equal(h.api.getGame(), dead);
      h.advance(1);
    }
    button.click();
    const replacement = h.api.getGame();
    assert.notEqual(replacement, dead);
    assert.equal(replacement.mode, mode);
    assert.equal(replacement.paused, true);
    assert.equal(h.app.querySelector('#resume-countdown').textContent, '3');
    h.advance(3000);
    assert.equal(replacement.paused, false);
    assert.equal(h.app.querySelector('#resume-countdown').textContent, h.catalog.translate('en', 'startNow'));
    h.advance(600);
    h.api.endGame();
    if (restartDelay) h.advance(1000);
    h.key('keydown', ' ');
    assert.equal(h.api.getGame().paused, true, 'Space retry also starts with a countdown');
    assert.equal(h.app.querySelector('#resume-countdown').textContent, '3');
  }
});

test('leaving, replacing or ending a pre-start run cleans its pending countdown', () => {
  for (const exit of ['home', 'replacement', 'death']) {
    const h = boot({ saved: { decorations: false } });
    h.api.startGame('hard');
    const first = h.api.getGame();
    h.advance(750);
    if (exit === 'home') h.api.showHome();
    if (exit === 'replacement') h.api.startGame('normal');
    if (exit === 'death') h.api.endGame();
    assert.equal(first.startCountdown, null, 'old start countdown was cleared');
    h.advance(2250);
    if (exit === 'home') {
      assert.equal(h.api.getGame(), null);
      assert.equal(h.frames.size, 0);
      assert.ok(h.app.querySelector('.home-page'));
    } else if (exit === 'replacement') {
      assert.equal(h.api.getGame().paused, true, 'old deadline cannot unpause the replacement');
      assert.equal(h.app.querySelector('#resume-countdown').textContent, '1');
      h.advance(750);
      assert.equal(h.api.getGame().paused, false);
      assert.equal(h.api.getGame().mode, 'normal');
    } else {
      assert.equal(first.ended, true);
      assert.equal(h.app.querySelector('#overlay-title').textContent, h.catalog.translate('en', 'gameOver'));
    }
  }
});
