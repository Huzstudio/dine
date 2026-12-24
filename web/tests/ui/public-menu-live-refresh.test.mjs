import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function fixture(pending = false) {
  let effect;
  let refreshes = 0;
  let interval;
  let cleared;
  const listeners = new Map();
  const document = {
    visibilityState: 'visible',
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
  };
  const navigator = { onLine: true };
  const window = {
    ...document,
    setInterval: (callback, delay) => {
      interval = callback;
      assert.equal(delay, 5000);
      return 1;
    },
    clearInterval: (id) => (cleared = id),
  };
  const mocks = {
    react: {
      useEffect: (callback) => (effect = callback),
      useTransition: () => [pending, (callback) => callback()],
    },
    'next/navigation': { useRouter: () => ({ refresh: () => refreshes++ }) },
  };
  const source = ts.transpileModule(
    readFileSync(new URL('../../components/public-menu/live-refresh.tsx', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'window', 'document', 'navigator', source)(
    (name) => mocks[name],
    mod,
    mod.exports,
    window,
    document,
    navigator,
  );
  mod.exports.LiveMenuRefresh();
  const cleanup = effect();
  return {
    document,
    navigator,
    listeners,
    tick: () => interval(),
    cleanup,
    refreshes: () => refreshes,
    cleared: () => cleared,
  };
}

test('open QR menus refresh while visible and online, resume on return, and release timers', () => {
  const f = fixture();
  f.tick();
  assert.equal(f.refreshes(), 1);
  f.document.visibilityState = 'hidden';
  f.tick();
  assert.equal(f.refreshes(), 1);
  f.document.visibilityState = 'visible';
  f.listeners.get('visibilitychange')();
  assert.equal(f.refreshes(), 2);
  f.navigator.onLine = false;
  f.tick();
  assert.equal(f.refreshes(), 2);
  f.navigator.onLine = true;
  f.listeners.get('online')();
  assert.equal(f.refreshes(), 3);
  f.cleanup();
  assert.equal(f.cleared(), 1);
  assert.equal(f.listeners.size, 0);
});

test('an in-flight route refresh cannot queue another periodic refresh', () => {
  const f = fixture(true);
  f.tick();
  f.listeners.get('online')();
  assert.equal(f.refreshes(), 0);
  f.cleanup();
});
