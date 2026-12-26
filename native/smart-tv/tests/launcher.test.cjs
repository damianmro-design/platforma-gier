const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const base = path.resolve(__dirname, '..');

function run(platform, online, throws = false) {
  const calls = [], timers = [], handlers = {};
  const button = {focus() {}, addEventListener(name, fn) { handlers[name] = fn; }, textContent: ''};
  const status = {textContent: ''};
  const navigator = {onLine: online};
  const window = {
    addEventListener(name, fn) { handlers[name] = fn; },
    setTimeout(fn) { timers.push(fn); },
    location: {replace(url) { calls.push(url); if (throws) throw Error('navigation rejected'); }}
  };
  vm.runInNewContext(fs.readFileSync(path.join(base, platform, 'launcher.js'), 'utf8'), {
    window, navigator, document: {getElementById(id) { return id === 'open' ? button : status; }}
  });
  return {calls, timers, handlers, status, button, navigator};
}

for (const platform of ['webos', 'tizen']) {
  let x = run(platform, true);
  assert.equal(x.calls.length, 0);
  assert.equal(x.timers.length, 1);
  x.timers[0]();
  assert.deepEqual(x.calls, ['https://zagraj.fun/tv']);
  x.handlers.click();
  assert.equal(x.calls.length, 1);
  console.log('PASS', platform, 'fixed HTTPS start and no duplicate navigation');

  x = run(platform, false);
  assert.match(x.status.textContent, /Brak połączenia/);
  assert.equal(x.timers.length, 0);
  x.handlers.click();
  assert.equal(x.calls.length, 0);
  x.navigator.onLine = true;
  x.handlers.online();
  assert.match(x.status.textContent, /Połączenie dostępne/);
  x.handlers.click();
  assert.deepEqual(x.calls, ['https://zagraj.fun/tv']);
  console.log('PASS', platform, 'offline UX and deliberate retry');

  x = run(platform, true, true);
  x.timers[0]();
  assert.match(x.status.textContent, /Nie udało/);
  x.handlers.click();
  assert.equal(x.calls.length, 2);
  console.log('PASS', platform, 'navigation exception and retry');
}
