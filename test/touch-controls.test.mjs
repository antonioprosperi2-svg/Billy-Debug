import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { BeeTouchControls } from 'beeengine';

// Load the browser module as ESM in this CommonJS package.
const source = await readFile(new URL('../src/touch-controls.js', import.meta.url), 'utf8');
const { createTouchControls } = await import('data:text/javascript,' + encodeURIComponent(source));

test('a PC without touch never enables the on-screen buttons', () => {
  const game = { enableTouchControls() { assert.fail('Unexpected touch controls'); } };
  assert.equal(createTouchControls(game, 0, false), null);
  assert.equal(createTouchControls(game, 0, true), null);
  assert.equal(createTouchControls(game, undefined, false), null);
});

for (const [device, points, coarse] of [
  ['phone', 5, true],
  ['touch laptop with a mouse', 5, false],
  ['coarse pointer without maxTouchPoints', undefined, true]
]) {
  test(device + ' keeps separate walk and jump touches', (t) => {
    globalThis.window = new EventTarget();
    const canvas = new EventTarget();
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 960, height: 540 });
    const keys = {};
    const input = { setKey(key, down) { keys[key] = down; } };
    const game = { enableTouchControls() { return new BeeTouchControls(canvas, input); } };
    const controls = createTouchControls(game, points, coarse);
    t.after(() => {
      controls.destroy();
      delete globalThis.window;
    });

    assert.equal(controls.getButtonAt(80, 460), 'left');
    const right = { identifier: 1, clientX: 233, clientY: 460 };
    const jump = { identifier: 2, clientX: 880, clientY: 460 };
    controls.handleTouch({ touches: [right, jump] });
    assert.equal(keys.ArrowRight, true);
    assert.equal(keys.Space, true);

    controls.handleTouchEnd({ touches: [right] });
    assert.equal(keys.ArrowRight, true);
    assert.equal(keys.Space, false);
    controls.handleTouchEnd({ touches: [] });
    assert.equal(keys.ArrowRight, false);
  });
}
